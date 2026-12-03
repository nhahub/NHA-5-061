// Reviews: a receiver rates the donor (1-5 stars) after a COMPLETED pickup, once per reservation.
// Saving the review, updating the donor's average and notifying the donor happen in ONE
// transaction, so the numbers can never get out of step with the reviews.
import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { Prisma } from "@/generated/prisma/client";

/** Body of POST /api/reviews: which reservation, 1-5 stars, and an optional comment. */
export const createReviewSchema = z.object({
  reservationId: z.number({ error: "reservationIdInvalid" }).int({ error: "reservationIdInvalid" }).positive({
    error: "reservationIdInvalid",
  }),
  rating: z
    .number({ error: "ratingInvalid" })
    .int({ error: "ratingInvalid" })
    .min(1, { error: "ratingInvalid" })
    .max(5, {
      error: "ratingInvalid",
    }),
  // Empty comment = no comment.
  comment: z
    .string()
    .trim()
    .max(300, { error: "commentMax" })
    .optional()
    .transform((v) => (v ? v : undefined)),
});

/** The receiver who writes the review. */
type Actor = { id: number; name: string };

/**
 * Recalculate a user's rating from their reviews (average + count).
 * Recounting (instead of adding to the old average) keeps it right even if a review is ever deleted.
 */
export async function refreshRating(userId: number, client: Prisma.TransactionClient = db) {
  const agg = await client.review.aggregate({
    where: { revieweeId: userId },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await client.user.update({
    where: { id: userId },
    data: {
      ratingAverage: Math.round((agg._avg.rating ?? 0) * 100) / 100,
      ratingCount: agg._count._all,
    },
  });
}

/**
 * Save a receiver's rating of the donor after a completed pickup (once per reservation),
 * update the donor's average rating, and notify the donor.
 */
export async function createReview(receiver: Actor, input: z.infer<typeof createReviewSchema>) {
  try {
    return await db.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: input.reservationId },
        include: { donation: true },
      });
      if (!reservation) throw new ApiError(404, "reservationNotFound");
      if (reservation.receiverId !== receiver.id) throw new ApiError(403, "onlyReceiverReview");
      if (reservation.status !== "completed") {
        throw new ApiError(400, "reviewNotCompleted", { status: reservation.status });
      }

      const existing = await tx.review.findUnique({
        where: { reservationId_reviewerId: { reservationId: reservation.id, reviewerId: receiver.id } },
        select: { id: true },
      });
      if (existing) throw new ApiError(409, "alreadyReviewed");

      const donorId = reservation.donation.donorId;
      const review = await tx.review.create({
        data: {
          reservationId: reservation.id,
          reviewerId: receiver.id,
          revieweeId: donorId,
          rating: input.rating,
          comment: input.comment ?? null,
        },
      });

      await refreshRating(donorId, tx);

      await notify(
        {
          userId: donorId,
          type: "review_received",
          params: {
            name: receiver.name,
            rating: input.rating,
            qty: reservation.donation.quantity,
            unit: reservation.donation.unit,
            foodType: reservation.donation.foodType,
          },
          link: `/users/${donorId}`,
        },
        tx,
      );

      return review;
    });
  } catch (error) {
    // Two requests at the same moment: the unique (reservationId, reviewerId) rule stops the second.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "alreadyReviewed");
    }
    throw error;
  }
}

/** Public: reviews a user received, newest first (reviewer name only, nothing private). */
export function listReviewsFor(userId: number, take = 50) {
  return db.review.findMany({
    where: { revieweeId: userId },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      reviewer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}

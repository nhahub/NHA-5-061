// Reservations: reserving, the confirm / complete / cancel steps, and "my reservations".
// Every change runs in a transaction with a conditional update, so two people acting at
// the same moment can't both win (e.g. two receivers reserving the same donation).
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { expireOldDonations } from "@/lib/donations";
import { notify } from "@/lib/notifications";
import type { ReservationStatus } from "@/generated/prisma/enums";

/** The logged-in person doing the action. */
type Actor = { id: number; role: string; name: string };

/** What can be done to a reservation (the body of PATCH /api/reservations/[id]). */
export const RESERVATION_ACTIONS = ["confirm", "complete", "cancel"] as const;
/** One of the actions: "confirm", "complete" or "cancel". */
type ReservationAction = (typeof RESERVATION_ACTIONS)[number];

/** A reservation is still going on in these statuses. */
export const ACTIVE_STATUSES = ["pending", "confirmed"] as const;
/** A reservation is over in these statuses. */
export const PAST_STATUSES = ["completed", "cancelled"] as const;

/** The values a reservation notification needs (its text is built in the reader's language). */
const noteParams = (name: string, d: { quantity: number; unit: string; foodType: string }) => ({
  name,
  qty: d.quantity,
  unit: d.unit,
  foodType: d.foodType,
});

/** A receiver reserves a donation. Only one reservation can ever win. */
export async function reserveDonation(receiver: Actor, donationId: number) {
  await expireOldDonations();
  const now = new Date();

  return db.$transaction(async (tx) => {
    // The conditional update is the "lock": it only succeeds while the donation is
    // still available and not expired. A second receiver gets count = 0.
    const { count } = await tx.donation.updateMany({
      // donor must not be suspended (their donations are hidden from everyone)
      where: { id: donationId, status: "available", expiryTime: { gt: now }, donor: { status: "active" } },
      data: { status: "reserved" },
    });

    if (count === 0) {
      const donation = await tx.donation.findUnique({
        where: { id: donationId },
        select: { status: true, expiryTime: true, donor: { select: { status: true } } },
      });
      if (!donation || donation.donor.status !== "active") throw new ApiError(404, "donationNotFound");
      if (donation.status === "expired" || donation.expiryTime <= now) {
        throw new ApiError(409, "donationExpired");
      }
      throw new ApiError(409, "donationTaken", { status: donation.status });
    }

    const reservation = await tx.reservation.create({
      data: { donationId, receiverId: receiver.id, status: "pending" },
      include: { donation: true },
    });

    await notify(
      {
        userId: reservation.donation.donorId,
        type: "reservation_created",
        params: noteParams(receiver.name, reservation.donation),
        link: "/reservations",
      },
      tx,
    );

    return reservation;
  });
}

/** Rules for each action: who may do it, from which status, and the new status. */
const RULES = {
  confirm: { who: ["donor"], from: ["pending"], to: "confirmed", wrongStatus: "cantConfirm" },
  complete: { who: ["donor"], from: ["confirmed"], to: "completed", wrongStatus: "cantComplete" },
  cancel: { who: ["donor", "receiver"], from: ["pending", "confirmed"], to: "cancelled", wrongStatus: "cantCancel" },
} as const;

/** Confirm / complete / cancel a reservation, with all the permission and status checks. */
export async function changeReservation(user: Actor, reservationId: number, action: ReservationAction) {
  const rule = RULES[action];

  return db.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: {
        donation: true,
        receiver: { select: { id: true, name: true } },
      },
    });
    if (!reservation) throw new ApiError(404, "reservationNotFound");

    const isDonor = reservation.donation.donorId === user.id;
    const isReceiver = reservation.receiverId === user.id;
    if (!isDonor && !isReceiver) {
      throw new ApiError(403, "reservationNotYours");
    }

    const side = isDonor ? "donor" : "receiver";
    if (!(rule.who as readonly string[]).includes(side)) {
      throw new ApiError(403, action === "complete" ? "onlyDonorComplete" : "onlyDonorConfirm");
    }
    if (!(rule.from as readonly string[]).includes(reservation.status)) {
      throw new ApiError(400, rule.wrongStatus, { status: reservation.status });
    }

    // Conditional update: fails if someone else changed it a moment ago.
    const now = new Date();
    const { count } = await tx.reservation.updateMany({
      where: { id: reservationId, status: { in: [...rule.from] } },
      data: { status: rule.to, ...(action === "complete" ? { completedAt: now } : {}) },
    });
    if (count === 0) throw new ApiError(409, "reservationChanged");

    // Keep the donation in step with the reservation.
    if (action === "complete") {
      await tx.donation.update({ where: { id: reservation.donationId }, data: { status: "completed" } });
    } else if (action === "cancel") {
      // Back to available (or straight to expired if its time already passed).
      await tx.donation.update({
        where: { id: reservation.donationId },
        data: { status: reservation.donation.expiryTime > now ? "available" : "expired" },
      });
    }

    // Tell the other side.
    const otherUserId = isDonor ? reservation.receiverId : reservation.donation.donorId;
    await notify(
      {
        userId: otherUserId,
        type: `reservation_${rule.to}`,
        params: noteParams(user.name, reservation.donation),
        link: action === "confirm" ? "/reservations" : "/reservations?tab=past",
      },
      tx,
    );

    return tx.reservation.findUniqueOrThrow({ where: { id: reservationId }, include: { donation: true } });
  });
}

/** Phone numbers are shared only once the donor has confirmed. */
export function canSeePhone(status: string): boolean {
  return status === "confirmed" || status === "completed";
}

/**
 * A receiver's own reservations, or (for a donor) reservations on their donations.
 * `otherPerson` is the person on the other side; phone only when allowed.
 */
export async function listMyReservations(user: Actor, statuses?: readonly ReservationStatus[]) {
  if (user.role !== "donor" && user.role !== "receiver") {
    throw new ApiError(403, "reservationsRoleOnly");
  }
  const isDonor = user.role === "donor";

  const rows = await db.reservation.findMany({
    where: {
      ...(isDonor ? { donation: { donorId: user.id } } : { receiverId: user.id }),
      ...(statuses ? { status: { in: [...statuses] } } : {}),
    },
    include: {
      donation: { include: { donor: { select: { id: true, name: true, phone: true } } } },
      receiver: { select: { id: true, name: true, phone: true } },
      // The rating this user gave on this reservation (receivers rate donors), if any.
      reviews: { where: { reviewerId: user.id }, select: { rating: true } },
    },
    orderBy: { reservedAt: "desc" },
    take: 200,
  });

  return rows.map(({ receiver, reviews, donation: { donor, ...donation }, ...reservation }) => {
    const other = isDonor ? receiver : donor;
    const showPhone = canSeePhone(reservation.status);
    return {
      ...reservation,
      donation,
      myRole: user.role as "donor" | "receiver",
      myRating: reviews[0]?.rating ?? null,
      otherPerson: {
        id: other.id,
        name: other.name,
        role: isDonor ? "receiver" : "donor",
        phone: showPhone ? other.phone : null,
        phoneVisible: showPhone,
      },
    };
  });
}

/** One reservation as listMyReservations returns it. */
export type MyReservation = Awaited<ReturnType<typeof listMyReservations>>[number];

/** The active (pending/confirmed) reservation on a donation, with the receiver's name. */
export function getActiveReservation(donationId: number) {
  return db.reservation.findFirst({
    where: { donationId, status: { in: [...ACTIVE_STATUSES] } },
    include: { receiver: { select: { id: true, name: true, phone: true } } },
    orderBy: { reservedAt: "desc" },
  });
}

/** A receiver's most recent reservation on one donation (any status), or null. */
export function getMyLatestReservation(donationId: number, receiverId: number) {
  return db.reservation.findFirst({
    where: { donationId, receiverId },
    orderBy: { reservedAt: "desc" },
  });
}

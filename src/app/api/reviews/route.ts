// POST /api/reviews: the receiver of a COMPLETED reservation rates the donor (1-5, optional comment).
// Once per reservation. Updates the donor's rating and notifies them (one transaction).
import { NextResponse } from "next/server";
import { handle, parseBody } from "@/lib/api";
import { requireVerifiedUser } from "@/lib/auth";
import { createReview, createReviewSchema } from "@/lib/reviews";

export const POST = handle(async (request: Request) => {
  const receiver = await requireVerifiedUser("receiver"); // a confirmed email is needed to rate
  const input = await parseBody(request, createReviewSchema);
  const review = await createReview(receiver, input);
  return NextResponse.json({ review }, { status: 201 });
});

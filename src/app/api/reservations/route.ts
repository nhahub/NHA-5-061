// POST /api/reservations: a receiver reserves a donation. Body: { donationId }.
import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, parseBody } from "@/lib/api";
import { requireVerifiedUser } from "@/lib/auth";
import { reserveDonation } from "@/lib/reservations";

/** Body of POST: { donationId: 12 }. */
const bodySchema = z.object({
  donationId: z
    .number({ error: "donationIdInvalid" })
    .int({ error: "donationIdInvalid" })
    .positive({ error: "donationIdInvalid" }),
});

export const POST = handle(async (request: Request) => {
  const receiver = await requireVerifiedUser("receiver"); // a confirmed email is needed to reserve
  const { donationId } = await parseBody(request, bodySchema);

  const reservation = await reserveDonation(receiver, donationId);
  return NextResponse.json({ reservation }, { status: 201 });
});

// GET /api/reservations/mine
//   receiver: their own reservations; donor: reservations on their donations.
//   The other person's phone is included only once the reservation is confirmed or completed.
import { NextResponse, connection } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { listMyReservations } from "@/lib/reservations";

export const GET = handle(async () => {
  await connection();
  const user = await requireUser("donor", "receiver");
  const reservations = await listMyReservations(user);
  return NextResponse.json({ reservations });
});

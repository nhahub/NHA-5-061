// PATCH /api/reservations/[id]  Body: { action: "confirm" | "complete" | "cancel" }
//   confirm:  donor, from pending
//   complete: donor, from confirmed (donation becomes completed, completedAt is set)
//   cancel:   donor or receiver, from pending/confirmed (donation goes back to available)
import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, parseBody, parseId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { RESERVATION_ACTIONS, changeReservation } from "@/lib/reservations";

/** Body of PATCH: which action to do. */
const bodySchema = z.object({
  action: z.enum(RESERVATION_ACTIONS, { error: "actionInvalid" }),
});

export const PATCH = handle(async (request: Request, ctx: RouteContext<"/api/reservations/[id]">) => {
  const id = parseId((await ctx.params).id);
  const user = await requireUser();
  const { action } = await parseBody(request, bodySchema);

  const reservation = await changeReservation(user, id, action);
  return NextResponse.json({ reservation });
});

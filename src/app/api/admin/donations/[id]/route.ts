// PATCH  /api/admin/donations/[id] { action: "remove" }: mark removed (cancels active reservations).
// DELETE /api/admin/donations/[id]: delete for good, only with no active reservation.
// Admins only. The donor is notified either way.
import { NextResponse } from "next/server";
import { handle, parseBody, parseId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { adminDonationActionSchema, deleteDonation, removeDonation } from "@/lib/admin";

/** The route's context: Next passes the [id] from the URL in ctx.params. */
type Ctx = RouteContext<"/api/admin/donations/[id]">;

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  await requireUser("admin");
  const id = parseId((await ctx.params).id);
  await parseBody(request, adminDonationActionSchema);
  return NextResponse.json({ ok: true, ...(await removeDonation(id)) });
});

export const DELETE = handle(async (_request: Request, ctx: Ctx) => {
  await requireUser("admin");
  const id = parseId((await ctx.params).id);
  await deleteDonation(id);
  return NextResponse.json({ ok: true });
});

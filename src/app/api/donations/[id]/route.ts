// GET    /api/donations/[id]: public details (with donor name and rating).
//        Removed donations and donations of suspended donors: only the donor and admins.
// PATCH  /api/donations/[id]: owner only, only while "available".
// DELETE /api/donations/[id]: owner only, not while reserved.
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { ApiError, handle, parseBody, parseId } from "@/lib/api";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { checkDonationTimes, updateDonationSchema } from "@/lib/donation-rules";
import { donorPublicSelect, getDonation, hasActiveReservation, isHiddenFrom } from "@/lib/donations";
import { deletePhoto } from "@/lib/uploads";

/** The route's context: Next passes the [id] from the URL in ctx.params. */
type Ctx = RouteContext<"/api/donations/[id]">;

/** Load the donation and make sure the logged-in user owns it. */
async function loadOwnDonation(ctx: Ctx) {
  const id = parseId((await ctx.params).id);
  const user = await requireUser();
  const donation = await getDonation(id);
  if (!donation) throw new ApiError(404, "donationNotFound");
  if (donation.donorId !== user.id) {
    throw new ApiError(403, "notOwner");
  }
  return donation;
}

export const GET = handle(async (_request: Request, ctx: Ctx) => {
  await connection();
  const id = parseId((await ctx.params).id);
  const donation = await getDonation(id);
  if (!donation) throw new ApiError(404, "donationNotFound");
  if (isHiddenFrom(donation, await getCurrentUser())) throw new ApiError(404, "donationNotFound");
  // donorActive is an internal flag, not part of the API response.
  const { donorActive, ...publicDonation } = donation;
  void donorActive;
  return NextResponse.json({ donation: publicDonation });
});

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  const donation = await loadOwnDonation(ctx);
  if (donation.status !== "available") {
    throw new ApiError(409, "donationNotEditable", { status: donation.status });
  }

  const changes = await parseBody(request, updateDonationSchema);

  // Check the time rules on the result (old values + new values together).
  const merged = { ...donation, ...changes };
  const timeErrors = checkDonationTimes(merged);
  const firstField = Object.keys(timeErrors)[0];
  if (firstField) {
    throw new ApiError(400, timeErrors[firstField as keyof typeof timeErrors]!, undefined, timeErrors);
  }

  const updated = await db.donation.update({
    where: { id: donation.id },
    data: changes,
    include: { donor: { select: donorPublicSelect } },
  });
  return NextResponse.json({ donation: updated });
});

export const DELETE = handle(async (_request: Request, ctx: Ctx) => {
  const donation = await loadOwnDonation(ctx);
  if (donation.status === "reserved" || (await hasActiveReservation(donation.id))) {
    throw new ApiError(409, "donationReservedNoDelete");
  }

  await db.donation.delete({ where: { id: donation.id } });
  await deletePhoto(donation.imageFile);
  return NextResponse.json({ ok: true });
});

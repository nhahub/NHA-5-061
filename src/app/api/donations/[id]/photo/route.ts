// PUT    /api/donations/[id]/photo  (multipart/form-data, field "photo"): add or replace the photo.
// DELETE /api/donations/[id]/photo: remove the photo.
// Owner only, and only while the donation is "available". The old file is deleted from disk.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ApiError, handle, parseId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { donorPublicSelect } from "@/lib/donations";
import { deletePhoto, readForm, savePhotoFrom } from "@/lib/uploads";

/** The route's context: Next passes the [id] from the URL in ctx.params. */
type Ctx = RouteContext<"/api/donations/[id]/photo">;

/** The owner's available donation, or the right error. */
async function loadEditable(ctx: Ctx) {
  const id = parseId((await ctx.params).id);
  const user = await requireUser();
  const donation = await db.donation.findUnique({
    where: { id },
    select: { id: true, donorId: true, status: true, imageFile: true },
  });
  if (!donation) throw new ApiError(404, "donationNotFound");
  if (donation.donorId !== user.id) throw new ApiError(403, "notOwner");
  if (donation.status !== "available") throw new ApiError(409, "donationNotEditable", { status: donation.status });
  return donation;
}

/**
 * Point the donation at `next` (a new file name, or null), but only if nothing changed since
 * we read it (still available, still the same old photo). Returns false if it changed.
 */
async function swapPhoto(donation: { id: number; imageFile: string | null }, next: string | null) {
  const { count } = await db.donation.updateMany({
    where: { id: donation.id, status: "available", imageFile: donation.imageFile },
    data: { imageFile: next },
  });
  return count === 1;
}

export const PUT = handle(async (request: Request, ctx: Ctx) => {
  const donation = await loadEditable(ctx);
  const form = await readForm(request);
  const name = await savePhotoFrom(form.get("photo"));

  if (!(await swapPhoto(donation, name))) {
    await deletePhoto(name); // someone changed it meanwhile: keep the disk clean
    throw new ApiError(409, "donationChanged");
  }
  await deletePhoto(donation.imageFile); // the replaced photo
  const updated = await db.donation.findUnique({
    where: { id: donation.id },
    include: { donor: { select: donorPublicSelect } },
  });
  return NextResponse.json({ donation: updated });
});

export const DELETE = handle(async (_request: Request, ctx: Ctx) => {
  const donation = await loadEditable(ctx);
  if (donation.imageFile && !(await swapPhoto(donation, null))) throw new ApiError(409, "donationChanged");
  await deletePhoto(donation.imageFile);
  return NextResponse.json({ ok: true });
});

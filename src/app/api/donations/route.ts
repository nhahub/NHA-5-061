// GET  /api/donations: public list of available donations (filters, distance).
//                       ?mine=1 lets a logged-in donor see all of their own donations.
// POST /api/donations: create a donation (donors only). Either JSON, or multipart/form-data with
//                       the fields as JSON in "data" plus an optional "photo" file.
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { ApiError, handle, parseBody, parseQuery, validate } from "@/lib/api";
import { requireUser, requireVerifiedUser } from "@/lib/auth";
import { createDonationSchema, listDonationsQuery } from "@/lib/donation-rules";
import { donorPublicSelect, listDonations } from "@/lib/donations";
import { notifyNearbyReceivers } from "@/lib/notifications";
import { deletePhoto, readForm, savePhotoFrom } from "@/lib/uploads";

export const GET = handle(async (request: Request) => {
  await connection(); // always run at request time (never cached at build)
  const filters = parseQuery(request, listDonationsQuery);

  const donorId = filters.mine ? (await requireUser("donor")).id : undefined;
  const donations = await listDonations(filters, donorId);
  return NextResponse.json({ donations });
});

export const POST = handle(async (request: Request) => {
  const donor = await requireVerifiedUser("donor"); // a confirmed email is needed to post

  let data;
  let imageFile: string | null = null;
  if ((request.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
    const form = await readForm(request);
    let fields: unknown;
    try {
      fields = JSON.parse(String(form.get("data") ?? ""));
    } catch {
      throw new ApiError(400, "invalidJson");
    }
    data = validate(createDonationSchema, fields); // check the fields BEFORE saving any file
    const photo = form.get("photo");
    if (photo && typeof photo !== "string" && photo.size > 0) imageFile = await savePhotoFrom(photo);
  } else {
    data = await parseBody(request, createDonationSchema);
  }

  let donation;
  try {
    donation = await db.donation.create({
      data: { ...data, imageFile, donorId: donor.id, status: "available" },
      include: { donor: { select: donorPublicSelect } },
    });
  } catch (error) {
    await deletePhoto(imageFile); // no donation = no orphan file
    throw error;
  }

  // Let receivers within 10 km know. A failure here must not undo the donation.
  let notifiedReceivers = 0;
  try {
    notifiedReceivers = await notifyNearbyReceivers({
      id: donation.id,
      lat: donation.lat,
      lng: donation.lng,
      quantity: donation.quantity,
      unit: donation.unit,
      foodType: donation.foodType,
      donorName: donation.donor.name,
    });
  } catch (error) {
    console.error("Failed to notify nearby receivers", error);
  }

  return NextResponse.json({ donation, notifiedReceivers }, { status: 201 });
});

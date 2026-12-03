// Donation queries shared by the API routes and the pages (server only).
import { db } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import type { ListDonationsFilters } from "@/lib/donation-rules";
import type { Prisma } from "@/generated/prisma/client";

/** Donor fields that anyone may see on a donation. */
export const donorPublicSelect = {
  id: true,
  name: true,
  ratingAverage: true,
  ratingCount: true,
} as const;

/** Any available donation whose expiry time has passed becomes "expired". */
export async function expireOldDonations(now = new Date()): Promise<number> {
  const { count } = await db.donation.updateMany({
    where: { status: "available", expiryTime: { lte: now } },
    data: { status: "expired" },
  });
  return count;
}

/**
 * List donations.
 * - Public (no donorId): only "available" donations from donors who are not suspended.
 * - Mine (donorId given): all of that donor's donations, any status.
 * With lat/lng: adds distanceKm, sorts nearest first, and applies maxKm.
 */
export async function listDonations(filters: ListDonationsFilters, donorId?: number) {
  await expireOldDonations();

  const where: Prisma.DonationWhereInput = donorId ? { donorId } : { status: "available", donor: { status: "active" } };
  if (filters.foodType) where.foodType = filters.foodType;
  if (filters.q) {
    // SQLite "contains" is case-insensitive for English letters.
    where.OR = [
      { foodType: { contains: filters.q } },
      { description: { contains: filters.q } },
      { address: { contains: filters.q } },
    ];
  }

  const rows = await db.donation.findMany({
    where,
    include: { donor: { select: donorPublicSelect } },
    orderBy: donorId ? { createdAt: "desc" } : { expiryTime: "asc" },
    take: 200,
  });

  const { lat, lng, maxKm } = filters;
  if (lat === undefined || lng === undefined) {
    return rows.map((d) => ({ ...d, distanceKm: null as number | null }));
  }

  return rows
    .map((d) => ({ ...d, distanceKm: Math.round(distanceKm(lat, lng, d.lat, d.lng) * 10) / 10 }))
    .filter((d) => maxKm === undefined || d.distanceKm <= maxKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** One donation in a list (with its donor, and distanceKm when a location was given). */
export type DonationListItem = Awaited<ReturnType<typeof listDonations>>[number];

/** One donation with its donor's public info (+ whether the donor is active), or null. Expires it first if needed. */
export async function getDonation(id: number) {
  await expireOldDonations();
  const row = await db.donation.findUnique({
    where: { id },
    include: { donor: { select: { ...donorPublicSelect, status: true } } },
  });
  if (!row) return null;
  const {
    donor: { status, ...donor },
    ...donation
  } = row;
  return { ...donation, donor, donorActive: status === "active" };
}

/**
 * Removed donations, and donations of suspended donors, are hidden from everyone
 * except the donor and admins.
 */
export function isHiddenFrom(
  donation: { status: string; donorId: number; donorActive: boolean },
  viewer: { id: number; role: string } | null,
): boolean {
  if (donation.status !== "removed" && donation.donorActive) return false;
  return viewer?.id !== donation.donorId && viewer?.role !== "admin";
}

/** One donation as getDonation returns it (never null). */
export type DonationDetails = NonNullable<Awaited<ReturnType<typeof getDonation>>>;

/** True if the donation has a reservation that is still active (pending or confirmed). */
export async function hasActiveReservation(donationId: number): Promise<boolean> {
  const count = await db.reservation.count({
    where: { donationId, status: { in: ["pending", "confirmed"] } },
  });
  return count > 0;
}

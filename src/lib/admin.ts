// Admin panel logic. Every admin API route calls requireUser("admin") first;
// these functions assume that check already happened.
import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { publicUserSelect } from "@/lib/auth";
import { expireOldDonations } from "@/lib/donations";
import { notify } from "@/lib/notifications";
import { refreshRating } from "@/lib/reviews";
import { deletePhoto } from "@/lib/uploads";
import { ROLES } from "@/lib/validation";

/** Every donation status the admin can filter by (also "removed", which visitors never see). */
export const DONATION_STATUSES = ["available", "reserved", "completed", "expired", "removed"] as const;
/** Every reservation status, for the counters. */
const RESERVATION_STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;
/** An account is either active or suspended (blocked by an admin). */
const USER_STATUSES = ["active", "suspended"] as const;

/** Count rows per value, with 0 for values that have no rows. */
function tally<K extends string>(keys: readonly K[], groups: { key: string; n: number }[]) {
  const out = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const g of groups) if (g.key in out) out[g.key as K] = g.n;
  return out;
}

/** Counters at the top of /admin. */
export async function getAdminCounters() {
  await expireOldDonations();
  const [users, donations, reservations] = await Promise.all([
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
    db.donation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.reservation.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  return {
    users: tally(
      ROLES,
      users.map((g) => ({ key: g.role, n: g._count._all })),
    ),
    donations: tally(
      DONATION_STATUSES,
      donations.map((g) => ({ key: g.status, n: g._count._all })),
    ),
    reservations: tally(
      RESERVATION_STATUSES,
      reservations.map((g) => ({ key: g.status, n: g._count._all })),
    ),
  };
}

// ---------- users

export const adminUsersQuery = z.object({
  q: z.string().trim().max(100, { error: "searchMax" }).optional(),
  role: z.enum(ROLES, { error: "roleFilterInvalid" }).optional(),
});

/** Users for the admin table, newest first (at most 200), filtered by name/email and role. */
export function listUsers(filters: z.infer<typeof adminUsersQuery>) {
  return db.user.findMany({
    where: {
      ...(filters.role ? { role: filters.role } : {}),
      ...(filters.q ? { OR: [{ name: { contains: filters.q } }, { email: { contains: filters.q } }] } : {}),
    },
    select: publicUserSelect,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

/** Body of PATCH /api/admin/users/[id]: { status: "active" | "suspended" }. */
export const setUserStatusSchema = z.object({
  status: z.enum(USER_STATUSES, { error: "userStatusInvalid" }),
});

/** Suspend or re-activate an account. An admin can't suspend themselves. */
export async function setUserStatus(admin: { id: number }, userId: number, status: (typeof USER_STATUSES)[number]) {
  if (userId === admin.id && status === "suspended") throw new ApiError(400, "cantSuspendSelf");
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new ApiError(404, "userNotFound");
  // Suspended users are blocked on their very next request: requireUser() reads the status every time.
  return db.user.update({ where: { id: userId }, data: { status }, select: publicUserSelect });
}

// ---------- donations

export const adminDonationsQuery = z.object({
  q: z.string().trim().max(100, { error: "searchMax" }).optional(),
  status: z.enum(DONATION_STATUSES, { error: "statusFilterInvalid" }).optional(),
});

/**
 * Every donation for the admin table (any status, newest first, at most 200), with its donor and whether someone has it reserved now.
 */
export async function listAllDonations(filters: z.infer<typeof adminDonationsQuery>) {
  await expireOldDonations();
  const rows = await db.donation.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.q
        ? {
            OR: [
              { foodType: { contains: filters.q } },
              { description: { contains: filters.q } },
              { address: { contains: filters.q } },
            ],
          }
        : {}),
    },
    include: {
      donor: { select: { id: true, name: true } },
      reservations: { where: { status: { in: ["pending", "confirmed"] } }, select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return rows.map(({ reservations, ...d }) => ({ ...d, hasActiveReservation: reservations.length > 0 }));
}

/** Body of PATCH /api/admin/donations/[id]: { action: "remove" }. */
export const adminDonationActionSchema = z.object({
  action: z.literal("remove", { error: "adminActionInvalid" }),
});

/** The part of a donation a notification text needs (how much, of what). */
const what = (d: { quantity: number; unit: string; foodType: string }) => ({
  qty: d.quantity,
  unit: d.unit,
  foodType: d.foodType,
});

/**
 * "Mark removed": hidden from browsing but kept for history. Any active reservation is
 * cancelled (and its receiver told). The donor is notified. All in one transaction.
 */
export async function removeDonation(donationId: number) {
  return db.$transaction(async (tx) => {
    const donation = await tx.donation.findUnique({ where: { id: donationId } });
    if (!donation) throw new ApiError(404, "donationNotFound");
    if (donation.status === "removed") throw new ApiError(409, "donationAlreadyRemoved");

    const active = await tx.reservation.findMany({
      where: { donationId, status: { in: ["pending", "confirmed"] } },
      select: { id: true, receiverId: true },
    });
    if (active.length > 0) {
      await tx.reservation.updateMany({
        where: { id: { in: active.map((r) => r.id) } },
        data: { status: "cancelled" },
      });
      for (const r of active) {
        await notify(
          { userId: r.receiverId, type: "reservation_removed", params: what(donation), link: "/reservations?tab=past" },
          tx,
        );
      }
    }

    await tx.donation.update({ where: { id: donationId }, data: { status: "removed" } });
    await notify(
      { userId: donation.donorId, type: "donation_removed", params: what(donation), link: "/dashboard" },
      tx,
    );
    return { cancelledReservations: active.length };
  });
}

/**
 * Delete for good: only when nobody has an active reservation on it.
 * Its old reservations (and their reviews) go with it, so the donor's rating is recounted.
 */
export async function deleteDonation(donationId: number) {
  const photo = await db.$transaction(async (tx) => {
    const donation = await tx.donation.findUnique({ where: { id: donationId } });
    if (!donation) throw new ApiError(404, "donationNotFound");
    const active = await tx.reservation.count({ where: { donationId, status: { in: ["pending", "confirmed"] } } });
    if (active > 0 || donation.status === "reserved") throw new ApiError(409, "donationActiveNoDelete");

    await tx.donation.delete({ where: { id: donationId } });
    await refreshRating(donation.donorId, tx);
    await notify(
      { userId: donation.donorId, type: "donation_removed", params: what(donation), link: "/dashboard" },
      tx,
    );
    return donation.imageFile;
  });
  await deletePhoto(photo); // after the delete is committed
}

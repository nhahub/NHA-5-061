// Numbers for the landing page and the dashboards, all counted live from the database.
import { db } from "@/lib/db";
import { IMPACT_DAYS, cairoDay, lastDays } from "@/lib/impact";
import { expireOldDonations, listDonations } from "@/lib/donations";
import { NEARBY_KM } from "@/lib/notifications";
import { ACTIVE_STATUSES, listMyReservations } from "@/lib/reservations";

/** The logged-in user the dashboard is for. */
type Actor = { id: number; role: string; name: string };

/** Landing page: totals for the whole site. */
export async function getPlatformStats() {
  const [completedPickups, donationsPosted, donors, receivers] = await Promise.all([
    db.reservation.count({ where: { status: "completed" } }),
    db.donation.count(),
    db.user.count({ where: { role: "donor", status: "active" } }),
    db.user.count({ where: { role: "receiver", status: "active" } }),
  ]);
  return { completedPickups, donationsPosted, donors, receivers };
}

/**
 * Donor dashboard: my numbers, reservations waiting for me, all my donations, and (same rules
 * as /impact, only my donations) completed pickups per Cairo day for the last 30 days and the
 * quantity rescued per unit (units are never added together).
 */
export async function getDonorDashboard(donor: Actor, now = new Date()) {
  await expireOldDonations(now);
  const days = lastDays(IMPACT_DAYS, now);
  const since = new Date(`${days[0]}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - 1);

  const [activeDonations, completedPickups, pending, donations, recent, rescued] = await Promise.all([
    db.donation.count({ where: { donorId: donor.id, status: { in: ["available", "reserved"] } } }),
    db.reservation.count({ where: { status: "completed", donation: { donorId: donor.id } } }),
    listMyReservations(donor, ["pending"]),
    db.donation.findMany({ where: { donorId: donor.id }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.reservation.findMany({
      where: { status: "completed", completedAt: { gte: since }, donation: { donorId: donor.id } },
      select: { completedAt: true },
    }),
    db.donation.groupBy({
      by: ["unit"],
      where: { donorId: donor.id, status: "completed" },
      _sum: { quantity: true },
      _count: { _all: true },
    }),
  ]);

  const perDay = new Map(days.map((day) => [day, 0]));
  for (const r of recent) {
    const key = cairoDay(r.completedAt!);
    if (perDay.has(key)) perDay.set(key, perDay.get(key)! + 1);
  }

  return {
    activeDonations,
    completedPickups,
    waitingConfirm: pending.length,
    pending,
    donations,
    pickupsPerDay: days.map((date) => ({ date, count: perDay.get(date)! })),
    rescuedByUnit: rescued
      .map((g) => ({ unit: g.unit, quantity: Math.round((g._sum.quantity ?? 0) * 100) / 100, pickups: g._count._all }))
      .sort((a, b) => b.pickups - a.pickups || a.unit.localeCompare(b.unit)),
  };
}

/**
 * Receiver dashboard. `location` is the browser location, or the saved one, or null.
 * With a location: "near me" = available within NEARBY_KM, and the 6 nearest donations.
 * Without: all available donations, and the 6 that expire first (no distance).
 */
export async function getReceiverDashboard(receiver: Actor, location: { lat: number; lng: number } | null) {
  const [active, completedPickups, available] = await Promise.all([
    listMyReservations(receiver, ACTIVE_STATUSES),
    db.reservation.count({ where: { receiverId: receiver.id, status: "completed" } }),
    listDonations(location ?? {}), // also expires old donations first
  ]);
  const nearbyCount = location
    ? available.filter((d) => d.distanceKm !== null && d.distanceKm <= NEARBY_KM).length
    : available.length;
  return {
    activeReservations: active.length,
    completedPickups,
    nearbyCount,
    active,
    nearest: available.slice(0, 6),
  };
}

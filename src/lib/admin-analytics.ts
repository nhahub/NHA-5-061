// Numbers for the admin dashboard. Everything is COUNTED from the database (no estimates):
// totals, the last 7 days against the 7 days before, per-day activity for the last 30 Cairo days,
// what needs attention, the most active donors, and the latest sign-ups and donations.
import { db } from "@/lib/db";
import { expireOldDonations } from "@/lib/donations";
import { cairoDay, lastDays } from "@/lib/impact";

/** The charts cover this many days, ending today. */
const ANALYTICS_DAYS = 30;

/** One day in milliseconds. */
const DAY = 86_400_000;

/** Count rows whose date falls in [from, to). */
function inRange(dates: Date[], from: Date, to: Date) {
  return dates.filter((d) => d >= from && d < to).length;
}

/**
 * Every number on the admin dashboard, read in one go (11 queries run at the same time).
 * `now` can be passed in by tests; normally it is the current time.
 */
export async function getAdminAnalytics(now = new Date()) {
  await expireOldDonations(now);
  const days = lastDays(ANALYTICS_DAYS, now);
  // a day earlier than the first Cairo day, then keep only dates that land on one of our days
  const since = new Date(`${days[0]}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - 1);
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const twoWeeksAgo = new Date(now.getTime() - 14 * DAY);

  const [
    usersByRole,
    usersByStatus,
    unverified,
    donationsByStatus,
    reservationsByStatus,
    recentUsers,
    recentDonations,
    completed,
    latestUsers,
    latestDonations,
    completedByDonor,
  ] = await Promise.all([
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
    db.user.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.count({ where: { emailVerifiedAt: null } }),
    db.donation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.reservation.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, role: true } }),
    db.donation.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.reservation.findMany({
      where: { status: "completed", completedAt: { gte: since } },
      select: { completedAt: true },
    }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, name: true, role: true, status: true, createdAt: true, emailVerifiedAt: true },
    }),
    db.donation.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        quantity: true,
        unit: true,
        foodType: true,
        status: true,
        createdAt: true,
        donor: { select: { name: true } },
      },
    }),
    db.reservation.findMany({ where: { status: "completed" }, select: { donation: { select: { donorId: true } } } }),
  ]);

  const tally = (rows: { key: string; n: number }[]): Record<string, number> =>
    Object.fromEntries(rows.map((r) => [r.key, r.n]));
  const roles = tally(usersByRole.map((g) => ({ key: g.role, n: g._count._all })));
  const statuses = tally(usersByStatus.map((g) => ({ key: g.status, n: g._count._all })));
  const donations = tally(donationsByStatus.map((g) => ({ key: g.status, n: g._count._all })));
  const reservations = tally(reservationsByStatus.map((g) => ({ key: g.status, n: g._count._all })));
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

  // ---- per Cairo day, last 30 days
  const perDay = new Map(days.map((d) => [d, { donations: 0, pickups: 0, donors: 0, receivers: 0 }]));
  for (const d of recentDonations) {
    const key = cairoDay(d.createdAt);
    if (perDay.has(key)) perDay.get(key)!.donations++;
  }
  for (const r of completed) {
    const key = cairoDay(r.completedAt!);
    if (perDay.has(key)) perDay.get(key)!.pickups++;
  }
  for (const u of recentUsers) {
    const key = cairoDay(u.createdAt);
    if (!perDay.has(key)) continue;
    if (u.role === "donor") perDay.get(key)!.donors++;
    else if (u.role === "receiver") perDay.get(key)!.receivers++;
  }

  // ---- this week vs the week before (rolling 7 days)
  const userDates = recentUsers.map((u) => u.createdAt);
  const donationDates = recentDonations.map((d) => d.createdAt);
  const pickupDates = completed.map((r) => r.completedAt!);
  const week = (dates: Date[]) => ({
    current: inRange(dates, weekAgo, now),
    previous: inRange(dates, twoWeeksAgo, weekAgo),
  });

  // ---- finished reservations: how many ended in a pickup
  const finished = (reservations.completed ?? 0) + (reservations.cancelled ?? 0);

  // ---- most active donors (completed pickups of their donations)
  const pickupsByDonor = new Map<number, number>();
  for (const r of completedByDonor)
    pickupsByDonor.set(r.donation.donorId, (pickupsByDonor.get(r.donation.donorId) ?? 0) + 1);
  const topIds = [...pickupsByDonor.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topUsers = await db.user.findMany({
    where: { id: { in: topIds.map(([id]) => id) } },
    select: { id: true, name: true, ratingAverage: true, ratingCount: true },
  });
  const topDonors = topIds
    .map(([id, pickups]) => ({ ...topUsers.find((u) => u.id === id)!, pickups }))
    .filter((d) => d.name);

  return {
    users: {
      total: sum(roles),
      donors: roles.donor ?? 0,
      receivers: roles.receiver ?? 0,
      admins: roles.admin ?? 0,
      suspended: statuses.suspended ?? 0,
      unverified,
      week: week(userDates),
    },
    donations: { total: sum(donations), byStatus: donations, week: week(donationDates) },
    reservations: {
      total: sum(reservations),
      byStatus: reservations,
      finished,
      completedRate: finished > 0 ? (reservations.completed ?? 0) / finished : null,
    },
    pickups: { total: reservations.completed ?? 0, week: week(pickupDates) },
    perDay: days.map((date) => ({ date, ...perDay.get(date)! })),
    topDonors,
    latestUsers,
    latestDonations,
  };
}

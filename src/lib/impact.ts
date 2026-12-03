// Numbers for /impact and GET /api/impact. Everything is COUNTED from the database:
// no estimates, no conversions (kg are never turned into "meals"), and units are never added together.
import { db } from "@/lib/db";
import { expireOldDonations } from "@/lib/donations";
import { APP_TIME_ZONE } from "@/i18n/format";

/** The /impact chart covers this many days, ending today. */
export const IMPACT_DAYS = 30;

/** "2026-11-28" for a moment, as a calendar day in Cairo. */
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE });
/** The calendar day in Cairo for a moment, like "2026-11-28" (used to group things by day). */
export const cairoDay = (date: Date) => dayKeyFormat.format(date);

/** The last `days` calendar days in Cairo, oldest first, ending today ("2026-10-30" … "2026-11-28"). */
export function lastDays(days: number, now = new Date()): string[] {
  const [y, m, d] = cairoDay(now).split("-").map(Number);
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    // Plain calendar arithmetic in UTC (no time zone or daylight-saving surprises).
    out.push(new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10));
  }
  return out;
}

/** All the numbers on the public /impact page, counted from the database. */
export async function getImpact(now = new Date()) {
  await expireOldDonations(now);
  const days = lastDays(IMPACT_DAYS, now);
  // Start a day early, then keep only completions that fall on one of our Cairo days.
  const since = new Date(`${days[0]}T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - 1);

  const [completedPickups, activeDonors, activeReceivers, rescued, byFood, recent] = await Promise.all([
    db.reservation.count({ where: { status: "completed" } }),
    db.user.count({ where: { role: "donor", status: "active" } }),
    db.user.count({ where: { role: "receiver", status: "active" } }),
    // A completed pickup = a donation with status "completed" (one reservation each).
    db.donation.groupBy({
      by: ["unit"],
      where: { status: "completed" },
      _sum: { quantity: true },
      _count: { _all: true },
    }),
    // Every donation ever posted, except ones an admin removed as inappropriate.
    db.donation.groupBy({
      by: ["foodType"],
      where: { status: { not: "removed" } },
      _count: { _all: true },
    }),
    db.reservation.findMany({
      where: { status: "completed", completedAt: { gte: since } },
      select: { completedAt: true },
    }),
  ]);

  const perDay = new Map(days.map((day) => [day, 0]));
  for (const r of recent) {
    const key = cairoDay(r.completedAt!);
    if (perDay.has(key)) perDay.set(key, perDay.get(key)! + 1);
  }

  return {
    completedPickups,
    activeDonors,
    activeReceivers,
    rescuedByUnit: rescued
      .map((g) => ({
        unit: g.unit,
        // Round away floating-point noise (0.1 + 0.2), keep real decimals like 2.5 kg.
        quantity: Math.round((g._sum.quantity ?? 0) * 100) / 100,
        pickups: g._count._all,
      }))
      .sort((a, b) => b.pickups - a.pickups || a.unit.localeCompare(b.unit)),
    donationsByFoodType: byFood
      .map((g) => ({ foodType: g.foodType, count: g._count._all }))
      .sort((a, b) => b.count - a.count || a.foodType.localeCompare(b.foodType)),
    pickupsPerDay: days.map((date) => ({ date, count: perDay.get(date)! })),
    days: IMPACT_DAYS,
    timeZone: APP_TIME_ZONE,
    generatedAt: now.toISOString(),
  };
}

/** What getImpact returns. */
export type Impact = Awaited<ReturnType<typeof getImpact>>;

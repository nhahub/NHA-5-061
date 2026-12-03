// The admin's dashboard: platform numbers with 7-day trends, what needs attention, charts, top donors, latest activity.
import {
  EyeOff,
  Gauge,
  Hourglass,
  MailWarning,
  Minus,
  Package,
  PackageCheck,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { button } from "@/components/ui/button";
import { card, sectionTitle } from "@/components/ui/styles";
import { fmt } from "@/i18n/core";
import { getI18n } from "@/i18n/server";
import { getAdminAnalytics } from "@/lib/admin-analytics";
import { StackedBarsChart, TwoLinesChart } from "@/components/charts/LazyCharts";
import { SectionHead, DashStat } from "./shared";

/** A count for the last 7 days and for the 7 days before. */
type Week = { current: number; previous: number };

/** "3 in the last 7 days" + "+12% vs the 7 days before" (arrow + words, never colour alone). */
async function WeekTrend({ week, dark = false }: { week: Week; dark?: boolean }) {
  const { t, f } = await getI18n();
  const { current, previous } = week;
  const good = dark ? "text-mint" : "text-forest";
  const bad = dark ? "text-[#ffb4a8]" : "text-danger";
  let text = t.adminDash.same;
  let Icon = Minus;
  let tone = dark ? "text-white/70" : "text-muted";
  if (previous === 0) {
    if (current > 0) {
      text = t.adminDash.newSince;
      Icon = TrendingUp;
      tone = good;
    }
  } else if (current !== previous) {
    const up = current > previous;
    const pct = Math.round((Math.abs(current - previous) / previous) * 100);
    text = fmt(up ? t.adminDash.up : t.adminDash.down, { pct: f.number(pct) });
    Icon = up ? TrendingUp : TrendingDown;
    tone = up ? good : bad;
  }
  return (
    <span className="flex flex-col gap-0.5">
      <span className={dark ? "text-white/80" : "text-ink"}>
        {fmt(t.adminDash.lastWeek, { count: f.number(current) })}
      </span>
      <span className={`inline-flex items-center gap-1 font-semibold ${tone}`}>
        <Icon className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" aria-hidden />
        {text}
      </span>
    </span>
  );
}

/** Legend for a two-series chart: a colour swatch, the series name, and its 30-day total. */
function SeriesLegend({ items }: { items: { name: string; color: string; total: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {items.map((s) => (
        <li key={s.name} className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
          <span className="text-muted">{s.name}</span>
          <span className="font-semibold text-ink">{s.total}</span>
        </li>
      ))}
    </ul>
  );
}

/** Same series colors as AdminCharts.tsx (green, orange), for the legends. */
const SERIES_A = "#2f855a";
const SERIES_B = "#dd8a2e";
/** The order of the "Donations by status" bars. */
const STATUS_ORDER = ["available", "reserved", "completed", "expired", "removed"] as const;

/** The whole admin dashboard (numbers come from lib/admin-analytics.ts). */
export async function AdminView() {
  const { t, f } = await getI18n();
  const now = new Date();
  const a = await getAdminAnalytics(now);
  const sumOf = (k: "donations" | "pickups" | "donors" | "receivers") => a.perDay.reduce((n, d) => n + d[k], 0);
  const activity = a.perDay.map((d) => ({ label: f.day(d.date), a: d.donations, b: d.pickups }));
  const signups = a.perDay.map((d) => ({ label: f.day(d.date), a: d.donors, b: d.receivers }));
  const rate = a.reservations.completedRate;
  const statusMax = Math.max(1, ...STATUS_ORDER.map((s) => a.donations.byStatus[s] ?? 0));

  const attention = [
    {
      label: t.adminDash.pendingRes,
      value: a.reservations.byStatus.pending ?? 0,
      icon: Hourglass,
      href: "/admin?tab=donations&status=reserved",
    },
    { label: t.adminDash.unverified, value: a.users.unverified, icon: MailWarning, href: "/admin?tab=users" },
    { label: t.adminDash.suspended, value: a.users.suspended, icon: UserX, href: "/admin?tab=users" },
    {
      label: t.adminDash.removed,
      value: a.donations.byStatus.removed ?? 0,
      icon: EyeOff,
      href: "/admin?tab=donations&status=removed",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* headline numbers */}
      <section
        aria-label={t.adminDash.eyebrow}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4"
      >
        <DashStat
          label={t.adminDash.kpi.users}
          value={f.number(a.users.total)}
          icon={Users}
          tone="dark"
          note={
            <span className="flex flex-col gap-1.5">
              <span className="text-white/70">
                {fmt(t.adminDash.usersSplit, {
                  donors: f.number(a.users.donors),
                  receivers: f.number(a.users.receivers),
                  admins: f.number(a.users.admins),
                })}
              </span>
              <WeekTrend week={a.users.week} dark />
            </span>
          }
        />
        <DashStat
          label={t.adminDash.kpi.donations}
          value={f.number(a.donations.total)}
          icon={Package}
          note={<WeekTrend week={a.donations.week} />}
        />
        <DashStat
          label={t.adminDash.kpi.pickups}
          value={f.number(a.pickups.total)}
          icon={PackageCheck}
          note={<WeekTrend week={a.pickups.week} />}
        />
        <DashStat
          label={t.adminDash.kpi.rate}
          value={rate === null ? "—" : `${f.number(Math.round(rate * 100))}%`}
          icon={Gauge}
          tone="amber"
          note={
            <span className="flex flex-col gap-2">
              {rate !== null && (
                <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-high">
                  <span
                    className="block h-full rounded-full bg-forest"
                    style={{ width: `${Math.round(rate * 100)}%` }}
                  />
                </span>
              )}
              <span className="text-muted">
                {rate === null
                  ? t.adminDash.rateNone
                  : fmt(t.adminDash.rateNote, {
                      completed: f.number(a.pickups.total),
                      finished: f.number(a.reservations.finished),
                    })}
              </span>
            </span>
          }
        />
      </section>

      {/* what needs a look */}
      <section aria-labelledby="attention-title">
        <h2 id="attention-title" className="text-xs font-semibold tracking-widest text-muted uppercase">
          {t.adminDash.attentionTitle}
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {attention.map(({ label, value, icon: Icon, href }) => (
            <li key={label}>
              <Link href={href} className={`${card} flex items-center gap-3 p-4 transition-shadow hover:shadow-lift`}>
                <span
                  aria-hidden
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    value > 0 ? "bg-accent-soft text-accent-ink" : "bg-mint/50 text-mint-ink"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 text-sm text-muted">{label}</span>
                <span className={`font-heading text-2xl font-semibold ${value > 0 ? "text-accent-ink" : "text-ink"}`}>
                  {f.number(value)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* activity chart + donations by status */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section aria-labelledby="activity-title" className={`${card} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="activity-title" className={sectionTitle}>
                {t.adminDash.activityTitle}
              </h2>
              <p className="mt-1 text-sm text-muted">{t.adminDash.activityText}</p>
            </div>
            <SeriesLegend
              items={[
                { name: t.adminDash.seriesDonations, color: SERIES_A, total: f.number(sumOf("donations")) },
                { name: t.adminDash.seriesPickups, color: SERIES_B, total: f.number(sumOf("pickups")) },
              ]}
            />
          </div>
          <div className="mt-5" aria-hidden>
            <TwoLinesChart data={activity} names={[t.adminDash.seriesDonations, t.adminDash.seriesPickups]} />
          </div>
          <div className="sr-only">
            <table>
              <caption>{t.adminDash.activityTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.adminDash.tableDay}</th>
                  <th scope="col">{t.adminDash.seriesDonations}</th>
                  <th scope="col">{t.adminDash.seriesPickups}</th>
                </tr>
              </thead>
              <tbody>
                {a.perDay.map((d) => (
                  <tr key={d.date}>
                    <td>{f.day(d.date, "long")}</td>
                    <td>{f.number(d.donations)}</td>
                    <td>{f.number(d.pickups)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="status-title" className={`${card} p-5 sm:p-6`}>
          <h2 id="status-title" className={sectionTitle}>
            {t.adminDash.statusTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.adminDash.statusText}</p>
          <ul className="mt-5 flex flex-col gap-4">
            {STATUS_ORDER.map((s) => {
              const n = a.donations.byStatus[s] ?? 0;
              const pct = a.donations.total > 0 ? Math.round((n / a.donations.total) * 100) : 0;
              return (
                <li key={s}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-ink">{f.status(s)}</span>
                    <span className="text-muted">
                      <span className="font-semibold text-ink">{f.number(n)}</span> · {f.number(pct)}%
                    </span>
                  </div>
                  <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-high">
                    <div className="h-full rounded-full bg-forest" style={{ width: `${(n / statusMax) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* new accounts + most active donors */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section aria-labelledby="signups-title" className={`${card} p-5 sm:p-6`}>
          <h2 id="signups-title" className={sectionTitle}>
            {t.adminDash.signupsTitle}
          </h2>
          <div className="mt-3">
            <SeriesLegend
              items={[
                { name: t.adminDash.seriesDonors, color: SERIES_A, total: f.number(sumOf("donors")) },
                { name: t.adminDash.seriesReceivers, color: SERIES_B, total: f.number(sumOf("receivers")) },
              ]}
            />
          </div>
          <div className="mt-5" aria-hidden>
            <StackedBarsChart data={signups} names={[t.adminDash.seriesDonors, t.adminDash.seriesReceivers]} />
          </div>
          <div className="sr-only">
            <table>
              <caption>{t.adminDash.signupsTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.adminDash.tableDay}</th>
                  <th scope="col">{t.adminDash.seriesDonors}</th>
                  <th scope="col">{t.adminDash.seriesReceivers}</th>
                </tr>
              </thead>
              <tbody>
                {a.perDay.map((d) => (
                  <tr key={d.date}>
                    <td>{f.day(d.date, "long")}</td>
                    <td>{f.number(d.donors)}</td>
                    <td>{f.number(d.receivers)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="top-title" className={`${card} p-5 sm:p-6`}>
          <h2 id="top-title" className={sectionTitle}>
            {t.adminDash.topTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.adminDash.topText}</p>
          {a.topDonors.length === 0 ? (
            <p className="mt-6 text-sm text-muted">{t.adminDash.topEmpty}</p>
          ) : (
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-xs tracking-wider text-muted uppercase">
                  <th scope="col" className="py-2 text-start font-semibold">
                    {t.adminDash.donorCol}
                  </th>
                  <th scope="col" className="py-2 text-end font-semibold">
                    {t.adminDash.pickupsCol}
                  </th>
                  <th scope="col" className="py-2 text-end font-semibold">
                    {t.adminDash.ratingCol}
                  </th>
                </tr>
              </thead>
              <tbody>
                {a.topDonors.map((d, i) => (
                  <tr key={d.id} className="border-b border-line/60 last:border-0">
                    <td className="py-3">
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            i === 0 ? "bg-accent text-primary" : "bg-mint/60 text-mint-ink"
                          }`}
                        >
                          {f.number(i + 1)}
                        </span>
                        <bdi className="truncate font-medium text-ink">{d.name}</bdi>
                      </span>
                    </td>
                    <td className="py-3 text-end font-semibold text-ink">{f.number(d.pickups)}</td>
                    <td className="py-3 text-end text-muted">
                      {d.ratingCount > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-accent text-accent" aria-hidden />
                          {f.number(Math.round(d.ratingAverage * 10) / 10)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* latest accounts + latest donations */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section aria-labelledby="latest-users-title" className={`${card} p-5 sm:p-6`}>
          <SectionHead
            id="latest-users-title"
            title={t.adminDash.latestUsersTitle}
            link={{ href: "/admin?tab=users", label: t.adminDash.viewAll }}
          />
          <ul className="mt-3 divide-y divide-line/60">
            {a.latestUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-mint"
                >
                  {[...u.name.trim()][0]?.toUpperCase() ?? "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    <bdi>{u.name}</bdi>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {t.roles[u.role as keyof typeof t.roles]} · {f.timeAgo(u.createdAt, now)}
                  </p>
                </div>
                {u.status === "suspended" ? (
                  <StatusBadge status="suspended" />
                ) : !u.emailVerifiedAt ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink">
                    <MailWarning className="h-3.5 w-3.5" aria-hidden />
                    {t.adminDash.notVerified}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="latest-donations-title" className={`${card} p-5 sm:p-6`}>
          <SectionHead
            id="latest-donations-title"
            title={t.adminDash.latestDonationsTitle}
            link={{ href: "/admin?tab=donations", label: t.adminDash.viewAll }}
          />
          <ul className="mt-3 divide-y divide-line/60">
            {a.latestDonations.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/donations/${d.id}`}
                    className="block truncate text-sm font-medium text-ink hover:text-forest hover:underline"
                  >
                    {f.quantityOf(d.quantity, d.unit, d.foodType)}
                  </Link>
                  <p className="truncate text-xs text-muted">
                    <bdi>{d.donor.name}</bdi> · {f.timeAgo(d.createdAt, now)}
                  </p>
                </div>
                <StatusBadge status={d.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div>
        <Link href="/admin" className={button("primary", "md")}>
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {t.adminDash.openAdmin}
        </Link>
      </div>
    </div>
  );
}

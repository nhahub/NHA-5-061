// The donor's dashboard: number cards, reservations waiting for them, pickups chart, impact, and their donations by tab.
import { BellRing, Clock, HandHeart, Leaf, PackageCheck, Pencil, Plus, Star, Store, Timer } from "lucide-react";
import Link from "next/link";
import { DonationPhoto } from "@/components/DonationPhoto";
import { StatusBadge } from "@/components/StatusBadge";
import { button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { card, noArrow } from "@/components/ui/styles";
import { fmt, plural } from "@/i18n/core";
import { getI18n } from "@/i18n/server";
import { getDonorDashboard } from "@/lib/stats";
import { expiresSoon } from "@/i18n/format";
import { PickupsPerDayChart } from "@/components/charts/LazyCharts";
import { ReservationActions } from "../reservations/ReservationActions";
import { Forward } from "@/components/ui/Forward";
import { DashStat } from "./shared";
import type { User } from "./shared";

/** The status tabs above "My donations" (no tab = all). */
const DONOR_TABS = ["available", "reserved", "completed", "expired"] as const;

/** The whole donor dashboard. `tab` is the chosen status tab (?tab=...). */
export async function DonorView({ user, tab }: { user: User; tab?: string }) {
  const { t, f, locale } = await getI18n();
  const now = new Date();
  const data = await getDonorDashboard(user, now);
  const expiringSoon = data.donations.filter((d) => d.status === "available" && expiresSoon(d.expiryTime, now)).length;
  const last30 = data.pickupsPerDay.reduce((sum, d) => sum + d.count, 0);
  const activeTab = (DONOR_TABS as readonly string[]).includes(tab ?? "") ? tab! : null;
  const shown = activeTab ? data.donations.filter((d) => d.status === activeTab) : data.donations;
  const countOf = (status: string) => data.donations.filter((d) => d.status === status).length;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DashStat
          label={t.dashboard.stats.activeDonations}
          value={f.number(data.activeDonations)}
          icon={Store}
          note={
            expiringSoon > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-danger">
                <span className="h-1.5 w-1.5 rounded-full bg-danger" aria-hidden />
                {plural(locale, t.dashboard.expiringSoon, expiringSoon)}
              </span>
            )
          }
        />
        <DashStat
          label={t.dashboard.stats.completedPickups}
          value={f.number(data.completedPickups)}
          icon={PackageCheck}
        />
        <DashStat
          label={t.dashboard.stats.waitingConfirm}
          value={f.number(data.waitingConfirm)}
          icon={BellRing}
          tone="amber"
          highlight={data.waitingConfirm > 0}
          note={
            data.waitingConfirm > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">
                {t.dashboard.needsAction}
              </span>
            )
          }
        />
        <DashStat
          label={t.dashboard.rating}
          icon={Star}
          tone="amber"
          value={
            user.ratingCount > 0 ? (
              <>
                {f.number(Number(user.ratingAverage.toFixed(1)))}
                <span className="ms-1 text-base font-normal text-muted">/ {f.number(5)}</span>
              </>
            ) : (
              "–"
            )
          }
          note={
            <span className="text-muted">
              {user.ratingCount > 0
                ? plural(locale, t.dashboard.ratingBasedOn, user.ratingCount)
                : t.dashboard.noRatingYet}
            </span>
          }
        />
      </div>

      {/* reservations waiting for this donor: confirm or cancel right here */}
      {data.pending.length > 0 && (
        <section aria-labelledby="pending-title" className={`mt-8 p-5 sm:p-6 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="pending-title" className="flex items-center gap-2 text-lg font-semibold text-ink">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden />
              {plural(locale, t.dashboard.pendingTitle, data.pending.length)}
            </h2>
            <Link
              href="/reservations"
              className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
            >
              {noArrow(t.dashboard.manageReservations)}
              <Forward />
            </Link>
          </div>
          <p className="mt-1 text-sm text-muted">{t.dashboard.pendingText}</p>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {data.pending.slice(0, 4).map((r) => (
              <li key={r.id} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold text-ink">
                    <bdi>{r.otherPerson.name}</bdi>
                  </p>
                  <span className="shrink-0 text-xs text-muted">{f.timeAgo(r.reservedAt, now)}</span>
                </div>
                <Link
                  href={`/donations/${r.donation.id}`}
                  className="text-sm text-muted hover:text-primary hover:underline"
                >
                  {f.quantityOf(r.donation.quantity, r.donation.unit, r.donation.foodType)}
                </Link>
                <p className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm">
                  <Clock className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                  <span className="sr-only">{t.donation.pickupWindow}: </span>
                  {f.pickupWindow(r.donation.pickupStart, r.donation.pickupEnd)}
                </p>
                <ReservationActions reservationId={r.id} status={r.status} myRole="donor" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* pickups per day */}
        <section aria-labelledby="chart-title" className={`p-5 sm:p-6 ${card}`}>
          <h2 id="chart-title" className="text-lg font-semibold text-ink">
            {t.dashboard.chartTitle}
          </h2>
          <p className="text-sm text-muted">{t.dashboard.chartText}</p>
          {last30 === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-forest/20 bg-cream px-6 py-12 text-center text-sm text-muted">
              {t.impact.perDayEmpty}
            </p>
          ) : (
            <>
              <p className="mt-4 inline-flex rounded-2xl bg-surface px-4 py-2 text-sm">
                {plural(locale, t.impact.perDayTotal, last30)}
              </p>
              <div className="mt-4" aria-hidden>
                <PickupsPerDayChart data={data.pickupsPerDay.map((d) => ({ ...d, label: f.day(d.date) }))} />
              </div>
            </>
          )}
          <table className="sr-only">
            <caption>{t.dashboard.chartTitle}</caption>
            <thead>
              <tr>
                <th scope="col">{t.impact.tableDay}</th>
                <th scope="col">{t.impact.tableCount}</th>
              </tr>
            </thead>
            <tbody>
              {data.pickupsPerDay.map((d) => (
                <tr key={d.date}>
                  <td>{f.day(d.date, "long")}</td>
                  <td>{f.number(d.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* rescued so far, one line per unit */}
        <section
          aria-labelledby="impact-title"
          className="relative overflow-hidden rounded-[20px] bg-primary p-6 text-white shadow-lift"
        >
          <div aria-hidden className="absolute -inset-e-16 -top-16 h-48 w-48 rounded-full bg-forest" />
          <div className="relative">
            <h2
              id="impact-title"
              className="flex items-center justify-between text-xs font-semibold tracking-widest text-mint uppercase"
            >
              {t.dashboard.impactTitle}
              <Leaf className="h-5 w-5" aria-hidden />
            </h2>
            <p className="mt-6 font-heading text-6xl font-semibold tracking-tight">{f.number(data.completedPickups)}</p>
            <p className="mt-1 text-sm text-white/70">{t.dashboard.stats.completedPickups}</p>
            <p className="mt-6 text-xs text-white/60">{t.dashboard.impactText}</p>
            {data.rescuedByUnit.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-white/10 p-4 text-sm text-white/75">{t.dashboard.impactEmpty}</p>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {data.rescuedByUnit.map((r) => (
                  <li key={r.unit} className="rounded-2xl bg-white/10 p-3">
                    <p className="font-heading text-xl font-semibold">{f.quantity(r.quantity, r.unit)}</p>
                    <p className="text-xs text-white/60">{plural(locale, t.impact.fromPickups, r.pickups)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* my donations, with status tabs */}
      <section aria-labelledby="mine-title" className={`mt-8 p-5 sm:p-6 ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mine-title" className="text-lg font-semibold text-ink">
            {t.dashboard.myDonations}
          </h2>
          {data.donations.length > 0 && (
            <nav aria-label={t.dashboard.tabsLabel} className="-mx-1 overflow-x-auto px-1">
              <ul className="flex gap-1 rounded-full bg-surface p-1">
                {[null, ...DONOR_TABS].map((key) => {
                  const on = key === activeTab;
                  const n = key ? countOf(key) : data.donations.length;
                  return (
                    <li key={key ?? "all"}>
                      <Link
                        href={key ? `/dashboard?tab=${key}` : "/dashboard"}
                        scroll={false}
                        aria-current={on ? "page" : undefined}
                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${on ? "bg-white text-primary shadow-sm" : "text-muted hover:text-primary"}`}
                      >
                        {key ? f.status(key) : t.dashboard.tabAll} ({f.number(n)})
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>

        {data.donations.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={HandHeart}
            title={t.dashboard.noDonationsTitle}
            text={t.dashboard.noDonationsText}
            action={
              <Link href="/donations/new" className={button("primary", "md")}>
                <Plus className="h-4 w-4" aria-hidden />
                {t.dashboard.postFirst}
              </Link>
            }
          />
        ) : shown.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted">
            {t.dashboard.noneInTab}
          </p>
        ) : (
          <ul className="mt-5 flex flex-col gap-3">
            {shown.map((d) => (
              <li
                key={d.id}
                className="relative flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-3 transition-colors hover:bg-surface-high sm:flex-nowrap"
              >
                <DonationPhoto
                  imageFile={d.imageFile}
                  foodType={d.foodType}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-xl"
                  iconClass="text-2xl"
                  size="thumb"
                />
                <div className="min-w-0 flex-1">
                  {/* the title link covers the whole row (after:absolute); the edit button sits above it */}
                  <Link
                    href={`/donations/${d.id}`}
                    className="font-semibold text-ink after:absolute after:inset-0 after:rounded-2xl hover:text-secondary"
                  >
                    {f.quantity(d.quantity, d.unit)} · {f.food(d.foodType)}
                  </Link>
                  <p dir="auto" className="mt-0.5 line-clamp-1 text-sm text-muted ltr:text-left rtl:text-right">
                    {d.description}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      {f.pickupWindow(d.pickupStart, d.pickupEnd)}
                    </span>
                    {d.status === "available" && (
                      <span
                        className={`inline-flex items-center gap-1 ${expiresSoon(d.expiryTime, now) ? "font-semibold text-danger" : ""}`}
                      >
                        <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        {f.expiresIn(d.expiryTime, now)}
                      </span>
                    )}
                    <span>{fmt(t.dashboard.posted, { time: f.timeAgo(d.createdAt, now) })}</span>
                  </p>
                </div>
                {/* phones: on its own line under the text */}
                <div className="flex items-center gap-2 max-sm:w-full max-sm:ps-20">
                  <StatusBadge status={d.status} />
                  {d.status === "available" && (
                    <Link
                      href={`/donations/${d.id}/edit`}
                      aria-label={`${t.donation.edit}: ${f.quantityOf(d.quantity, d.unit, d.foodType)}`}
                      title={t.donation.edit}
                      className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-muted shadow-sm hover:text-primary"
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

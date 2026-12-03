// /impact: public (design: food_rescue_public_impact_dashboard, from its code.html).
// Only real numbers counted from the database (lib/impact.ts).
// Each chart has a title, axis labels, a short text summary, and a hidden data table
// for screen readers. A section with no data shows an empty state instead.
import type { Metadata } from "next";
import {
  BadgeCheck,
  Box,
  Croissant,
  HandHeart,
  Milk,
  PackageCheck,
  Scale,
  ShoppingBag,
  Soup,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";
import { Container } from "@/components/ui/Container";
import { card as cardBase } from "@/components/ui/styles";
import { Suspense } from "react";
import { fmt, plural } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { getImpact } from "@/lib/impact";
import { FoodTypeChart, PickupsPerDayChart } from "@/components/charts/LazyCharts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("impact") };
}

/** The page: a static header, then the numbers (counted on every visit). */
export default async function ImpactPage() {
  const { t } = await getI18n();
  return (
    <main className="flex-1 pb-16">
      {/* dark header over a faint photo */}
      <section className="relative isolate overflow-hidden bg-primary pt-14 pb-24 sm:pt-16">
        <Image
          src="/images/receivers-kitchen.webp"
          alt=""
          fill
          sizes="100vw"
          preload
          className="-z-20 object-cover opacity-25"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-r from-primary via-primary/90 to-primary/60 rtl:bg-linear-to-l"
        />
        <Container>
          <p className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-widest text-mint uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint motion-reduce:animate-none" aria-hidden />
            {t.impact.eyebrow}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl">{t.impact.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">{t.impact.subtitle}</p>
          <p className="mt-6 inline-flex max-w-2xl items-start gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" aria-hidden />
            {t.impact.honest}
          </p>
        </Container>
      </section>

      <Container className="relative z-10 -mt-14">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-white shadow-lift" />}>
          <Impact />
        </Suspense>
      </Container>
    </main>
  );
}

/** Card and empty-state styles used on this page. */
const card = `${cardBase} p-5 sm:p-7`;
const empty = "mt-4 rounded-2xl border border-dashed border-forest/20 bg-cream px-6 py-10 text-center text-muted";

/** The icon on each "food rescued" card, by unit. */
const UNIT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  meals: Soup,
  portions: UtensilsCrossed,
  kg: Scale,
  pieces: Croissant,
  boxes: Box,
  bags: ShoppingBag,
  liters: Milk,
};

/** Every number and chart on the page, from lib/impact.ts. */
async function Impact() {
  await connection(); // counted fresh on every visit
  const [{ t, f, locale }, data] = await Promise.all([getI18n(), getImpact()]);

  const perDay = data.pickupsPerDay.map((d) => ({ ...d, label: f.day(d.date) }));
  const last30 = perDay.reduce((sum, d) => sum + d.count, 0);
  const busiest = perDay.reduce((best, d) => (d.count > best.count ? d : best), perDay[0]);
  const byFood = data.donationsByFoodType.map((d) => ({ ...d, label: f.food(d.foodType) }));
  const totalDonations = byFood.reduce((sum, d) => sum + d.count, 0);

  const kpis = [
    {
      label: t.impact.completedPickups,
      value: data.completedPickups,
      icon: PackageCheck,
      text: t.impact.completedText,
    },
    { label: t.impact.activeDonors, value: data.activeDonors, icon: HandHeart, text: t.impact.donorsText },
    { label: t.impact.activeReceivers, value: data.activeReceivers, icon: Users, text: t.impact.receiversText },
  ];

  return (
    <>
      {/* Headline numbers */}
      <section>
        <div className="grid gap-4 md:grid-cols-3">
          {kpis.map(({ label, value, icon: Icon, text }) => (
            <div key={label} className={`${cardBase} p-6 shadow-lift`}>
              <div className="flex items-start justify-between gap-3">
                {/* dt then dd, side by side in the HTML (screen readers read "label: number") */}
                <dl className="flex flex-col-reverse">
                  <dt className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">{label}</dt>
                  <dd className="mb-1 font-heading text-5xl font-semibold tracking-tight text-ink">
                    {f.number(value)}
                  </dd>
                </dl>
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint/60 text-mint-ink"
                  aria-hidden
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{t.impact.activeNote}</p>
      </section>

      {/* Quantity rescued, one card per unit */}
      <section className="mt-12" aria-labelledby="rescued-title">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-surface-high/70 px-3 py-1 text-xs font-semibold tracking-[0.08em] text-secondary uppercase">
          <Scale className="h-3.5 w-3.5" aria-hidden />
          {t.impact.unitsEyebrow}
        </p>
        <h2 id="rescued-title" className="mt-3 text-3xl font-semibold tracking-tight text-ink">
          {t.impact.rescuedTitle}
        </h2>
        <p className="mt-2 max-w-2xl text-muted">{t.impact.rescuedText}</p>
        {data.rescuedByUnit.length === 0 ? (
          <p className={empty}>{t.impact.rescuedEmpty}</p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {data.rescuedByUnit.map((r) => {
              const Icon = UNIT_ICONS[r.unit] ?? Box;
              return (
                <li key={r.unit} className={`${cardBase} p-5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-primary"
                      aria-hidden
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-mint/50 px-2.5 py-0.5 text-[11px] font-semibold text-mint-ink">
                      {f.unitName(r.unit)}
                    </span>
                  </div>
                  <p className="mt-4 font-heading text-2xl font-semibold text-ink">{f.quantity(r.quantity, r.unit)}</p>
                  <p className="mt-1 text-xs text-muted">{plural(locale, t.impact.fromPickups, r.pickups)}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* the two charts, side by side on large screens */}
      <div className="mt-12 grid gap-6 lg:grid-cols-12">
        {/* Donations by food type */}
        <figure className={`lg:col-span-7 ${card}`} aria-labelledby="by-food-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="by-food-title" className="text-xl font-semibold text-ink">
              {t.impact.byFoodTitle}
            </h2>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
              {t.impact.allTime}
            </span>
          </div>
          {byFood.length === 0 ? (
            <p className={empty}>{t.impact.byFoodEmpty}</p>
          ) : (
            <>
              <div className="mt-4" aria-hidden>
                <FoodTypeChart data={byFood} />
              </div>
              <figcaption className="mt-2 text-sm text-muted">
                {plural(locale, t.impact.byFoodTotal, totalDonations)}{" "}
                {fmt(t.impact.byFoodTop, { food: byFood[0].label, count: f.number(byFood[0].count) })}
              </figcaption>
              <table className="sr-only">
                <caption>{t.impact.byFoodTitle}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.impact.tableFood}</th>
                    <th scope="col">{t.impact.tableCount}</th>
                  </tr>
                </thead>
                <tbody>
                  {byFood.map((d) => (
                    <tr key={d.foodType}>
                      <td>{d.label}</td>
                      <td>{f.number(d.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </figure>

        {/* Pickups per day */}
        <figure className={`lg:col-span-5 ${card}`} aria-labelledby="per-day-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="per-day-title" className="text-xl font-semibold text-ink">
              {t.impact.perDayTitle}
            </h2>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
              {t.impact.last30}
            </span>
          </div>
          {last30 === 0 ? (
            <p className={empty}>{t.impact.perDayEmpty}</p>
          ) : (
            <>
              <div className="mt-4" aria-hidden>
                <PickupsPerDayChart data={perDay} />
              </div>
              <figcaption className="mt-2 text-sm text-muted">
                {plural(locale, t.impact.perDayTotal, last30)}{" "}
                {fmt(t.impact.perDayBusiest, { day: f.day(busiest.date, "long"), count: f.number(busiest.count) })}
              </figcaption>
              <table className="sr-only">
                <caption>{t.impact.perDayTitle}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.impact.tableDay}</th>
                    <th scope="col">{t.impact.tableCount}</th>
                  </tr>
                </thead>
                <tbody>
                  {perDay.map((d) => (
                    <tr key={d.date}>
                      <td>{f.day(d.date, "long")}</td>
                      <td>{f.number(d.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </figure>
      </div>
    </>
  );
}

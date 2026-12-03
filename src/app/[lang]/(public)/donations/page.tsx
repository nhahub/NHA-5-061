// /donations: browse available food (design: food_rescue_browse_available_food). A list, or with
// ?view=map the list next to a map (map on top on phones). The header is static; the filters and
// the results depend on the URL, so each streams in behind its own <Suspense>.
// The food-type pills show live counts: we load the matches once without the type filter,
// count them per type, then keep the chosen type for the list (same result as filtering in SQL).
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowDownUp, List, Map as MapIcon, SearchX, ShoppingBasket } from "lucide-react";
import { DonationCard } from "@/components/DonationCard";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { DonationsMapLazy } from "@/components/map/MapLoaders";
import type { DonationMarker } from "@/components/map/DonationsMap";
import { plural, translateError } from "@/i18n/core";
import { expiresSoon } from "@/i18n/format";
import { getI18n, pageTitle } from "@/i18n/server";
import { FOOD_TYPES, listDonationsQuery } from "@/lib/donation-rules";
import { listDonations } from "@/lib/donations";
import { DonationFilters } from "./DonationFilters";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("browse") };
}

/** The page: a static header, then the filters and the results (each loads on its own). */
export default async function DonationsPage({ searchParams }: PageProps<"/[lang]/donations">) {
  const { t } = await getI18n();

  return (
    <main className="flex-1 pb-16">
      {/* dark header over a faint photo */}
      <section className="relative isolate overflow-hidden bg-primary pt-12 pb-20 sm:pt-14">
        <Image
          src="/images/hero-bakery.webp"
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
            {t.browse.eyebrow}
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">{t.browse.title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">{t.browse.subtitle}</p>
        </Container>
      </section>

      <Container className="relative z-10 -mt-10">
        <Suspense fallback={<div className="h-20 animate-pulse rounded-[20px] bg-white shadow-lift" />}>
          <DonationFilters />
        </Suspense>
      </Container>

      <Container>
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}

/** Reads the filters from the URL, loads the matching donations and shows them (list or map). */
async function Results({ searchParams }: { searchParams: PageProps<"/[lang]/donations">["searchParams"] }) {
  const raw = await searchParams;
  await connection();
  const { t, locale } = await getI18n();

  // Same validation as GET /api/donations (one value per key, empty values ignored).
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const v = Array.isArray(value) ? value[0] : value;
    if (v && v.trim() !== "" && key !== "mine" && key !== "view") query[key] = v;
  }
  const parsed = listDonationsQuery.safeParse(query);
  if (!parsed.success) {
    return (
      <p className="mt-8 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-danger">
        {translateError(t, parsed.error.issues[0].message)}{" "}
        <Link href="/donations" className="underline">
          {t.browse.resetFilters}
        </Link>
      </p>
    );
  }

  const { foodType, ...withoutType } = parsed.data;
  const matching = await listDonations(withoutType);
  const counts = new Map<string, number>();
  for (const d of matching) counts.set(d.foodType, (counts.get(d.foodType) ?? 0) + 1);
  const donations = foodType ? matching.filter((d) => d.foodType === foodType) : matching;
  const now = new Date();
  const view = Array.isArray(raw.view) ? raw.view[0] : raw.view;
  const showMap = view === "map";
  const sorted = parsed.data.lat !== undefined ? t.browse.sortedByDistance : t.browse.sortedBySoonest;

  const pills = (
    <TypePills
      query={query}
      view={view}
      active={foodType ?? null}
      total={matching.length}
      counts={counts}
      label={t.browse.foodTypeLabel}
      allLabel={t.browse.allFoodTypes}
    />
  );

  if (donations.length === 0) {
    const filtered = Object.keys(query).length > 0;
    return (
      <>
        {matching.length > 0 && pills}
        <EmptyState
          className="mt-8"
          icon={filtered ? SearchX : ShoppingBasket}
          title={filtered ? t.browse.emptyFilteredTitle : t.browse.emptyTitle}
          text={filtered ? t.browse.emptyFilteredText : t.browse.emptyText}
          action={
            filtered && (
              <Link href="/donations" className={button("primary", "md")}>
                {t.browse.clearFilters}
              </Link>
            )
          }
        />
      </>
    );
  }

  const list = donations.map((donation) => (
    <DonationCard key={donation.id} donation={donation} now={now} layout="row" />
  ));

  return (
    <>
      {pills}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-ink">{plural(locale, t.browse.count, donations.length)}</span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <ArrowDownUp className="h-4 w-4" aria-hidden />
            {sorted}
          </span>
        </p>
        <ViewToggle query={query} showMap={showMap} labels={t.browse} />
      </div>
      {showMap ? (
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* phones: the map first; large screens: the map stays in view next to the list */}
          <div className="h-88 overflow-hidden rounded-[20px] shadow-card sm:h-112 lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100dvh-8rem)]">
            <ResultsMap donations={donations} query={parsed.data} now={now} />
          </div>
          <div className="flex flex-col gap-4 lg:order-1">{list}</div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">{list}</div>
      )}
    </>
  );
}

/** "List | Map" switch. Keeps every filter in the URL, only changes ?view. */
function ViewToggle({
  query,
  showMap,
  labels,
}: {
  query: Record<string, string>;
  showMap: boolean;
  labels: { viewLabel: string; viewList: string; viewMap: string };
}) {
  const href = (map: boolean) => {
    const params = new URLSearchParams(query);
    if (map) params.set("view", "map");
    const qs = params.toString();
    return qs ? `/donations?${qs}` : "/donations";
  };
  const item = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
      active ? "bg-primary text-white shadow-sm" : "text-muted hover:text-primary"
    }`;
  return (
    <nav aria-label={labels.viewLabel} className="inline-flex rounded-full bg-surface p-1">
      <Link href={href(false)} aria-current={!showMap ? "page" : undefined} className={item(!showMap)}>
        <List className="h-4 w-4" aria-hidden />
        {labels.viewList}
      </Link>
      <Link href={href(true)} aria-current={showMap ? "page" : undefined} className={item(showMap)}>
        <MapIcon className="h-4 w-4" aria-hidden />
        {labels.viewMap}
      </Link>
    </nav>
  );
}

/** Map view: the same filtered donations as pins (texts prepared here, in the page language). */
async function ResultsMap({
  donations,
  query,
  now,
}: {
  donations: Awaited<ReturnType<typeof listDonations>>;
  query: { lat?: number; lng?: number };
  now: Date;
}) {
  const { f } = await getI18n();
  const markers: DonationMarker[] = donations.map((d) => ({
    id: d.id,
    lat: d.lat,
    lng: d.lng,
    food: f.food(d.foodType),
    quantity: f.quantity(d.quantity, d.unit),
    expires: f.expiresIn(d.expiryTime, now),
    soon: expiresSoon(d.expiryTime, now),
    foodType: d.foodType,
    imageFile: d.imageFile,
  }));
  const user = query.lat !== undefined && query.lng !== undefined ? { lat: query.lat, lng: query.lng } : null;
  return <DonationsMapLazy markers={markers} user={user} />;
}

/** Grey boxes with the results' shape, shown while they load. */
function ResultsSkeleton() {
  return (
    <div className="mt-6">
      <div className="h-10 w-2/3 animate-pulse rounded-full bg-surface" />
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-52 animate-pulse rounded-[20px] bg-surface" />
        ))}
      </div>
    </div>
  );
}

/** "All (12)", "Bakery (5)"…: one link per food type with matches (the chosen one always shows). */
async function TypePills({
  query,
  view,
  active,
  total,
  counts,
  label,
  allLabel,
}: {
  query: Record<string, string>;
  view: string | undefined;
  active: string | null;
  total: number;
  counts: Map<string, number>;
  label: string;
  allLabel: string;
}) {
  const { f } = await getI18n();
  const href = (type: string | null) => {
    const params = new URLSearchParams(query);
    if (type) params.set("foodType", type);
    else params.delete("foodType");
    if (view === "map") params.set("view", "map"); // stay on the map
    const qs = params.toString();
    return qs ? `/donations?${qs}` : "/donations";
  };
  const types = FOOD_TYPES.filter((type) => (counts.get(type) ?? 0) > 0 || type === active);
  const pill = (on: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      on ? "bg-primary text-white" : "border border-forest/10 bg-white text-forest hover:border-forest/30"
    }`;
  const count = (n: number, on: boolean) => (
    <span className={`text-xs ${on ? "text-white/70" : "text-subtle"}`}>({f.number(n)})</span>
  );

  return (
    <nav aria-label={label} className="-mx-5 mt-6 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 sm:flex-wrap">
        <li>
          <Link href={href(null)} aria-current={active === null ? "page" : undefined} className={pill(active === null)}>
            {allLabel} {count(total, active === null)}
          </Link>
        </li>
        {types.map((type) => (
          <li key={type}>
            <Link
              href={href(type)}
              aria-current={active === type ? "page" : undefined}
              className={pill(active === type)}
            >
              {f.food(type)} {count(counts.get(type) ?? 0, active === type)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

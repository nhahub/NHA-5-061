// Landing page "/". Almost everything is static text (prerendered per language).
// Three parts are live, each behind <Suspense>:
//  - the hero's main button ("Join the movement", or "Go to dashboard" when logged in),
//  - the stats, counted from the database,
//  - the newest available donations.
// If the database can't be read, the live parts are hidden: never made-up numbers or listings.
// Photos: public/images (see CREDITS.md); every name, number and listing comes from the database.
import {
  ArrowLeftRight,
  BellRing,
  CircleCheck,
  Handshake,
  LayoutDashboard,
  Navigation,
  Phone,
  Store,
  Timer,
  UserCheck,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Forward } from "@/components/ui/Forward";
import { connection } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { DonationCard } from "@/components/DonationCard";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { card, cardHover, eyebrow } from "@/components/ui/styles";
import { fmt, plural } from "@/i18n/core";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { listDonations } from "@/lib/donations";
import { getPlatformStats } from "@/lib/stats";

/** Arrows point "forward": right in English, left in Arabic. */
export default async function Home() {
  const { t } = await getI18n();
  // "Rescue food. Feed people." -> one sentence per line
  const titleLines = t.home.heroTitle.split(/(?<=\.)\s+/);

  return (
    <main className="flex-1">
      {/* ---------- Hero: full-width photo under a dark green veil */}
      <section className="relative isolate flex min-h-150 items-center overflow-hidden pt-20 pb-28 sm:min-h-160 sm:pb-32">
        <Image src="/images/hero-bakery.webp" alt="" fill preload sizes="100vw" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-primary via-primary/75 to-primary/50" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-r from-primary/90 via-primary/60 to-transparent rtl:bg-linear-to-l"
        />

        <Container className="flex flex-col items-start gap-6">
          <p className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-accent-soft uppercase">
            <span
              className="h-2 w-2 animate-pulse rounded-full bg-accent-soft motion-reduce:animate-none"
              aria-hidden
            />
            {t.home.heroEyebrow}
          </p>
          <h1 className="max-w-3xl text-[44px] leading-[1.08] font-bold tracking-tight text-white md:text-6xl lg:text-7xl">
            {titleLines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-white/80">{t.home.heroText}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Suspense fallback={<JoinButton label={t.home.joinCta} />}>
              <HeroMainButton />
            </Suspense>
            <Link href="/donations" className={button("glass", "lg")}>
              {t.home.browseCta}
            </Link>
          </div>
          <ul className="flex flex-wrap gap-2 pt-3">
            {t.home.heroPoints.map((point) => (
              <li
                key={point}
                className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm text-white"
              >
                <CircleCheck className="h-4 w-4 text-accent-soft" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ---------- Live stats, overlapping the hero (hidden if the database can't be read) */}
      <Suspense fallback={<StatsSkeleton />}>
        <LiveStats />
      </Suspense>

      {/* ---------- How it works */}
      <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-24 py-20 sm:py-24">
        <Container>
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-surface-high/70 px-4 py-1.5 text-xs font-semibold tracking-[0.08em] text-secondary uppercase">
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden />
              {t.home.howEyebrow}
            </p>
            <h2 id="how-title" className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {t.home.howTitle}
            </h2>
            <p className="mt-3 text-lg text-muted">{t.home.howText}</p>
          </div>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {t.home.steps.map((step, i) => (
              <li key={step.title} className={`flex flex-col gap-4 p-4 ${card} ${cardHover}`}>
                <div className="relative aspect-16/10 overflow-hidden rounded-2xl bg-surface">
                  <Image
                    src={["/images/step-post.webp", "/images/step-reserve.webp", "/images/step-pickup.webp"][i]}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                  <span className="glass absolute inset-s-3 top-3 rounded-full px-3 py-0.5 text-xs font-semibold tracking-wider text-primary uppercase">
                    {fmt(t.home.stepLabel, { n: `0${i + 1}` })}
                  </span>
                </div>
                <div className="px-1 pb-1">
                  <h3 className="text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ---------- For donors / for receivers */}
      <section className="pb-20 sm:pb-24">
        <Container className="flex flex-col gap-8">
          <Audience
            photo="/images/donor-chef.webp"
            photoTag={t.home.donorsPhotoTag}
            tagIcon={Store}
            label={t.home.donorsTitle}
            title={t.home.donorsHeading}
            text={t.home.donorsText}
            points={t.home.donorsPoints}
            icons={[Timer, UserCheck, LayoutDashboard]}
            tone="mint"
            cta={
              <Link href="/register" className={button("primary", "lg")}>
                {t.home.donorsCta}
                <Forward className="h-4.5 w-4.5" />
              </Link>
            }
          />
          <Audience
            reverse
            photo="/images/receivers-kitchen.webp"
            photoTag={t.home.receiversPhotoTag}
            tagIcon={Users}
            label={t.home.receiversTitle}
            title={t.home.receiversHeading}
            text={t.home.receiversText}
            points={t.home.receiversPoints}
            icons={[Navigation, BellRing, Phone]}
            tone="amber"
            cta={
              <Link href="/donations?view=map" className={button("accent", "lg")}>
                {t.home.receiversCta}
                <Forward className="h-4.5 w-4.5" />
              </Link>
            }
          />
        </Container>
      </section>

      {/* ---------- Available right now (real listings) */}
      <Suspense fallback={<AvailableSkeleton />}>
        <AvailableNow />
      </Suspense>

      {/* ---------- Closing call to action */}
      <section className="pb-20 sm:pb-24">
        <Container>
          <div className="relative isolate overflow-hidden rounded-[28px] bg-primary px-6 py-14 text-center shadow-modal sm:px-12 sm:py-20">
            <div aria-hidden className="absolute -inset-e-24 -top-24 -z-10 h-80 w-80 rounded-full bg-forest blur-3xl" />
            <div
              aria-hidden
              className="absolute -inset-s-16 -bottom-28 -z-10 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
            />
            <p className="glass-dark mx-auto inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.08em] text-mint uppercase">
              <Handshake className="h-3.5 w-3.5" aria-hidden />
              {t.home.heroEyebrow}
            </p>
            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              {t.home.ctaTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/75">{t.home.ctaText}</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/donations/new" className={button("accent", "lg")}>
                {t.home.donorsCta}
                <Forward className="h-4.5 w-4.5" />
              </Link>
              <Link href="/impact" className={button("glass", "lg")}>
                {t.home.impactCta}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}

/** The orange "Join" button that goes to sign-up. */
function JoinButton({ label }: { label: string }) {
  return (
    <Link href="/register" className={button("accent", "lg")}>
      {label}
      <Forward className="h-4.5 w-4.5" />
    </Link>
  );
}

/** "Join the movement" for guests, "Go to dashboard" for logged-in users. */
async function HeroMainButton() {
  const { t } = await getI18n();
  const user = await getCurrentUser().catch((error) => {
    unstable_rethrow(error);
    return null; // database problem: just show "Join the movement"
  });
  if (!user) return <JoinButton label={t.home.joinCta} />;
  return (
    <Link href="/dashboard" className={button("accent", "lg")}>
      {t.home.dashboardCta}
      <Forward className="h-4.5 w-4.5" />
    </Link>
  );
}

/** The four numbers under the hero, counted now (hidden if the database can't be read). */
async function LiveStats() {
  await connection(); // always count fresh numbers at request time
  const { t, f } = await getI18n();

  let stats;
  try {
    stats = await getPlatformStats();
  } catch (error) {
    unstable_rethrow(error);
    console.error("Landing stats: could not read the database", error);
    return null; // no fake numbers: hide the section
  }

  const items = [
    { key: "completedPickups", value: stats.completedPickups },
    { key: "donationsPosted", value: stats.donationsPosted },
    { key: "donors", value: stats.donors },
    { key: "receivers", value: stats.receivers },
  ] as const;

  return (
    <section aria-labelledby="stats-title" className="relative z-10 -mt-14">
      <Container>
        <div className="rounded-[20px] bg-white p-6 shadow-lift sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="stats-title" className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
              {t.home.statsTitle}
              <span className="inline-flex items-center gap-1 rounded-full bg-mint/60 px-2 py-0.5 text-[11px] font-semibold text-mint-ink">
                <span
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint-ink motion-reduce:animate-none"
                  aria-hidden
                />
                {t.home.live}
              </span>
            </h2>
            <Link
              href="/impact"
              className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
            >
              {t.home.impactCta}
              <Forward className="h-4.5 w-4.5" />
            </Link>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4 lg:divide-x lg:divide-line lg:rtl:divide-x-reverse">
            {items.map(({ key, value }) => (
              <div key={key} className="flex flex-col gap-1 lg:px-6 lg:first:ps-0">
                <dt className="order-1 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                  {t.home.stats[key]}
                </dt>
                <dd className="order-2 font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                  {f.number(value)}
                </dd>
                <dd className="order-3 text-sm text-muted">{t.home.statsHints[key]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}

/** A grey box while the stats load. */
function StatsSkeleton() {
  return (
    <div aria-hidden className="relative z-10 -mt-14">
      <Container>
        <div className="h-44 animate-pulse rounded-[20px] bg-white shadow-lift" />
      </Container>
    </div>
  );
}

/** The newest available donations (hidden if the database can't be read). */
async function AvailableNow() {
  await connection(); // listings change all the time
  const { t, locale } = await getI18n();

  let available;
  try {
    available = await listDonations({}); // available only, from active donors, expiring soonest first
  } catch (error) {
    unstable_rethrow(error);
    console.error("Landing listings: could not read the database", error);
    return null;
  }
  const now = new Date();

  return (
    <section aria-labelledby="available-title" className="pb-20 sm:pb-24">
      <Container>
        <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-mint/50 px-3 py-1 text-xs font-semibold tracking-[0.08em] text-secondary uppercase">
              <span
                className="h-2 w-2 animate-pulse rounded-full bg-secondary motion-reduce:animate-none"
                aria-hidden
              />
              {t.home.availableEyebrow}
            </p>
            <h2 id="available-title" className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {t.home.availableTitle}
            </h2>
          </div>
          {available.length > 0 && (
            <Link
              href="/donations"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-primary"
            >
              {plural(locale, t.home.availableAll, available.length)}
              <Forward className="h-4.5 w-4.5" />
            </Link>
          )}
        </div>
        {available.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-forest/20 bg-white/60 px-6 py-12 text-center">
            <p className="mx-auto max-w-md text-muted">{t.home.availableEmpty}</p>
            <Link href="/donations/new" className={button("primary", "md", "mt-6")}>
              {t.home.donorsCta}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {available.slice(0, 3).map((d) => (
              <DonationCard key={d.id} donation={d} now={now} />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

/** Grey boxes while the donations load. */
function AvailableSkeleton() {
  return (
    <div aria-hidden className="pb-20 sm:pb-24">
      <Container>
        <div className="mb-8 h-20 w-80 max-w-full animate-pulse rounded-2xl bg-surface" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-115 animate-pulse rounded-[20px] bg-surface" />
          ))}
        </div>
      </Container>
    </div>
  );
}

/** One "For donors" / "For receivers" section: a photo on one side, the text and points on the other. */
function Audience({
  reverse = false,
  photo,
  photoTag,
  tagIcon: TagIcon,
  label,
  title,
  text,
  points,
  icons,
  tone,
  cta,
}: {
  reverse?: boolean;
  photo: string;
  photoTag: string;
  tagIcon: React.ComponentType<{ className?: string }>;
  label: string;
  title: string;
  text: string;
  points: string[];
  icons: React.ComponentType<{ className?: string }>[];
  tone: "mint" | "amber";
  cta: React.ReactNode;
}) {
  const iconTile = tone === "mint" ? "bg-mint text-mint-ink" : "bg-accent-soft text-accent-ink";
  return (
    <div className="grid items-center gap-8 rounded-[28px] bg-surface p-5 sm:p-8 lg:grid-cols-2 lg:gap-14 lg:p-12">
      <div className={`relative aspect-4/3 overflow-hidden rounded-2xl shadow-card ${reverse ? "lg:order-2" : ""}`}>
        <Image src={photo} alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
        <span className="glass absolute inset-s-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-primary">
          <TagIcon className="h-4 w-4 text-secondary" aria-hidden />
          {photoTag}
        </span>
      </div>
      <div className="flex flex-col gap-5">
        <p className={eyebrow}>{label}</p>
        <h2 className="-mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h2>
        <p className="leading-relaxed text-muted">{text}</p>
        <ul className="flex flex-col gap-4">
          {points.map((point, i) => {
            const Icon = icons[i] ?? CircleCheck;
            return (
              <li key={point} className="flex items-center gap-4">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconTile}`}>
                  <Icon className="h-4.5 w-4.5" aria-hidden />
                </span>
                <span className="font-medium text-ink">{point}</span>
              </li>
            );
          })}
        </ul>
        <div className="pt-2">{cta}</div>
      </div>
    </div>
  );
}

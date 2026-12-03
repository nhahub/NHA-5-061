// /donations/[id]: full details (design: food_rescue_donation_details).
// Start column: photo, the key facts, the description and the donor's notes.
// End column: title + time left, what this visitor can do (reserve / owner controls),
// the donor, and the pickup location on a small map.
// The owner sees Edit/Delete and who reserved it; receivers see "Reserve now" and,
// after reserving, their reservation status.
import {
  CalendarClock,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Pencil,
  Phone,
  Star,
  StickyNote,
  Timer,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Forward } from "@/components/ui/Forward";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DonationPhoto } from "@/components/DonationPhoto";
import { PinMapLazy } from "@/components/map/MapLoaders";
import { StatusBadge } from "@/components/StatusBadge";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { card, eyebrow, noArrow } from "@/components/ui/styles";
import { fmt, plural } from "@/i18n/core";
import { expiresSoon } from "@/i18n/format";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { type DonationDetails, getDonation, isHiddenFrom } from "@/lib/donations";
import { canSeePhone, getActiveReservation, getMyLatestReservation } from "@/lib/reservations";
import { DeleteDonationButton } from "./DeleteDonationButton";
import { ReserveButton } from "./ReserveButton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("donation") };
}

/** The page frame; the details wait for the database. */
export default async function DonationPage({ params }: PageProps<"/[lang]/donations/[id]">) {
  return (
    <main className="flex-1 pb-16">
      <Container className="pt-6 sm:pt-8">
        <Suspense fallback={<div className="mt-8 h-128 animate-pulse rounded-[28px] bg-surface" />}>
          <Details params={params} />
        </Suspense>
      </Container>
    </main>
  );
}

/** Loads the donation (404 if missing or hidden from this visitor) and shows everything about it. */
async function Details({ params }: { params: PageProps<"/[lang]/donations/[id]">["params"] }) {
  const { id } = await params;
  await connection();

  const donationId = Number(id);
  if (!Number.isInteger(donationId) || donationId <= 0) notFound();

  const [{ t, f, locale }, donation, user] = await Promise.all([getI18n(), getDonation(donationId), getCurrentUser()]);
  if (!donation) notFound();
  // Removed by an admin, or the donor is suspended: only the donor and admins can still open it.
  if (isHiddenFrom(donation, user)) notFound();

  const now = new Date();
  const d = donation;
  const soon = expiresSoon(d.expiryTime, now);
  const title = f.quantityOf(d.quantity, d.unit, d.foodType);

  return (
    <>
      {/* breadcrumb: Browse food › Bakery › this donation */}
      <nav aria-label={t.donation.breadcrumb}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li>
            <Link href="/donations" className="hover:text-primary hover:underline">
              {t.nav.browseFood}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </li>
          <li>
            <Link href={`/donations?foodType=${d.foodType}`} className="hover:text-primary hover:underline">
              {f.food(d.foodType)}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </li>
          <li aria-current="page" className="font-medium text-ink">
            {fmt(t.donation.idLabel, { id: d.id })}
          </li>
        </ol>
      </nav>

      <article className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {/* ---------- start column. Phones: both columns melt into one list (max-lg:contents),
            ordered photo, title, actions, facts, description, donor, location. */}
        <div className="flex min-w-0 flex-col gap-6 max-lg:contents">
          <div className="relative overflow-hidden rounded-[28px] bg-surface shadow-card max-lg:order-1">
            <DonationPhoto
              imageFile={d.imageFile}
              foodType={d.foodType}
              alt={fmt(t.donation.photoAlt, { food: f.food(d.foodType) })}
              className="aspect-16/10 w-full"
              size="large"
              priority
            />
            <div className="absolute inset-x-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/95">
                <StatusBadge status={d.status} />
              </span>
              <span className="glass rounded-full px-3 py-0.5 text-xs font-semibold text-primary">
                {f.food(d.foodType)}
              </span>
            </div>
          </div>

          {/* key facts */}
          <dl className={`grid grid-cols-2 gap-px overflow-hidden max-lg:order-4 ${card} bg-line`}>
            <Fact icon={Package} label={t.donationForm.quantity} value={f.quantity(d.quantity, d.unit)} />
            <Fact icon={Clock} label={t.donation.pickupWindow} value={f.pickupWindow(d.pickupStart, d.pickupEnd)} />
            <Fact icon={Timer} label={t.donation.expires} value={f.dateTime(d.expiryTime)} />
            <Fact icon={CalendarClock} label={t.donation.posted} value={f.dateTime(d.createdAt)} />
          </dl>

          <section aria-labelledby="about-title" className={`${card} p-6 max-lg:order-5 sm:p-8`}>
            <h2 id="about-title" className="text-xl font-semibold text-ink">
              {t.donation.aboutTitle}
            </h2>
            <p
              dir="auto"
              className="mt-3 text-lg leading-relaxed whitespace-pre-line text-ink/85 ltr:text-left rtl:text-right"
            >
              {d.description}
            </p>
            {d.notes && (
              <div className="mt-6 flex gap-3 rounded-2xl bg-surface p-5">
                <StickyNote className="mt-0.5 h-5 w-5 shrink-0 text-accent-ink" aria-hidden />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink">{t.donation.notesTitle}</h3>
                  <p dir="auto" className="mt-1 whitespace-pre-line text-muted ltr:text-left rtl:text-right">
                    {d.notes}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* ---------- end column */}
        <aside className="flex flex-col gap-5 max-lg:contents">
          <div className={`${card} p-6 max-lg:order-2`}>
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="font-semibold tracking-[0.08em] uppercase">{fmt(t.donation.idLabel, { id: d.id })}</span>
              <span>{fmt(t.donation.postedAgo, { ago: f.timeAgo(d.createdAt, now) })}</span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
            {d.status === "available" && (
              <div
                className={`mt-5 flex items-start gap-3 rounded-2xl p-4 ${
                  soon ? "bg-[#ffdad6]/60 text-danger" : "bg-accent-soft/60 text-accent-ink"
                }`}
              >
                <Timer className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                <p>
                  <span className="block font-semibold">{f.expiresIn(d.expiryTime, now)}</span>
                  <span className="text-sm opacity-90">
                    {t.donation.expires}: {f.dateTime(d.expiryTime)}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="max-lg:order-3">
            <Actions donation={d} user={user} />
          </div>

          {/* the donor */}
          <div className={`${card} p-5 max-lg:order-6`}>
            <p className={eyebrow}>{t.donation.donatedBy}</p>
            <div className="mt-3 flex items-center gap-3">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-lg font-bold text-mint"
                aria-hidden
              >
                {d.donor.name.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p
                  dir="auto"
                  className="truncate font-heading text-lg font-semibold text-ink ltr:text-left rtl:text-right"
                >
                  {d.donor.name}
                </p>
                <p className="flex items-center gap-1 text-sm text-muted">
                  {d.donor.ratingCount > 0 ? (
                    <>
                      <Star className="h-4 w-4 fill-accent text-accent" aria-hidden />
                      {plural(locale, t.donation.reviews, d.donor.ratingCount, {
                        rating: f.number(Number(d.donor.ratingAverage.toFixed(1))),
                      }).replace(/^★\s*/, "")}
                    </>
                  ) : (
                    t.donation.noReviews
                  )}
                </p>
              </div>
            </div>
            <Link
              href={`/users/${d.donor.id}`}
              className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold text-secondary hover:text-primary"
            >
              {t.donation.viewProfile}
              <Forward />
            </Link>
          </div>

          {/* pickup location */}
          <section aria-labelledby="location-title" className={`${card} p-5 max-lg:order-7`}>
            <h2 id="location-title" className="flex items-center gap-2 font-semibold text-ink">
              <MapPin className="h-5 w-5 text-secondary" aria-hidden />
              {t.donation.locationTitle}
            </h2>
            <div className="mt-4 h-44 overflow-hidden rounded-2xl bg-surface">
              <PinMapLazy lat={d.lat} lng={d.lng} label={t.donation.locationTitle} />
            </div>
            <p className="mt-3 text-sm">
              <span className="sr-only">{t.donation.address}: </span>
              <bdi>{d.address}</bdi>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}`}
                target="_blank"
                rel="noreferrer"
                className={button("primary", "sm", "bg-mint! text-mint-ink! shadow-none! hover:bg-mint/70!")}
              >
                <Navigation className="h-4 w-4" aria-hidden />
                {t.donation.getDirections}
              </a>
              <a
                href={`https://www.google.com/maps?q=${d.lat},${d.lng}`}
                target="_blank"
                rel="noreferrer"
                className={button("ghost", "sm", "bg-surface")}
              >
                <ExternalLink className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                Google Maps
              </a>
            </div>
          </section>
        </aside>
      </article>
    </>
  );
}

/** One fact in the grid (icon, label, value), e.g. "Pickup window". */
function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="bg-white p-5">
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
        <Icon className="h-4 w-4" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1.5 font-semibold text-ink">{value}</dd>
    </div>
  );
}

/** The visitor (null when logged out). */
type Viewer = Awaited<ReturnType<typeof getCurrentUser>>;

/** What this visitor can do with the donation. */
async function Actions({ donation, user }: { donation: DonationDetails; user: Viewer }) {
  const { t, f } = await getI18n();
  const isOwner = user?.id === donation.donorId;

  if (isOwner) {
    const active = await getActiveReservation(donation.id);
    const canEdit = donation.status === "available";
    const canDelete = donation.status !== "reserved" && !active;
    return (
      // design: the dark "owner controls" card
      <div className="space-y-4 rounded-[20px] bg-primary p-5 text-white shadow-lift">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-[0.08em] text-mint uppercase">{t.donation.ownerControls}</p>
          <span className="rounded-full bg-white/95">
            <StatusBadge status={donation.status} />
          </span>
        </div>
        {active && (
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-white/70 uppercase">{t.donation.reservedBy}</p>
              <span className="rounded-full bg-white/95">
                <StatusBadge status={active.status} />
              </span>
            </div>
            <p dir="auto" className="mt-2 font-heading text-lg font-semibold ltr:text-left rtl:text-right">
              {active.receiver.name}
            </p>
            <p className="mt-1 text-sm">
              {canSeePhone(active.status) && active.receiver.phone ? (
                <a
                  href={`tel:${active.receiver.phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-mint hover:underline"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  <span dir="ltr">{active.receiver.phone}</span>
                </a>
              ) : (
                <span className="text-white/70">{t.donation.phoneAfterConfirm}</span>
              )}
            </p>
            <Link href="/reservations" className={button("light", "sm", "mt-3 w-full")}>
              {noArrow(t.donation.manageReservations)}
              <Forward />
            </Link>
          </div>
        )}
        {canEdit && !active && (
          <Link
            href={`/donations/${donation.id}/edit`}
            className={button("primary", "md", "w-full bg-white! text-primary! hover:bg-mint!")}
          >
            <Pencil className="h-4 w-4" aria-hidden />
            {t.donation.edit}
          </Link>
        )}
        {canDelete ? (
          <DeleteDonationButton donationId={donation.id} />
        ) : (
          <p className="text-sm text-white/70">{t.donation.reservedCantChange}</p>
        )}
      </div>
    );
  }

  if (user?.role === "receiver") {
    const mine = await getMyLatestReservation(donation.id, user.id);
    const myActive = mine && (mine.status === "pending" || mine.status === "confirmed");

    if (mine && (myActive || mine.status === "completed")) {
      const text = {
        pending: t.donation.pendingText,
        confirmed: t.donation.confirmedText,
        completed: t.donation.completedText,
      }[mine.status as "pending" | "confirmed" | "completed"];
      return (
        <div className="rounded-[20px] border border-mint bg-mint/40 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-ink">{t.donation.yourReservation}</p>
            <StatusBadge status={mine.status} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          <Link href="/reservations" className={button("primary", "md", "mt-4 w-full")}>
            {noArrow(t.donation.goToReservations)}
            <Forward />
          </Link>
        </div>
      );
    }

    if (donation.status === "available") {
      return (
        <ReserveCard title={t.donation.reserveTitle} free={t.donation.free}>
          {user.emailVerifiedAt ? (
            <ReserveButton donationId={donation.id} />
          ) : (
            // a confirmed email is needed to reserve (the API checks it too)
            <div className="space-y-3">
              <p className="text-sm text-muted">{t.verify.bannerText}</p>
              <Link href="/verify-email" className={button("primary", "lg", "w-full")}>
                {t.verify.bannerCta}
              </Link>
            </div>
          )}
        </ReserveCard>
      );
    }
  }

  if (donation.status !== "available") {
    return (
      <p className={`${card} p-5 text-sm text-muted`}>
        {fmt(t.donation.notReservable, { status: f.status(donation.status) })}
      </p>
    );
  }

  if (!user) {
    return (
      <ReserveCard title={t.donation.reserveTitle} free={t.donation.free}>
        <Link href="/login" className={button("primary", "lg", "w-full")}>
          {t.donation.loginToReserve}
          <Forward />
        </Link>
      </ReserveCard>
    );
  }

  return null;
}

/** The white box around the actions, with a title and "Free" on the other side. */
function ReserveCard({ title, free, children }: { title: string; free: string; children: React.ReactNode }) {
  return (
    <div className={`${card} p-5`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="font-semibold text-ink">{title}</p>
        <span className="rounded-full border border-mint bg-mint/40 px-2.5 py-0.5 text-xs font-semibold text-mint-ink">
          {free}
        </span>
      </div>
      {children}
    </div>
  );
}

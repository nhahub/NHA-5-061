// /reservations (design: food_rescue_reservations): tabs "Active" (pending, confirmed) and
// "Past" (completed, cancelled). Receivers see their own reservations; donors see
// reservations on their donations. Each card shows where the pickup stands.
import {
  BellRing,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  History,
  Lock,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  Timer,
  User,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DonationPhoto } from "@/components/DonationPhoto";
import { StatusBadge } from "@/components/StatusBadge";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { card } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/Tabs";
import { fmt } from "@/i18n/core";
import { expiresSoon } from "@/i18n/format";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { ACTIVE_STATUSES, PAST_STATUSES, type MyReservation, listMyReservations } from "@/lib/reservations";
import { RateDonor } from "./RateDonor";
import { ReservationActions } from "./ReservationActions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("reservations") };
}

/** The page: shows a skeleton until the reservations are read. */
export default async function ReservationsPage({ searchParams }: PageProps<"/[lang]/reservations">) {
  return (
    <main className="flex-1 pb-16">
      <Suspense fallback={<ReservationsSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** My numbers, the Active / Past tabs and the reservation cards. */
async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/reservations">["searchParams"] }) {
  const { tab } = await searchParams;
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  if (user.role !== "donor" && user.role !== "receiver") {
    return (
      <Container className="pt-8 sm:pt-10">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.reservations.title}</h1>
        <EmptyState className="mt-8" icon={ShieldCheck} title={t.reservations.notForAdmins} />
      </Container>
    );
  }

  const showPast = tab === "past";
  const all = await listMyReservations(user);
  const active = all.filter((r) => (ACTIVE_STATUSES as readonly string[]).includes(r.status));
  const past = all.filter((r) => (PAST_STATUSES as readonly string[]).includes(r.status));
  const list = showPast ? past : active;

  const { f } = await getI18n();
  const count = (status: string) => all.filter((r) => r.status === status).length;
  const numbers = [
    { label: t.reservations.stats.active, value: active.length, icon: CalendarCheck, tone: "bg-mint text-mint-ink" },
    {
      label: t.reservations.stats.waiting,
      value: count("pending"),
      icon: BellRing,
      tone: "bg-accent-soft text-accent-ink",
    },
    { label: t.reservations.stats.ready, value: count("confirmed"), icon: Clock, tone: "bg-mint text-mint-ink" },
    {
      label: t.reservations.stats.completed,
      value: count("completed"),
      icon: PackageCheck,
      tone: "bg-surface-high text-primary",
    },
  ];

  return (
    <>
      <Container className="pt-8 sm:pt-10">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.reservations.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">
          {user.role === "donor" ? t.reservations.donorIntro : t.reservations.receiverIntro}
        </p>

        <section aria-label={t.reservations.statsLabel} className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {numbers.map(({ label, value, icon: Icon, tone }) => (
            <dl key={label} className={`flex items-center gap-4 p-4 ${card}`}>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`} aria-hidden>
                <Icon className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-col-reverse">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="font-heading text-2xl font-semibold text-ink">{f.number(value)}</dd>
              </div>
            </dl>
          ))}
        </section>

        <Tabs
          className="mt-8"
          label={t.reservations.tabsLabel}
          tabs={[
            { href: "/reservations", label: t.reservations.active, active: !showPast, count: active.length },
            { href: "/reservations?tab=past", label: t.reservations.past, active: showPast, count: past.length },
          ]}
        />
      </Container>

      <Container className="pt-6">
        {list.length === 0 ? (
          <EmptyState
            icon={showPast ? History : CalendarCheck}
            title={showPast ? t.reservations.emptyPast : t.reservations.emptyActive}
            text={
              !showPast &&
              (user.role === "receiver" ? (
                <EmptyReceiverHint text={t.reservations.emptyActiveReceiver} link={t.reservations.browseLink} />
              ) : (
                t.reservations.emptyActiveDonor
              ))
            }
          />
        ) : (
          <ul className="space-y-4">
            {list.map((r) => (
              <li key={r.id}>
                <ReservationCard reservation={r} />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}

/** "Find food on the {link} page." with {link} turned into a real link. */
function EmptyReceiverHint({ text, link }: { text: string; link: string }) {
  const [before, after = ""] = text.split("{link}");
  return (
    <>
      {before}
      <Link href="/donations" className="font-medium text-forest underline">
        {link}
      </Link>
      {after}
    </>
  );
}

/** One reservation: the food, its status, the other person, and the buttons that fit. */
async function ReservationCard({ reservation: r }: { reservation: MyReservation }) {
  const { t, f } = await getI18n();
  const d = r.donation;
  const other = r.otherPerson;
  const now = new Date();
  const open = r.status === "pending" || r.status === "confirmed";

  // progress: reserved -> confirmed -> picked up (a cancelled one shows a red line)
  const steps = [t.dashboard.progress.reserved, t.dashboard.progress.confirmed, t.dashboard.progress.pickedUp];
  const reached = r.status === "completed" ? 3 : r.status === "confirmed" ? 2 : 1;

  return (
    <article
      className={`grid gap-5 p-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-5 lg:grid-cols-[16rem_minmax(0,1fr)] ${card}`}
    >
      <Link
        href={`/donations/${d.id}`}
        className="relative block aspect-16/10 overflow-hidden rounded-2xl bg-surface sm:aspect-auto sm:min-h-52"
      >
        <DonationPhoto
          imageFile={d.imageFile}
          foodType={d.foodType}
          alt=""
          className="h-full w-full sm:absolute sm:inset-0"
          iconClass="text-4xl"
        />
        <span className="absolute inset-s-3 top-3 rounded-full bg-white/95">
          <StatusBadge status={r.status} />
        </span>
        {open && (
          <span
            className={`absolute inset-s-3 bottom-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
              expiresSoon(d.expiryTime, now) ? "bg-[#ffdad6] text-danger" : "bg-accent-soft text-accent-ink"
            }`}
          >
            <Timer className="h-3.5 w-3.5" aria-hidden />
            {f.expiresIn(d.expiryTime, now)}
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-mint/60 px-3 py-0.5 text-xs font-semibold text-mint-ink">
            {f.food(d.foodType)}
          </span>
          <span className="text-xs text-muted">{fmt(t.reservations.refLabel, { id: r.id })}</span>
        </div>
        <div>
          <Link
            href={`/donations/${d.id}`}
            className="font-heading text-xl font-semibold text-ink hover:text-secondary"
          >
            {f.quantityOf(d.quantity, d.unit, d.foodType)}
          </Link>
          {/* dir="auto": the text keeps its own direction (so "…" lands at its end); the page direction sets the alignment */}
          <p dir="auto" className="mt-0.5 line-clamp-1 text-sm text-muted ltr:text-left rtl:text-right">
            {d.description}
          </p>
        </div>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
            <div>
              <dt className="text-xs text-muted">{t.reservations.pickup}</dt>
              <dd className="font-medium text-ink">{f.pickupWindow(d.pickupStart, d.pickupEnd)}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t.donation.address}</dt>
              <dd>
                <bdi>{d.address}</bdi>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
            <div className="min-w-0">
              <dt className="text-xs text-muted">
                {other.role === "donor" ? t.reservations.donor : t.reservations.receiver}
              </dt>
              <dd className="font-medium text-ink">
                <Link href={`/users/${other.id}`} className="hover:underline">
                  <bdi>{other.name}</bdi>
                </Link>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            {other.phoneVisible && other.phone ? (
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
            ) : (
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
            )}
            <dt className="sr-only">{t.register.phone}</dt>
            <dd className="self-center">
              {other.phoneVisible ? (
                other.phone ? (
                  <a href={`tel:${other.phone}`} className="font-semibold text-secondary hover:underline">
                    <span dir="ltr">{other.phone}</span>
                  </a>
                ) : (
                  <span className="text-muted">{t.reservations.noPhone}</span>
                )
              ) : r.status === "cancelled" ? (
                <span className="text-muted">{t.reservations.phoneNotShared}</span>
              ) : (
                <span className="rounded-full bg-accent-soft/60 px-2.5 py-0.5 text-xs font-medium text-accent-ink">
                  {t.reservations.phoneAfterConfirm}
                </span>
              )}
            </dd>
          </div>
        </dl>

        {/* where the pickup stands */}
        <div className="rounded-2xl bg-surface px-4 py-3">
          <p className="text-xs font-semibold text-ink">{t.reservations.progressTitle}</p>
          {r.status === "cancelled" ? (
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-danger">
              <span className="h-1.5 flex-1 rounded-full bg-danger/40" aria-hidden />
              {f.status("cancelled")}
            </p>
          ) : (
            <>
              <p className="sr-only">{steps[reached - 1]}</p>
              <ol aria-hidden className="mt-2 grid grid-cols-3 gap-2">
                {steps.map((label, i) => (
                  <li key={label}>
                    <span
                      className={`block h-1.5 rounded-full ${i < reached ? "bg-secondary" : i === reached ? "bg-accent" : "bg-surface-high"}`}
                    />
                    <span
                      className={`mt-1.5 flex items-center gap-1 text-xs ${i < reached ? "font-medium text-secondary" : "text-muted"}`}
                    >
                      {i < reached && <Check className="h-3 w-3" strokeWidth={3} />}
                      {label}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              {fmt(t.reservations.reservedAt, { date: f.dateTime(r.reservedAt) })}
              {r.completedAt && ` · ${fmt(t.reservations.pickedUpAt, { date: f.dateTime(r.completedAt) })}`}
            </span>
          </p>
          <ReservationActions reservationId={r.id} status={r.status} myRole={r.myRole} />
          {r.status === "completed" && r.myRole === "receiver" && (
            <RateDonor
              reservationId={r.id}
              donorName={other.name}
              myRating={r.myRating}
              what={f.quantityOf(d.quantity, d.unit, d.foodType)}
              pickedUp={r.completedAt ? f.dateTime(r.completedAt) : ""}
            />
          )}
        </div>
      </div>
    </article>
  );
}

/** Grey boxes with the page's shape, shown while it loads. */
function ReservationsSkeleton() {
  return (
    <div aria-hidden>
      <Container className="space-y-4 pt-10">
        <div className="h-24 w-1/2 animate-pulse rounded-2xl bg-surface" />
        <div className="h-20 animate-pulse rounded-[20px] bg-surface" />
        {[0, 1].map((i) => (
          <div key={i} className="h-64 animate-pulse rounded-[20px] bg-surface" />
        ))}
      </Container>
    </div>
  );
}

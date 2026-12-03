// /success?type=reservation&id=..  (after a receiver reserves)
// /success?type=donation&id=..     (after a donor publishes a donation)
// A "done" screen (design: food_rescue_success_states): a check mark, the food and its pickup
// details, what happens now, the next steps and two buttons.
// Only the person it belongs to can open it.
import type { Metadata } from "next";
import { CircleCheck, Clock, LayoutDashboard, MapPin, Phone, Radio, Timer } from "lucide-react";
import Link from "next/link";
import { DonationPhoto } from "@/components/DonationPhoto";
import { button } from "@/components/ui/button";
import { card } from "@/components/ui/styles";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fmt } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("success") };
}

/** ?type=reservation|donation&id=... as Next passes it. */
type SearchParams = PageProps<"/[lang]/success">["searchParams"];

/** The page frame; the content waits for the login check and the database. */
export default function SuccessPage({ searchParams }: PageProps<"/[lang]/success">) {
  return (
    <main className="relative isolate flex-1 overflow-hidden px-5 py-10 sm:px-8 sm:py-14">
      {/* soft mint glow behind the check mark */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(40rem_20rem_at_50%_0%,rgba(198,240,218,0.7),transparent)]"
      />
      <div className="mx-auto w-full max-w-6xl">
        <Suspense fallback={<div className="mx-auto h-96 max-w-xl animate-pulse rounded-[28px] bg-surface" />}>
          <Success searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

/** Finds what was just done (and checks it belongs to this user), then shows the right screen. */
async function Success({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  await connection();
  const [{ t, f }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  const type = query.type;
  const id = Number(Array.isArray(query.id) ? query.id[0] : query.id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const now = new Date();

  if (type === "reservation") {
    const r = await db.reservation.findUnique({
      where: { id },
      include: { donation: { include: { donor: { select: { name: true } } } } },
    });
    if (!r || r.receiverId !== user.id) notFound();
    const d = r.donation;
    return (
      <Layout
        eyebrow={t.success.eyebrowReservation}
        title={t.success.reservationTitle}
        text={fmt(t.success.reservationText, {
          what: f.quantityOf(d.quantity, d.unit, d.foodType),
          name: d.donor.name,
        })}
        donation={d}
        now={now}
        contact={{ label: d.donor.name, value: t.success.phoneLater }}
        status={{
          icon: Timer,
          title: t.success.waitingDonor,
          text: fmt(t.success.waitingText, { name: d.donor.name }),
        }}
        steps={t.success.reservationSteps.map((s) => fmt(s, { window: f.pickupWindow(d.pickupStart, d.pickupEnd) }))}
      >
        <Link href="/reservations" className={button("primary", "lg")}>
          <CircleCheck className="h-5 w-5" aria-hidden />
          {t.success.viewReservation}
        </Link>
        <Link href="/dashboard" className={button("ghost", "lg", "bg-surface")}>
          <LayoutDashboard className="h-5 w-5" aria-hidden />
          {t.success.backToDashboard}
        </Link>
      </Layout>
    );
  }

  if (type === "donation") {
    const d = await db.donation.findUnique({ where: { id } });
    if (!d || d.donorId !== user.id) notFound();
    return (
      <Layout
        eyebrow={t.success.eyebrowDonation}
        title={t.success.donationTitle}
        text={fmt(t.success.donationText, { what: f.quantityOf(d.quantity, d.unit, d.foodType) })}
        donation={d}
        now={now}
        contact={{
          label: user.phone ? t.success.yourPhone : t.success.contact,
          value: user.phone ?? t.success.noPhone,
          ltr: !!user.phone,
        }}
        status={{ icon: Radio, title: t.success.liveNow, text: t.success.liveText }}
        steps={t.success.donationSteps}
      >
        <Link href={`/donations/${d.id}`} className={button("primary", "lg")}>
          <CircleCheck className="h-5 w-5" aria-hidden />
          {t.success.viewDonation}
        </Link>
        <Link href="/dashboard" className={button("ghost", "lg", "bg-surface")}>
          <LayoutDashboard className="h-5 w-5" aria-hidden />
          {t.success.backToDashboard}
        </Link>
      </Layout>
    );
  }

  notFound();
}

/** The donation fields the success card shows. */
type Food = {
  imageFile: string | null;
  foodType: string;
  quantity: number;
  unit: string;
  pickupStart: Date;
  pickupEnd: Date;
  expiryTime: Date;
  address: string;
};

/** The success screen: check mark, title, the food card, next steps and buttons. */
async function Layout({
  eyebrow,
  title,
  text,
  donation: d,
  now,
  contact,
  status,
  steps,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  donation: Food;
  now: Date;
  contact: { label: string; value: string; ltr?: boolean };
  status: { icon: React.ComponentType<{ className?: string }>; title: string; text: string };
  steps: string[];
  children: React.ReactNode;
}) {
  const { t, f } = await getI18n();
  const facts = [
    { icon: Clock, label: t.donation.pickupWindow, value: f.pickupWindow(d.pickupStart, d.pickupEnd) },
    { icon: MapPin, label: t.donation.address, value: <bdi>{d.address}</bdi> },
    { icon: Phone, label: contact.label, value: contact.ltr ? <span dir="ltr">{contact.value}</span> : contact.value },
  ];

  return (
    <>
      {/* the check mark and the headline */}
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="flex h-28 w-28 items-center justify-center rounded-full bg-mint/50" aria-hidden>
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-mint shadow-lift">
            <CircleCheck className="h-10 w-10 text-primary" strokeWidth={2.2} />
          </span>
        </span>
        <p className="mt-6 rounded-full bg-mint/60 px-4 py-1 text-xs font-semibold tracking-widest text-mint-ink uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-primary sm:text-5xl">{title}</h1>
        <p className="mt-3 text-lg text-muted">{text}</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* the food and the pickup details */}
        <section className={`${card} p-4 sm:p-5`}>
          <div className="relative aspect-video overflow-hidden rounded-[22px] bg-surface">
            <DonationPhoto
              imageFile={d.imageFile}
              foodType={d.foodType}
              alt=""
              className="h-full w-full"
              iconClass="text-6xl"
              size="large"
              priority
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-linear-to-t from-primary/85 via-primary/20 to-transparent"
            />
            <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.08em] text-white/70 uppercase">
                  {f.food(d.foodType)}
                </p>
                <p className="font-heading text-2xl font-semibold">{f.quantity(d.quantity, d.unit)}</p>
              </div>
              <span className="glass-dark inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold">
                <Timer className="h-3.5 w-3.5" aria-hidden />
                {f.expiresIn(d.expiryTime, now)}
              </span>
            </div>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="min-w-0 rounded-2xl bg-surface p-4">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-secondary uppercase">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* what happens now */}
        <section className="relative overflow-hidden rounded-[28px] bg-primary p-7 text-white shadow-lift">
          <div aria-hidden className="absolute -inset-e-20 -top-20 h-56 w-56 rounded-full bg-forest" />
          <div className="relative">
            <p className="text-xs font-semibold tracking-widest text-mint uppercase">{t.success.nowTitle}</p>
            <span
              className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-mint"
              aria-hidden
            >
              <status.icon className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-2xl font-semibold">{status.title}</h2>
            <p className="mt-2 leading-relaxed text-white/75">{status.text}</p>
          </div>
        </section>
      </div>

      {/* next steps */}
      <section aria-labelledby="steps-title" className="mt-12">
        <h2 id="steps-title" className="text-2xl font-semibold tracking-tight text-ink">
          {t.success.stepsTitle}
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step} className="rounded-[22px] bg-surface p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary font-heading text-lg font-bold text-white">
                {f.number(i + 1)}
              </span>
              <p className="mt-4 leading-relaxed text-ink">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
    </>
  );
}

// /users/[id]: public profile (design: food_rescue_public_profile). A photo banner, then a card
// with name, role, member since and rating; donors' available donations next to the reviews.
// Never email, phone, address or location. Suspended users: 404.
// The banner photo is decorative (public/images, see CREDITS.md), not a photo of this user.
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarDays, MessageSquareQuote, ShoppingBasket } from "lucide-react";
import { DonationCard } from "@/components/DonationCard";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { card } from "@/components/ui/styles";
import { Stars } from "@/components/Stars";
import { fmt, plural } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { listReviewsFor } from "@/lib/reviews";
import { getPublicProfile, listAvailableDonationsOf } from "@/lib/users";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("userProfile") };
}

/** The page frame; the profile waits for the database. */
export default function UserPage({ params }: PageProps<"/[lang]/users/[id]">) {
  return (
    <main className="flex-1 pb-16">
      <Suspense fallback={<div className="h-96 animate-pulse bg-surface" />}>
        <Profile params={params} />
      </Suspense>
    </main>
  );
}

/** Loads the public profile (404 if missing or suspended), their donations and reviews. */
async function Profile({ params }: { params: PageProps<"/[lang]/users/[id]">["params"] }) {
  const { id } = await params;
  await connection();
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const [{ t, f, locale }, user] = await Promise.all([getI18n(), getPublicProfile(userId)]);
  if (!user) notFound();

  const [reviews, donations] = await Promise.all([
    listReviewsFor(user.id),
    user.role === "donor" ? listAvailableDonationsOf(user.id) : Promise.resolve([]),
  ]);
  const now = new Date();
  const rating = f.number(Number(user.ratingAverage.toFixed(1)));
  // DonationCard expects the donor's public info on each donation.
  const donor = { id: user.id, name: user.name, ratingAverage: user.ratingAverage, ratingCount: user.ratingCount };

  return (
    <>
      {/* banner */}
      <div className="relative isolate h-48 overflow-hidden sm:h-64">
        <Image
          src={user.role === "donor" ? "/images/hero-bakery.webp" : "/images/receivers-kitchen.webp"}
          alt=""
          fill
          preload
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-primary/30 to-primary/70" />
      </div>

      <Container className="relative -mt-20 sm:-mt-24">
        {/* who they are */}
        <header className={`flex flex-wrap items-start gap-5 p-6 sm:p-8 ${card} shadow-lift`}>
          <span
            aria-hidden
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-3xl font-bold text-mint shadow-card sm:h-24 sm:w-24"
          >
            {user.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-48 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1
                dir="auto"
                className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl ltr:text-left rtl:text-right"
              >
                {user.name}
              </h1>
              <span className="rounded-full border border-mint bg-mint/40 px-3 py-0.5 text-xs font-semibold text-mint-ink first-letter:uppercase">
                {t.roles[user.role]}
              </span>
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted">
              <CalendarDays className="h-4 w-4" aria-hidden />
              {fmt(t.publicProfile.memberSince, { date: f.date(user.createdAt) })}
            </p>
          </div>
          {user.role === "donor" && (
            <div className="rounded-2xl bg-surface px-5 py-4 text-center max-sm:w-full">
              {user.ratingCount > 0 ? (
                <>
                  <p className="flex items-center justify-center gap-2">
                    <span className="font-heading text-3xl font-semibold text-ink">{rating}</span>
                    <Stars value={user.ratingAverage} size="text-lg" />
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {plural(locale, t.dashboard.ratingBasedOn, user.ratingCount)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">{t.donation.noReviews}</p>
              )}
            </div>
          )}
        </header>

        <div
          className={`mt-10 grid gap-8 ${user.role === "donor" ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]" : ""}`}
        >
          {user.role === "donor" && (
            <section aria-labelledby="available-title">
              <h2
                id="available-title"
                className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-mint-ink/60" aria-hidden />
                {t.publicProfile.availableTitle}
              </h2>
              {donations.length === 0 ? (
                <EmptyState className="mt-4" icon={ShoppingBasket} title={t.publicProfile.noAvailable} />
              ) : (
                <div className="mt-5 flex flex-col gap-4">
                  {donations.map((d) => (
                    <DonationCard key={d.id} donation={{ ...d, donor, distanceKm: null }} now={now} layout="row" />
                  ))}
                </div>
              )}
            </section>
          )}

          <section aria-labelledby="reviews-title">
            <h2 id="reviews-title" className="text-2xl font-semibold tracking-tight text-ink">
              {t.publicProfile.reviewsTitle}
            </h2>
            {reviews.length === 0 ? (
              <EmptyState className="mt-4" icon={MessageSquareQuote} title={t.publicProfile.noReviews} />
            ) : (
              <ul className={`mt-5 grid gap-4 ${user.role === "donor" ? "" : "md:grid-cols-2"}`}>
                {reviews.map((r) => (
                  <li key={r.id} className={`${card} p-5`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint font-semibold text-mint-ink"
                          aria-hidden
                        >
                          {r.reviewer.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <bdi className="truncate font-semibold text-ink">{r.reviewer.name}</bdi>
                      </div>
                      <span className="shrink-0 text-xs text-muted">{f.timeAgo(r.createdAt, now)}</span>
                    </div>
                    <p className="mt-3">
                      <Stars value={r.rating} label={fmt(t.reviews.outOf5, { rating: r.rating })} />
                    </p>
                    {r.comment && (
                      <p dir="auto" className="mt-2 whitespace-pre-line text-ink/85 ltr:text-left rtl:text-right">
                        “{r.comment}”
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Container>
    </>
  );
}

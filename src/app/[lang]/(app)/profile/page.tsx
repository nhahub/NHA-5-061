// /profile: the logged-in user edits their details and changes their password.
// Email and role are shown but can't be changed.
import type { Metadata } from "next";
import { ArrowRight, CalendarDays, Star } from "lucide-react";
import Link from "next/link";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { card, eyebrow, noArrow } from "@/components/ui/styles";
import { plural } from "@/i18n/core";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { fmt } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "./PasswordForm";
import { ProfileForm } from "./ProfileForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("profile") };
}

/** The page frame; the forms wait for the login check. */
export default async function ProfilePage() {
  const { t } = await getI18n();
  return (
    <main className="flex-1 pb-16">
      <Container className="pt-8 sm:pt-10">
        <p className={eyebrow}>{t.profile.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.profile.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t.profile.subtitle}</p>
      </Container>
      <Container className="pt-8">
        <Suspense fallback={<div className="h-112 animate-pulse rounded-2xl bg-surface" />}>
          <Forms />
        </Suspense>
      </Container>
    </main>
  );
}

/** My account card, the details + location form, and the password form. */
async function Forms() {
  const [{ t, f, locale }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <ProfileForm
          user={{ name: user.name, phone: user.phone, address: user.address, lat: user.lat, lng: user.lng }}
          email={user.email}
        />
        <PasswordForm />
      </div>

      {/* who you are, as others see it */}
      <aside className="flex flex-col gap-4 max-lg:order-first lg:sticky lg:top-28">
        <div className={`${card} p-6`}>
          <p className={eyebrow}>{t.profile.accountTitle}</p>
          <div className="mt-4 flex items-center gap-3">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-xl font-bold text-mint"
              aria-hidden
            >
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-lg font-semibold text-ink">
                <bdi>{user.name}</bdi>
              </p>
              <p className="text-sm text-secondary first-letter:uppercase">{t.roles[user.role]}</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm text-muted">
            <li className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
              {fmt(t.profile.memberSince, { date: f.date(user.createdAt) })}
            </li>
            {user.role === "donor" && (
              <li className="flex items-center gap-2">
                <Star className="h-4 w-4 shrink-0 fill-accent text-accent" aria-hidden />
                {user.ratingCount > 0
                  ? plural(locale, t.dashboard.ratingBasedOn, user.ratingCount) +
                    ` · ${f.number(Number(user.ratingAverage.toFixed(1)))} / ${f.number(5)}`
                  : t.dashboard.noRatingYet}
              </li>
            )}
          </ul>
          <Link href={`/users/${user.id}`} className={button("secondary", "md", "mt-5 w-full")}>
            {noArrow(t.profile.viewPublic)}
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </Link>
        </div>
      </aside>
    </div>
  );
}

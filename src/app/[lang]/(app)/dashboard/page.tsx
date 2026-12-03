// /dashboard: one page, three views (donor / receiver / admin), picked from the logged-in
// user's role. Not logged in -> /login. Everything is read live, behind <Suspense>.
import { CalendarDays, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { fmt } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { APP_TIME_ZONE } from "@/i18n/format";
import { cairoDay } from "@/lib/impact";
import { DonorView } from "./DonorView";
import { ReceiverView } from "./ReceiverView";
import { AdminView } from "./AdminView";
import type { SearchParams } from "./shared";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("dashboard") };
}

/** The page: shows a skeleton until the user and their numbers are read. */
export default function DashboardPage({ searchParams }: PageProps<"/[lang]/dashboard">) {
  return (
    <main className="flex-1 pb-16">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** Greeting by the time of day, then the view for the user's role. */
async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const [{ t, f }, user, query] = await Promise.all([getI18n(), getCurrentUser(), searchParams]);
  if (!user) redirect("/login");

  const intro =
    user.role === "donor"
      ? t.dashboard.donorIntro
      : user.role === "receiver"
        ? t.dashboard.receiverIntro
        : t.adminDash.intro;
  const now = new Date();
  // Greeting by the hour in Cairo (the app's time zone).
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: APP_TIME_ZONE }).format(now),
  );
  const greeting =
    hour >= 5 && hour < 12
      ? t.dashboard.greeting.morning
      : hour >= 12 && hour < 17
        ? t.dashboard.greeting.afternoon
        : t.dashboard.greeting.evening;

  return (
    <>
      <Container className="pt-8 sm:pt-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.08em] text-muted uppercase">
              <CalendarDays className="h-4 w-4" aria-hidden />
              {f.day(cairoDay(now), "long")} · {t.dashboard.title}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {fmt(greeting, { name: user.name })}
            </h1>
            <p className="mt-2 max-w-2xl text-muted">{intro}</p>
          </div>
          {/* phones: the top bar has no room for this button, so it is here */}
          {user.role === "donor" && (
            <Link href="/donations/new" className={button("primary", "md", "sm:hidden")}>
              <Plus className="h-4 w-4" aria-hidden />
              {t.dashboard.addDonation.replace(/^\+\s*/, "")}
            </Link>
          )}
        </header>
      </Container>
      <Container className="pt-8">
        {user.role === "donor" && <DonorView user={user} tab={typeof query.tab === "string" ? query.tab : undefined} />}
        {user.role === "receiver" && <ReceiverView user={user} query={query} />}
        {user.role === "admin" && <AdminView />}
      </Container>
    </>
  );
}

/** Grey boxes with the page's shape, shown while it loads. */
function DashboardSkeleton() {
  return (
    <div aria-hidden>
      <Container className="pt-10">
        <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-surface" />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[20px] bg-surface" />
          ))}
        </div>
        <div className="mt-10 h-64 animate-pulse rounded-2xl bg-surface" />
      </Container>
    </div>
  );
}

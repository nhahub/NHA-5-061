// The frame of every logged-in page: a sidebar on large screens (on the start side: left in
// English, right in Arabic) and a top bar. The page itself streams independently; the parts
// that need the login cookie wait behind <Suspense> with same-size placeholders.
import Link from "next/link";
import { Suspense } from "react";
import { SkipLink } from "@/components/Navbar";
import { VerifyBanner } from "@/components/VerifyBanner";
import { AppSidebar, AppTopBar } from "@/components/shell/AppNav";
import { Logo } from "@/components/ui/Logo";
import { getI18n } from "@/i18n/server";
import { getShellInfo } from "@/lib/shell";

/** Wraps every logged-in page: sidebar + top bar + the page. */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();

  return (
    <div className="flex min-h-dvh flex-col lg:ps-72">
      {/* z-1100: above Leaflet maps (their panes and controls go up to 1000). */}
      <aside className="fixed inset-y-0 inset-s-0 z-1100 hidden w-72 flex-col bg-primary text-white lg:flex">
        <Suspense
          fallback={
            <div className="flex h-20 items-center px-6">
              <Logo name={t.common.brand} sub={t.common.brandAlt} tone="light" />
            </div>
          }
        >
          <SidebarPart />
        </Suspense>
      </aside>

      <header className="sticky top-0 z-1100 bg-cream/85 shadow-[0_1px_8px_rgb(1_45_29/0.04)] backdrop-blur-xl">
        <SkipLink label={t.nav.skipToContent} />
        <Suspense
          fallback={
            <div className="flex h-18 items-center px-5 sm:px-8 lg:h-20">
              <Link href="/" aria-label={t.common.brand} className="lg:hidden">
                <Logo name={t.common.brand} sub={t.common.brandAlt} />
              </Link>
            </div>
          }
        >
          <TopBarPart />
        </Suspense>
      </header>

      <Suspense fallback={null}>
        <VerifyBanner />
      </Suspense>
      <div id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
        {children}
      </div>
    </div>
  );
}

/** The sidebar with the logged-in user's data (read on the server). */
async function SidebarPart() {
  const info = await getShellInfo();
  return (
    <AppSidebar user={info?.user ?? null} unread={info?.unread ?? 0} openReservations={info?.openReservations ?? 0} />
  );
}

/** The top bar with the logged-in user's data (read on the server). */
async function TopBarPart() {
  const info = await getShellInfo();
  return (
    <AppTopBar user={info?.user ?? null} unread={info?.unread ?? 0} openReservations={info?.openReservations ?? 0} />
  );
}

// Top bar of the public pages: sticky, frosted. The logo and the public links are static;
// the account part depends on the login cookie, so it streams in behind <Suspense>.
// On small screens everything moves into the menu panel (NavActions → Drawer).
// Logged-in pages (dashboard, reservations…) use the app shell with a sidebar instead.
import Link from "next/link";
import { Suspense } from "react";
import { NavLink, NavLinkView } from "@/components/nav/NavLink";
import { NavUser } from "@/components/NavUser";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { getI18n } from "@/i18n/server";

/** The top bar of the public pages. */
export async function Navbar() {
  const { t } = await getI18n();
  const links = [
    { href: "/donations", label: t.nav.browseFood },
    { href: "/impact", label: t.nav.impact },
    { href: "/#how-it-works", label: t.nav.howItWorks },
  ];

  return (
    // z-1100: above Leaflet maps (their panes and controls go up to 1000).
    <header className="sticky top-0 z-1100 bg-cream/85 shadow-[0_1px_8px_rgb(1_45_29/0.04)] backdrop-blur-xl">
      <SkipLink label={t.nav.skipToContent} />
      <Container className="flex h-18 items-center gap-4 lg:h-20 lg:gap-8">
        <Link href="/" aria-label={t.common.brand} className="shrink-0 rounded-xl">
          <Logo name={t.common.brand} sub={t.common.brandAlt} />
        </Link>
        <nav aria-label={t.nav.mainMenu} className="hidden items-center gap-1 lg:flex">
          {/* The current-page highlight reads the URL (runtime data), so it streams in behind
              <Suspense>; until then the same links show without the highlight. */}
          <Suspense
            fallback={links.map((l) => (
              <NavLinkView key={l.href} href={l.href}>
                {l.label}
              </NavLinkView>
            ))}
          >
            {links.map((l) => (
              <NavLink key={l.href} href={l.href}>
                {l.label}
              </NavLink>
            ))}
          </Suspense>
        </nav>
        <div className="ms-auto flex items-center">
          <Suspense fallback={<div className="h-10 w-10 lg:w-72" aria-hidden />}>
            <NavUser />
          </Suspense>
        </div>
      </Container>
    </header>
  );
}

/** First thing a keyboard user reaches: jumps over the menu to #main-content. */
export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:inset-s-4 focus:top-3 focus:z-10 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
    >
      {label}
    </a>
  );
}

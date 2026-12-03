"use client";

// The interactive parts of the app shell (logged-in pages):
// - AppSidebar: the desktop sidebar (logo, links with live counts, language, who is logged in).
// - AppTopBar: search, "Add new donation" (donors), bell, account menu; on phones the logo
//   and a menu button that opens the same links in a side panel.
import { LogOut, Plus, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLogout } from "@/components/LogoutButton";
import { NotificationBell } from "@/components/NotificationBell";
import { AccountMenu, LogoutIconButton, UserCard } from "@/components/nav/NavActions";
import { Drawer } from "@/components/nav/Drawer";
import { type NavUserInfo, useAppLinks } from "@/components/nav/menu";
import { NavList } from "@/components/nav/NavList";
import { button } from "@/components/ui/button";
import { Logo } from "@/components/ui/Logo";
import { useUnreadCount } from "@/components/useUnreadCount";
import { useI18n } from "@/i18n/client";

/** What every app shell part gets from the server. */
type Props = { user: NavUserInfo; unread: number; openReservations: number };

/** The sidebar links with live counts (unread notifications, open reservations). */
function useLinks({ user, unread, openReservations }: Props) {
  const liveUnread = useUnreadCount(unread);
  return useAppLinks(user, { unread: liveUnread, openReservations });
}

/** The dark green sidebar on large screens. */
export function AppSidebar(props: Props) {
  const { t } = useI18n();
  const links = useLinks(props);
  const { user } = props;

  return (
    <>
      <div className="flex h-20 shrink-0 items-center px-6">
        <Link href="/" aria-label={t.common.brand} className="rounded-xl">
          <Logo name={t.common.brand} sub={t.common.brandAlt} tone="light" />
        </Link>
      </div>
      <nav aria-label={t.nav.mainMenu} className="flex-1 overflow-y-auto px-4 py-2">
        <NavList items={links} tone="dark" />
      </nav>
      <div className="flex shrink-0 flex-col gap-2 border-t border-white/10 p-4">
        <div className="flex items-center justify-between rounded-2xl bg-white/10 py-1 ps-3 pe-1">
          <span className="text-xs text-white/70">{t.nav.language}</span>
          <LanguageToggle tone="light" />
        </div>
        {user && <UserCard user={user} action={<LogoutIconButton tone="dark" />} tone="dark" />}
      </div>
    </>
  );
}

/** The bar at the top of every logged-in page. */
export function AppTopBar(props: Props) {
  const { t } = useI18n();
  const { user, unread } = props;

  return (
    <div className="flex h-18 items-center gap-3 px-5 sm:px-8 lg:h-20">
      {/* phones and tablets: the logo (the sidebar is hidden) */}
      <Link href="/" aria-label={t.common.brand} className="shrink-0 rounded-xl lg:hidden">
        <Logo name={t.common.brand} sub={t.common.brandAlt} />
      </Link>

      <SearchBox className="hidden max-w-xl flex-1 md:block" />

      <div className="ms-auto flex shrink-0 items-center gap-2">
        {user?.role === "donor" && (
          // phones: no room here; "Add donation" is in the menu panel
          <div className="hidden sm:block">
            <Link href="/donations/new" className={button("primary", "md")}>
              <Plus className="h-4.5 w-4.5" aria-hidden />
              {t.dashboard.addDonation.replace(/^\+\s*/, "")}
            </Link>
          </div>
        )}
        {user && <NotificationBell initialCount={unread} />}
        {user && (
          <div className="hidden lg:block">
            <AccountMenu user={user} />
          </div>
        )}
        <div className="lg:hidden">
          <AppMobileMenu {...props} />
        </div>
      </div>
    </div>
  );
}

/** Searches the available food (goes to /donations?q=…). */
function SearchBox({
  className = "",
  onSubmit,
  dark = false,
}: {
  className?: string;
  onSubmit?: () => void;
  dark?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Form action="/donations" role="search" onSubmit={onSubmit} className={className}>
      <label className="relative block">
        <span className="sr-only">{t.nav.search}</span>
        <Search
          className={`pointer-events-none absolute inset-s-3.5 top-1/2 h-5 w-5 -translate-y-1/2 ${dark ? "text-white/60" : "text-muted"}`}
          aria-hidden
        />
        <input
          type="search"
          name="q"
          placeholder={t.nav.searchPlaceholder}
          className={`h-11 w-full rounded-2xl ps-11 pe-4 text-sm transition-shadow focus:ring-2 focus:ring-mint focus:outline-none ${
            dark ? "bg-white/10 text-white placeholder:text-white/50" : "bg-surface text-ink placeholder:text-subtle"
          }`}
        />
      </label>
    </Form>
  );
}

/** The side panel on phones: user card, search, all the links, language and log out. */
function AppMobileMenu(props: Props) {
  const { t } = useI18n();
  const links = useLinks(props);
  const { logout, pending } = useLogout();
  const { user } = props;

  return (
    <Drawer
      footer={() => (
        <div className="flex items-center justify-between gap-2">
          <LanguageToggle tone="light" />
          {user && (
            <button type="button" onClick={logout} disabled={pending} className={button("light", "sm")}>
              <LogOut className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
              {pending ? t.nav.loggingOut : t.nav.logOut}
            </button>
          )}
        </div>
      )}
    >
      {(close) => (
        <>
          {user && (
            <div className="mb-4">
              <UserCard user={user} tone="dark" />
            </div>
          )}
          <SearchBox className="mb-4" onSubmit={close} dark />
          <NavList items={links} onNavigate={close} tone="dark" />
        </>
      )}
    </Drawer>
  );
}

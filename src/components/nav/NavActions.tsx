"use client";

// The right side of the public navbar, and its mobile menu.
// - Large screens: (logged out) language, Log in, Join now;
//   (logged in) Dashboard, Add donation (donors), bell, account menu, language.
// - Small screens: bell + a menu button that opens the side panel with every link.
import { ChevronDown, LogIn, LogOut, Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLogout } from "@/components/LogoutButton";
import { NotificationBell } from "@/components/NotificationBell";
import { Drawer } from "@/components/nav/Drawer";
import { initial, type NavUserInfo, useAccountLinks, usePublicLinks } from "@/components/nav/menu";
import { NavLink } from "@/components/nav/NavLink";
import { NavList } from "@/components/nav/NavList";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

export type { NavUserInfo } from "@/components/nav/menu";

/** Buttons on the end side of the public navbar (they change with login and screen size). */
export function NavActions({ user, unread }: { user: NavUserInfo; unread: number }) {
  const { t } = useI18n();

  return (
    <>
      {/* ---------- large screens */}
      <div className="hidden items-center gap-2 lg:flex">
        <LanguageToggle />
        {user ? (
          <>
            <NavLink href="/dashboard">{t.nav.dashboard}</NavLink>
            {user.role === "donor" && (
              <Link href="/donations/new" className={button("primary", "sm")}>
                <Plus className="h-4 w-4" aria-hidden />
                {t.nav.addDonation}
              </Link>
            )}
            <NotificationBell initialCount={unread} />
            <AccountMenu user={user} />
          </>
        ) : (
          <>
            <Link href="/login" className={button("ghost", "sm")}>
              {t.nav.logIn}
            </Link>
            <Link href="/register" className={button("primary", "md")}>
              {t.nav.joinNow}
            </Link>
          </>
        )}
      </div>

      {/* ---------- small screens */}
      <div className="flex items-center gap-1 lg:hidden">
        {user && <NotificationBell initialCount={unread} />}
        <PublicMobileMenu user={user} />
      </div>
    </>
  );
}

/** Avatar button with a small panel: who is signed in, account links, log out. */
export function AccountMenu({ user }: { user: NonNullable<NavUserInfo> }) {
  const { t } = useI18n();
  const account = useAccountLinks(user);
  const { logout, pending } = useLogout();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click and on Escape (focus goes back to the button).
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t.nav.accountMenu}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-1 rounded-full ps-1 pe-2 transition-colors hover:bg-surface"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-mint"
          aria-hidden
        >
          {initial(user.name)}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute inset-e-0 top-full z-10 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-white shadow-lift"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="text-xs text-muted">{t.nav.signedInAs}</p>
            <p className="truncate font-semibold text-primary">
              <bdi>{user.name}</bdi>
            </p>
            <p className="truncate text-xs text-muted">
              <bdi dir="ltr">{user.email}</bdi>
            </p>
          </div>
          <ul className="p-1.5">
            {account.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink hover:bg-surface"
                >
                  <item.icon className="h-4 w-4 text-secondary" aria-hidden />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="border-t border-line p-1.5">
            <button
              type="button"
              onClick={logout}
              disabled={pending}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-danger hover:bg-danger/5 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              {pending ? t.nav.loggingOut : t.nav.logOut}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Who is logged in, as a small card (mobile menu, sidebar). */
export function UserCard({
  user,
  action,
  tone = "light",
}: {
  user: NonNullable<NavUserInfo>;
  action?: React.ReactNode;
  /** "dark": on the dark green sidebar */
  tone?: "light" | "dark";
}) {
  const { t } = useI18n();
  const dark = tone === "dark";
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-2xl p-2.5 ${dark ? "bg-white/10" : "bg-white shadow-card"}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${dark ? "bg-mint text-primary" : "bg-primary text-mint"}`}
          aria-hidden
        >
          {initial(user.name)}
        </span>
        <div className="min-w-0">
          <p className={`truncate text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
            <bdi>{user.name}</bdi>
          </p>
          <p className={`truncate text-xs first-letter:uppercase ${dark ? "text-mint" : "text-secondary"}`}>
            {t.roles[user.role]}
          </p>
        </div>
      </div>
      {action}
    </div>
  );
}

/** Round "log out" icon button (sidebar user card). */
export function LogoutIconButton({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { t } = useI18n();
  const { logout, pending } = useLogout();
  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      aria-label={pending ? t.nav.loggingOut : t.nav.logOut}
      title={t.nav.logOut}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
        tone === "dark"
          ? "text-white/70 hover:bg-white/15 hover:text-white"
          : "text-muted hover:bg-danger/10 hover:text-danger"
      }`}
    >
      <LogOut className="h-4.5 w-4.5 rtl:-scale-x-100" aria-hidden />
    </button>
  );
}

/** The side panel on phones: user card, all the links, language and log out. */
function PublicMobileMenu({ user }: { user: NavUserInfo }) {
  const { t } = useI18n();
  const links = usePublicLinks();
  const account = useAccountLinks(user);
  const { logout, pending } = useLogout();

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
          {user ? (
            <div className="mb-4">
              <UserCard user={user} tone="dark" />
            </div>
          ) : (
            <div className="mb-4 grid grid-cols-2 gap-2">
              <Link href="/login" onClick={close} className={button("light", "md")}>
                <LogIn className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                {t.nav.logIn}
              </Link>
              <Link href="/register" onClick={close} className={button("accent", "md")}>
                <UserPlus className="h-4 w-4" aria-hidden />
                {t.nav.joinNow}
              </Link>
            </div>
          )}
          {user?.role === "donor" && (
            <Link href="/donations/new" onClick={close} className={button("accent", "md", "mb-4 w-full")}>
              <Plus className="h-4 w-4" aria-hidden />
              {t.nav.addDonation}
            </Link>
          )}
          <NavList items={links} onNavigate={close} tone="dark" />
          {account.length > 0 && (
            <>
              <hr className="my-3 border-white/10" />
              <NavList items={account} onNavigate={close} tone="dark" />
            </>
          )}
        </>
      )}
    </Drawer>
  );
}

"use client";

// Every navigation link in one place, so the top navbar, the mobile menu and the
// app sidebar always offer the same pages to the same people.
import {
  Bell,
  CalendarCheck,
  ChartColumn,
  CirclePlus,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  ShieldCheck,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { fmt } from "@/i18n/core";
import { useI18n } from "@/i18n/client";

/** The logged-in user as the menus need it (null = guest). */
export type NavUserInfo = { name: string; email: string; role: "donor" | "receiver" | "admin" } | null;

/** One link in a menu. */
export type MenuItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Small count next to the label (hidden when 0). */
  badge?: number;
  badgeTone?: "accent" | "danger";
  /** Screen-reader name of the link when the badge shows. */
  badgeLabel?: string;
  /** Other pages where this link counts as the current one (e.g. editing a donation -> Dashboard). */
  alsoActiveOn?: RegExp;
};

/** /donations/12/edit: the donor's own work, reached from "My donations" on the dashboard. */
const EDIT_DONATION = /^\/donations\/\d+\/edit$/;

/** Public pages (navbar and the top of the mobile menu). */
export function usePublicLinks(): MenuItem[] {
  const { t } = useI18n();
  return [
    { href: "/donations", label: t.nav.browseFood, icon: UtensilsCrossed },
    { href: "/donations?view=map", label: t.home.footer.mapView, icon: MapPinned },
    { href: "/impact", label: t.nav.impact, icon: ChartColumn },
    { href: "/#how-it-works", label: t.nav.howItWorks, icon: ListChecks },
  ];
}

/** Account pages of a logged-in user (account dropdown). */
export function useAccountLinks(user: NavUserInfo): MenuItem[] {
  const { t } = useI18n();
  if (!user) return [];
  const items: MenuItem[] = [{ href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard }];
  if (user.role !== "admin") items.push({ href: "/reservations", label: t.nav.reservations, icon: CalendarCheck });
  if (user.role === "admin") items.push({ href: "/admin", label: t.nav.admin, icon: ShieldCheck });
  items.push({ href: "/profile", label: t.nav.profile, icon: User });
  return items;
}

/** The app sidebar of a logged-in user, with live counts. */
export function useAppLinks(user: NavUserInfo, counts: { unread: number; openReservations: number }): MenuItem[] {
  const { t } = useI18n();
  if (!user) return publicLinksFor(t);
  const items: MenuItem[] = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard, alsoActiveOn: EDIT_DONATION },
    { href: "/donations", label: t.nav.browseFood, icon: UtensilsCrossed },
  ];
  if (user.role === "donor") items.push({ href: "/donations/new", label: t.nav.addDonation, icon: CirclePlus });
  if (user.role !== "admin") {
    items.push({
      href: "/reservations",
      label: t.nav.reservations,
      icon: CalendarCheck,
      badge: counts.openReservations,
      badgeTone: "accent",
      badgeLabel: fmt(t.nav.reservationsOpen, { count: counts.openReservations }),
    });
  }
  items.push({
    href: "/notifications",
    label: t.nav.notifications,
    icon: Bell,
    badge: counts.unread,
    badgeTone: "danger",
    badgeLabel: fmt(t.nav.notificationsUnread, { count: counts.unread }),
  });
  items.push({ href: "/profile", label: t.nav.profile, icon: User });
  if (user.role === "admin") items.push({ href: "/admin", label: t.nav.admin, icon: ShieldCheck });
  items.push({ href: "/impact", label: t.nav.impact, icon: ChartColumn });
  return items;
}

// A short public list for the sidebar when nobody is logged in (the page then sends them to /login).
function publicLinksFor(t: ReturnType<typeof useI18n>["t"]): MenuItem[] {
  return [
    { href: "/donations", label: t.nav.browseFood, icon: UtensilsCrossed },
    { href: "/impact", label: t.nav.impact, icon: ChartColumn },
  ];
}

/** First letter of a name, for the round avatar ("?" if the name is empty). */
export const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

"use client";

// A vertical list of menu links (mobile menu, app sidebar). The current page is highlighted
// in dark green; when several links match (/donations and /donations/new) the longest wins.
import Link from "next/link";
import type { MenuItem } from "@/components/nav/menu";
import { isActive, useCurrentPath } from "@/components/nav/NavLink";

/** The path part of a link (without ?query or #anchor). */
const pathOf = (href: string) => href.split(/[?#]/)[0];

/** Which of the links is the current page (null if none). */
function activeHref(current: string, items: MenuItem[]) {
  // A link that claims this page explicitly wins (e.g. Dashboard on /donations/12/edit).
  const claimed = items.find((item) => item.alsoActiveOn?.test(current));
  if (claimed) return claimed.href;
  let best: string | null = null;
  for (const item of items) {
    if (item.href.includes("#")) continue; // in-page anchors are never "the current page"
    if (!isActive(current, item.href)) continue;
    if (best === null || pathOf(item.href).length > pathOf(best).length) best = item.href;
  }
  return best;
}

/** tone="dark": on the dark green sidebar (white text, the current page in mint). */
export function NavList({
  items,
  onNavigate,
  tone = "light",
}: {
  items: MenuItem[];
  onNavigate?: () => void;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const current = useCurrentPath();
  const active = activeHref(current, items);

  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const on = item.href === active;
        const showBadge = (item.badge ?? 0) > 0;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              aria-label={showBadge && item.badgeLabel ? item.badgeLabel : undefined}
              className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[15px] font-medium transition-colors ${
                dark
                  ? on
                    ? "bg-mint font-semibold text-primary shadow-sm"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                  : on
                    ? "bg-primary text-white"
                    : "text-muted hover:bg-surface-high hover:text-primary"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <item.icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className="truncate">{item.label}</span>
              </span>
              {showBadge && (
                <span
                  aria-hidden
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                    dark
                      ? on
                        ? "bg-primary text-white"
                        : item.badgeTone === "danger"
                          ? "bg-[#ff5a5f] text-white"
                          : "bg-accent text-primary"
                      : on
                        ? "bg-white text-primary"
                        : item.badgeTone === "danger"
                          ? "bg-danger/10 text-danger"
                          : "bg-accent-soft text-accent-ink"
                  }`}
                >
                  {item.badge! > 99 ? "99+" : item.badge}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

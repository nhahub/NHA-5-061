"use client";

// A navbar link that highlights itself on the current page (aria-current="page").
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The visible path, without the internal /en or /ar prefix added by proxy.ts. */
export function useCurrentPath() {
  const pathname = usePathname() ?? "/";
  return pathname.replace(/^\/(en|ar)(?=\/|$)/, "") || "/";
}

/** True if `href` is the page we're on (or a page inside it, e.g. /donations/12 for /donations). */
export function isActive(current: string, href: string) {
  const path = href.split("?")[0];
  return path === "/" ? current === "/" : current === path || current.startsWith(`${path}/`);
}

/** Navbar link; the current page gets a soft pill (design: "Browse food" in the header). */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const current = useCurrentPath();
  const active = !href.includes("#") && isActive(current, href);
  return (
    <NavLinkView href={href} active={active}>
      {children}
    </NavLinkView>
  );
}

/** How a navbar link looks (no logic: `active` is decided by the caller). */
export function NavLinkView({
  href,
  active = false,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        active ? "bg-surface-high text-primary" : "text-muted hover:bg-surface hover:text-primary"
      }`}
    >
      {children}
    </Link>
  );
}

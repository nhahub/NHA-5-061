// Picks the page language from the "lang" cookie (default English) and serves
// the matching /en/... or /ar/... route internally. The address bar never changes:
// visitors always see /donations, never /ar/donations.
// It also sends visitors with no session cookie from private pages straight to /login
// (a real redirect; each page still checks that the session is valid, and its role).
import { type NextRequest, NextResponse } from "next/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/i18n/config";
import { SESSION_COOKIE } from "@/lib/session";

/** Pages only for logged-in users. Guests are sent to /login before the page even starts. */
const PRIVATE_PAGES = ["/dashboard", "/profile", "/admin", "/success", "/verify-email"];

/** Runs before every page request: guest check, then serves the page in the visitor's language. */
export function proxy(request: NextRequest) {
  if (PRIVATE_PAGES.includes(request.nextUrl.pathname) && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(cookie) ? cookie : DEFAULT_LOCALE;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(url);
}

/** Which requests go through proxy(). */
export const config = {
  // Pages only: skip API routes, Next.js internals and files like favicon.ico.
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};

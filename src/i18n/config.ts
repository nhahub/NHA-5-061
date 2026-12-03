// Which languages the app speaks, and where the choice is stored.
// Safe to import anywhere (server, client and proxy).
export const LOCALES = ["en", "ar"] as const;
/** One of the supported languages: "en" or "ar". */
export type Locale = (typeof LOCALES)[number];

/** Language used when the visitor has not picked one yet. */
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie that remembers the visitor's language (set by the navbar toggle). */
export const LOCALE_COOKIE = "lang";

/** True if the value is a language we support (used to check the cookie). */
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Text direction for a language: Arabic is right-to-left ("rtl"). */
export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Locale used by Intl date formatting. "-u-nu-latn" keeps digits 0-9 in Arabic. */
export function intlLocale(locale: Locale): string {
  return locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
}

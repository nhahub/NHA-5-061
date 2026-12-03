// Translations for Server Components:  const { t, f, locale } = await getI18n();
// The language comes from the [lang] root segment, which proxy.ts fills from the cookie.
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, type Locale, dirOf, isLocale } from "./config";
import { getDictionary } from "./dictionaries";
import { createFormatter } from "./format";

/** The page's language, from the [lang] part of the route (English if it's anything else). */
async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** The translation tools in a Server Component: t (texts), f (formatters), locale and dir. */
export async function getI18n() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return { locale, dir: dirOf(locale), t, f: createFormatter(locale, t) };
}

/** "Browse food · Food Rescue" for <title>. */
export async function pageTitle(page: keyof Awaited<ReturnType<typeof getI18n>>["t"]["meta"]["pages"]) {
  const { t } = await getI18n();
  return t.meta.pageTitle.replace("{page}", t.meta.pages[page]);
}

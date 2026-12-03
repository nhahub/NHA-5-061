// Root layout. [lang] is "en" or "ar" (filled by proxy.ts from the cookie), so
// <html lang dir> is set per language and both versions can still be prerendered.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/outfit";
import "@fontsource-variable/lexend";
import "@fontsource-variable/cairo";
import "../globals.css";
import { I18nProvider } from "@/i18n/client";
import { LOCALES, dirOf, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";

/** Build the pages once per language (en, ar). */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.meta.title, description: t.meta.description };
}

/** The <html> of every page: language, direction, fonts, and the translations for Client Components. */
export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={lang} dir={dirOf(lang)} className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-cream font-sans text-ink">
        <I18nProvider locale={lang} dict={getDictionary(lang)}>
          {/* The navbar + footer, or the app shell, come from the (public) and (app) layouts. */}
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}

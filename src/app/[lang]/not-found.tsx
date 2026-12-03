// 404 page in the visitor's language (used by notFound() and unknown URLs), in the design
// food_rescue_404_page: a photo, a friendly line, a search box for available food and two links.
// It renders outside the (public) layout, so it brings its own navbar and footer.
import { ArrowRight, House, Search, UtensilsCrossed } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { button } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";

/** The 404 page with its own navbar and footer. */
export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center px-5 py-12 outline-none sm:py-16"
      >
        <div className="w-full max-w-4xl rounded-4xl bg-white p-6 text-center shadow-lift sm:p-12">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-surface px-4 py-1.5 text-xs font-semibold tracking-widest text-muted uppercase">
            <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
            404 · {t.notFound.title}
          </p>

          <div className="relative mx-auto mt-6 aspect-21/9 max-w-2xl overflow-hidden rounded-3xl bg-surface">
            <Image
              src="/images/hero-bakery.webp"
              alt=""
              fill
              sizes="(min-width: 768px) 672px, 100vw"
              className="object-cover"
            />
            <span className="glass absolute inset-s-3 bottom-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-primary">
              <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden />
              {t.common.brand}
            </span>
          </div>

          <h1 className="mx-auto mt-8 max-w-2xl text-3xl font-bold tracking-tight text-primary sm:text-5xl">
            {t.notFound.friendly}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-muted">{t.notFound.longText}</p>

          {/* search the available food (goes to /donations?q=…) */}
          <form
            action="/donations"
            method="get"
            role="search"
            className="mx-auto mt-8 flex max-w-lg items-center gap-2 rounded-full bg-surface p-1.5 ps-5"
          >
            <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
            <label htmlFor="nf-q" className="sr-only">
              {t.notFound.searchLabel}
            </label>
            <input
              id="nf-q"
              name="q"
              type="search"
              placeholder={t.notFound.searchPlaceholder}
              className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-subtle focus:outline-none"
            />
            <button type="submit" className={button("primary", "sm", "bg-secondary hover:bg-primary")}>
              {t.notFound.find}
            </button>
          </form>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/donations" className={button("primary", "lg")}>
              {t.notFound.home}
              <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
            </Link>
            <Link href="/" className={button("ghost", "lg", "bg-surface")}>
              <House className="h-5 w-5" aria-hidden />
              {t.notFound.backHome}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

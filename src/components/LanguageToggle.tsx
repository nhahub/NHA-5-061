"use client";

// EN / عربي switch: saves the choice in the "lang" cookie for a year, then reloads
// so every part of the page (server and client) comes back in the new language.
import { Globe } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALE_COOKIE } from "@/i18n/config";

/** Save the new language in the cookie and reload the page in it. */
function switchLanguage(next: string) {
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  window.location.reload();
}

/** "EN / عربي" with the current language in bold; one click switches to the other. */
export function LanguageToggle({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const { locale, t } = useI18n();
  const next = locale === "ar" ? "en" : "ar";
  const dim = tone === "light" ? "text-white/55" : "text-subtle";

  return (
    <button
      type="button"
      onClick={() => switchLanguage(next)}
      aria-label={t.language.switchToName}
      title={t.language.switchToName}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium tracking-wide transition-colors ${
        tone === "light" ? "text-white hover:bg-white/10" : "text-muted hover:bg-surface hover:text-primary"
      } ${className}`}
    >
      <Globe className="h-4 w-4" aria-hidden />
      {/* LTR so "EN / عربي" keeps the same order on both pages */}
      <span dir="ltr" className="inline-flex items-center gap-1" aria-hidden>
        <span lang="en" className={locale === "en" ? "font-semibold" : dim}>
          EN
        </span>
        <span className={dim}>/</span>
        <span lang="ar" className={locale === "ar" ? "font-semibold" : dim}>
          عربي
        </span>
      </span>
    </button>
  );
}

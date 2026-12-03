"use client";

// The visible part of VerifyBanner. Hidden on /verify-email itself (the page already says it all).
import { MailWarning } from "lucide-react";
import Link from "next/link";
import { ResendCodeButton } from "@/components/auth/ResendCodeButton";
import { useCurrentPath } from "@/components/nav/NavLink";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

/** What the bar shows: the message, "Enter code" and "Resend code". */
export function VerifyBannerView({ initialWait }: { initialWait: number }) {
  const { t } = useI18n();
  const path = useCurrentPath();
  if (path === "/verify-email") return null;

  return (
    <div role="region" aria-label={t.verify.title} className="border-b border-accent/40 bg-accent-soft/60">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:px-8 lg:px-12">
        <p className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium text-accent-ink">
          <MailWarning className="h-5 w-5 shrink-0" aria-hidden />
          {t.verify.bannerText}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <ResendCodeButton initialWait={initialWait} className="text-sm text-accent-ink" />
          <Link href="/verify-email" className={button("primary", "sm")}>
            {t.verify.bannerCta}
          </Link>
        </div>
      </div>
    </div>
  );
}

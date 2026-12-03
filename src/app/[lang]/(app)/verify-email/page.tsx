// /verify-email: enter the 6-digit code that was emailed after sign-up.
// Logged-in users only (proxy.ts sends others to /login). Already confirmed: a short message.
import type { Metadata } from "next";
import { ArrowRight, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { button } from "@/components/ui/button";
import { card } from "@/components/ui/styles";
import { WithEmail } from "@/components/auth/WithEmail";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { resendWaitSeconds } from "@/lib/email-codes";
import { VerifyForm } from "./VerifyForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("verifyEmail") };
}

/** The page frame; the content waits for the login check. */
export default function VerifyEmailPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-5 py-10 sm:py-16">
      <Suspense fallback={<div className="h-96 w-full max-w-lg animate-pulse rounded-[28px] bg-surface" />}>
        <Content />
      </Suspense>
    </main>
  );
}

/** The code form, or "already confirmed" if there is nothing to do. */
async function Content() {
  await connection();
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  return (
    <div className={`w-full max-w-lg p-6 text-center sm:p-10 ${card} shadow-lift`}>
      <span
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint text-mint-ink"
        aria-hidden
      >
        {user.emailVerifiedAt ? <ShieldCheck className="h-8 w-8" /> : <MailCheck className="h-8 w-8" />}
      </span>
      {user.emailVerifiedAt ? (
        <>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-ink">{t.verify.title}</h1>
          <p className="mt-3 text-muted">{t.verify.alreadyDone}</p>
          <Link href="/dashboard" className={button("primary", "lg", "mt-8 w-full")}>
            {t.verify.toDashboard}
            <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
          </Link>
        </>
      ) : (
        <>
          <p className="mt-5 text-xs font-semibold tracking-widest text-secondary uppercase">{t.verify.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{t.verify.title}</h1>
          <p className="mt-3 text-muted">
            <WithEmail text={t.verify.text} email={user.email} />
          </p>
          <div className="mt-8 text-start">
            <VerifyForm initialWait={await resendWaitSeconds(user.id, "verify")} />
          </div>
          <p className="mt-8 rounded-2xl bg-surface p-4 text-sm text-muted">{t.verify.why}</p>
        </>
      )}
    </div>
  );
}

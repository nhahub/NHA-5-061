"use client";

// Enter the 6-digit code: POST /api/auth/verify-email, then go to the dashboard.
import { ArrowRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeInput } from "@/components/auth/CodeInput";
import { ResendCodeButton } from "@/components/auth/ResendCodeButton";
import { errorBoxClass } from "@/components/form-styles";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

/** The code box, "Confirm" and "Resend code". */
export function VerifyForm({ initialWait }: { initialWait: number }) {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: String(new FormData(form).get("code") ?? "") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errorText(data));
        return;
      }
      setDone(true);
      router.refresh(); // the banner disappears everywhere
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <p role="status" className="flex items-start gap-3 rounded-2xl bg-mint/50 p-4 font-medium text-mint-ink">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          {t.verify.done}
        </p>
        <Link href="/dashboard" className={button("primary", "lg", "w-full")}>
          {t.verify.toDashboard}
          <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <CodeInput id="code" label={t.verify.codeLabel} />
      </div>
      {error && (
        <p role="alert" className={errorBoxClass}>
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={button("primary", "lg", "w-full")}>
        {pending ? t.verify.submitting : t.verify.submit}
      </button>
      <div className="text-center">
        <ResendCodeButton initialWait={initialWait} className="text-sm text-secondary hover:text-primary" />
      </div>
    </form>
  );
}

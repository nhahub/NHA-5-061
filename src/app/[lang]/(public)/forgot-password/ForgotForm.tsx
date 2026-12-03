"use client";

// Forgot password, in three steps on one page:
//   1. email -> POST /api/auth/forgot-password (always the same answer, registered or not)
//   2. code + new password -> POST /api/auth/reset-password
//   3. done -> log in again (every old session was ended)
import { ArrowRight, CircleCheck, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CodeInput } from "@/components/auth/CodeInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { errorBoxClass, inputClass, labelClass } from "@/components/form-styles";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { WithEmail } from "@/components/auth/WithEmail";

/** Where the visitor is in the three steps. */
type Step = { kind: "email" } | { kind: "code"; email: string } | { kind: "done" };

/** Shows the form for the current step and moves to the next one. */
export function ForgotForm() {
  const { t, errorText, fieldErrors } = useI18n();
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function post(url: string, body: unknown) {
    setError(null);
    setErrors({});
    setPending(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = fieldErrors(data);
        setErrors(fields);
        setError(errorText(data));
        return false;
      }
      return true;
    } catch {
      setError(t.common.networkError);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function sendCode(email: string) {
    if (await post("/api/auth/forgot-password", { email }))
      setStep({ kind: "code", email: email.trim().toLowerCase() });
  }

  const fieldError = (name: string) =>
    errors[name] ? <p className="mt-1.5 text-sm text-danger">{errors[name]}</p> : null;
  const alert = error && (
    <p role="alert" className={errorBoxClass}>
      {error}
    </p>
  );

  if (step.kind === "done") {
    return (
      <div className="space-y-5">
        <p role="status" className="flex items-start gap-3 rounded-2xl bg-mint/50 p-4 text-mint-ink">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <span>
            <span className="block font-semibold">{t.forgot.doneTitle}</span>
            {t.forgot.doneText}
          </span>
        </p>
        <Link href="/login" className={button("primary", "lg", "w-full")}>
          {t.forgot.logIn}
          <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    );
  }

  if (step.kind === "code") {
    return (
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const ok = await post("/api/auth/reset-password", {
            email: step.email,
            code: String(form.get("code") ?? ""),
            newPassword: String(form.get("newPassword") ?? ""),
          });
          if (ok) setStep({ kind: "done" });
        }}
        className="space-y-5"
        noValidate
      >
        <p role="status" className="flex items-start gap-3 rounded-2xl bg-surface p-4 text-sm text-muted">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
          <span>
            <WithEmail text={t.forgot.sentText} email={step.email} />
          </span>
        </p>
        <div>
          <CodeInput id="code" label={t.forgot.codeLabel} />
          {fieldError("code")}
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor="newPassword" className="text-sm font-medium text-ink">
              {t.forgot.newPassword}
            </label>
            <span id="new-password-hint" className="text-xs text-muted">
              {t.forgot.newPasswordHint}
            </span>
          </div>
          <PasswordInput
            id="newPassword"
            name="newPassword"
            autoComplete="new-password"
            meter
            describedBy="new-password-hint"
          />
          {fieldError("newPassword")}
        </div>
        {alert}
        <button type="submit" disabled={pending} className={button("primary", "lg", "w-full")}>
          {pending ? t.forgot.resetting : t.forgot.reset}
        </button>
        <div className="flex flex-wrap justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={() => sendCode(step.email)}
            disabled={pending}
            className="font-semibold text-secondary hover:text-primary hover:underline disabled:opacity-60"
          >
            {t.forgot.resend}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep({ kind: "email" });
            }}
            className="font-semibold text-muted hover:text-primary hover:underline"
          >
            {t.forgot.otherEmail}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        await sendCode(String(new FormData(event.currentTarget).get("email") ?? ""));
      }}
      className="space-y-5"
      noValidate
    >
      <div>
        <label htmlFor="email" className={labelClass}>
          {t.forgot.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          required
          autoComplete="email"
          className={`${inputClass} rtl:text-right`}
        />
        {fieldError("email")}
      </div>
      {alert}
      <button type="submit" disabled={pending} className={button("primary", "lg", "w-full")}>
        {pending ? t.forgot.sending : t.forgot.sendCode}
      </button>
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-secondary hover:text-primary hover:underline">
          {t.forgot.back}
        </Link>
      </p>
    </form>
  );
}

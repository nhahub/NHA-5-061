"use client";

// The login form: email + password, then go to the dashboard with the new session.
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorBoxClass, inputClass, labelClass, primaryButtonClass } from "@/components/form-styles";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useI18n } from "@/i18n/client";

/** Email + password, "Forgot password?", and the error if login fails. */
export function LoginForm() {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(errorText(data));
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="email" className={labelClass}>
          {t.login.email}
        </label>
        <input id="email" name="email" type="email" dir="ltr" required autoComplete="email" className={inputClass} />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor="password" className="text-sm font-medium text-ink">
            {t.login.password}
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-secondary hover:text-primary hover:underline"
          >
            {t.forgot.link}
          </Link>
        </div>
        <PasswordInput id="password" name="password" autoComplete="current-password" />
      </div>

      {error && (
        <p role="alert" className={errorBoxClass}>
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? t.login.submitting : t.login.submit}
        {!pending && <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />}
      </button>

      <p className="text-center text-sm text-muted">
        {t.login.newHere}{" "}
        <Link href="/register" className="font-semibold text-secondary hover:text-primary hover:underline">
          {t.login.joinNow}
        </Link>
      </p>
    </form>
  );
}

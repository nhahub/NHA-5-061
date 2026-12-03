"use client";

// Change password: current + new. Sends POST /api/profile/password.
import { useState } from "react";
import { button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { errorBoxClass, labelClass } from "@/components/form-styles";
import { SettingsCard } from "./SettingsCard";
import { useI18n } from "@/i18n/client";

/** Current password + new password, with errors under each field. */
export function PasswordForm() {
  const { t, errorText, fieldErrors } = useI18n();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    setErrors({});
    setError(null);
    setDone(false);
    setPending(true);
    const form = new FormData(formEl);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: String(form.get("currentPassword") ?? ""),
          newPassword: String(form.get("newPassword") ?? ""),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = fieldErrors(data);
        setErrors(fields);
        if (Object.keys(fields).length === 0) setError(errorText(data));
        return;
      }
      formEl.reset();
      setDone(true);
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  const fieldError = (name: string) =>
    errors[name] ? <p className="mt-1.5 text-sm text-danger">{errors[name]}</p> : null;

  return (
    <SettingsCard icon={ShieldCheck} title={t.profile.passwordTitle} text={t.profile.securityText}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="currentPassword" className={labelClass}>
              {t.profile.currentPassword}
            </label>
            <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" />
            {fieldError("currentPassword")}
          </div>
          <div>
            <label htmlFor="newPassword" className={labelClass}>
              {t.profile.newPassword}
            </label>
            <PasswordInput
              id="newPassword"
              name="newPassword"
              autoComplete="new-password"
              placeholder={t.profile.newPasswordHint}
              meter
            />
            {fieldError("newPassword")}
          </div>
        </div>

        {error && (
          <p role="alert" className={errorBoxClass}>
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-2xl bg-mint/50 px-4 py-3 text-sm font-medium text-mint-ink">
            {t.profile.passwordChanged}
          </p>
        )}

        <button type="submit" disabled={pending} className={button("secondary", "md")}>
          {pending ? t.profile.changing : t.profile.changePassword}
        </button>
      </form>
    </SettingsCard>
  );
}

"use client";

// The sign-up form: pick Donor or Receiver, fill the fields, optionally share location.
import { ArrowRight, Check, LocateFixed, Store, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorBoxClass, inputClass, labelClass, primaryButtonClass } from "@/components/form-styles";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { eyebrow } from "@/components/ui/styles";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";

/** What a person can sign up as. */
type SignupRole = "donor" | "receiver";

/** The "share my location" button: not used yet, waiting, got it, or failed. */
type LocationState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; lat: number; lng: number }
  | { kind: "error"; message: string };

/** The form, then sign-up and go to /verify-email (a code was emailed). */
export function RegisterForm() {
  const router = useRouter();
  const { t, errorText, fieldErrors } = useI18n();
  const [location, setLocation] = useState<LocationState>({ kind: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const roleOptions: { value: SignupRole; title: string; text: string }[] = [
    { value: "donor", title: t.register.donorTitle, text: t.register.donorText },
    { value: "receiver", title: t.register.receiverTitle, text: t.register.receiverText },
  ];

  function shareMyLocation() {
    if (!("geolocation" in navigator)) {
      setLocation({ kind: "error", message: t.register.locationUnsupported });
      return;
    }
    setLocation({ kind: "loading" });
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ kind: "done", lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocation({ kind: "error", message: t.register.locationFailed }),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrors({});
    setPending(true);

    const form = new FormData(event.currentTarget);
    const optional = (key: string) => {
      const value = String(form.get(key) ?? "").trim();
      return value === "" ? undefined : value;
    };

    const body = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      // read from the form (not React state): a choice made before the page finished loading still counts
      role: (form.get("role") === "receiver" ? "receiver" : "donor") as SignupRole,
      phone: optional("phone"),
      address: optional("address"),
      ...(location.kind === "done" ? { lat: location.lat, lng: location.lng } : {}),
    };

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(errorText(data));
        setErrors(fieldErrors(data));
        return;
      }
      router.push("/verify-email"); // next: enter the code we just emailed
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  const fieldError = (name: string) =>
    errors[name] ? <p className="mt-1.5 text-sm text-danger">{errors[name]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <fieldset>
        <legend className={`${eyebrow} mb-3`}>{t.register.joinAs}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Uncontrolled radios: the browser keeps the choice (even one made before React loads)
              and the look follows :checked through CSS (has-[:checked] / group-has-[:checked]). */}
          {roleOptions.map((option) => {
            const Icon = option.value === "donor" ? Store : Users;
            return (
              <label
                key={option.value}
                className="group relative cursor-pointer rounded-2xl border-2 border-transparent bg-surface p-4 transition hover:bg-surface-high has-focus-visible:ring-4 has-focus-visible:ring-mint has-[:checked]:border-primary has-[:checked]:bg-mint/30"
              >
                {/* filled check when chosen, empty circle when not */}
                <span
                  aria-hidden
                  className="absolute inset-e-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 border-forest/15 bg-white text-transparent group-has-[:checked]:border-primary group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-secondary group-has-[:checked]:bg-mint group-has-[:checked]:text-mint-ink">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  defaultChecked={option.value === "donor"}
                  className="sr-only"
                />
                <span className="block font-heading text-lg font-semibold text-ink">{option.title}</span>
                <span className="mt-1 block text-sm text-muted">{option.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={labelClass}>
            {t.register.fullName}
          </label>
          <input id="name" name="name" required autoComplete="name" className={inputClass} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>
            {t.register.email}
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
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor="password" className="text-sm font-medium text-ink">
            {t.register.password}
          </label>
          <span id="password-hint" className="text-xs text-muted">
            {t.register.passwordHint}
          </span>
        </div>
        <PasswordInput id="password" name="password" autoComplete="new-password" meter describedBy="password-hint" />
        {fieldError("password")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className={labelClass}>
            {t.register.phone} <span className="font-normal text-muted">{t.common.optional}</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            className={`${inputClass} rtl:text-right`}
          />
          {fieldError("phone")}
        </div>
        <div>
          <label htmlFor="address" className={labelClass}>
            {t.register.address} <span className="font-normal text-muted">{t.common.optional}</span>
          </label>
          <input id="address" name="address" autoComplete="street-address" className={inputClass} />
          {fieldError("address")}
          <button
            type="button"
            onClick={shareMyLocation}
            disabled={location.kind === "loading"}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-primary hover:underline disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" aria-hidden />
            {location.kind === "loading" ? t.register.gettingLocation : t.register.useLocation}
          </button>
          <p role="status" className="empty:hidden">
            {location.kind === "done" && (
              <span className="mt-1.5 block text-xs text-secondary">
                {fmt(t.register.locationAdded, {
                  lat: location.lat.toFixed(4),
                  lng: location.lng.toFixed(4),
                })}
              </span>
            )}
            {location.kind === "error" && <span className="mt-1.5 block text-xs text-danger">{location.message}</span>}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className={errorBoxClass}>
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? t.register.submitting : t.register.submit}
        {!pending && <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden />}
      </button>

      <p className="text-center text-sm text-muted">
        {t.register.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-secondary hover:text-primary hover:underline">
          {t.register.logIn}
        </Link>
      </p>
    </form>
  );
}

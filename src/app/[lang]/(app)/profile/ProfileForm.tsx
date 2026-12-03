"use client";

// Edit name, phone, address and location. Sends PATCH /api/profile.
// Empty phone/address = remove them. Location: click the map, use the browser location, or remove it.
// One form shown as two cards (details, location) with one Save button, as in the design.
import { Check, LocateFixed, Lock, MapPin, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { useState } from "react";
import { errorBoxClass, inputClass, labelClass } from "@/components/form-styles";
import { LocationPickerLazy } from "@/components/map/MapLoaders";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";
import { SettingsCard } from "./SettingsCard";

/** A saved location, or null for none. */
type Coords = { lat: number; lng: number } | null;

/** The details + location form, filled with my current values. */
export function ProfileForm({
  user,
  email,
}: {
  user: { name: string; phone: string | null; address: string | null; lat: number | null; lng: number | null };
  /** shown, but it can't be changed */
  email: string;
}) {
  const router = useRouter();
  const { t, errorText, fieldErrors } = useI18n();
  const [coords, setCoords] = useState<Coords>(
    user.lat !== null && user.lng !== null ? { lat: user.lat, lng: user.lng } : null,
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  function shareLocation() {
    if (!("geolocation" in navigator)) {
      setLocationError(t.profile.locationUnsupported);
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setDone(false);
        setCoords({
          lat: Math.round(pos.coords.latitude * 1e5) / 1e5,
          lng: Math.round(pos.coords.longitude * 1e5) / 1e5,
        });
      },
      () => {
        setLocating(false);
        setLocationError(t.profile.locationFailed);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setError(null);
    setDone(false);
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          phone: String(form.get("phone") ?? ""),
          address: String(form.get("address") ?? ""),
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errorText(data));
        setErrors(fieldErrors(data));
        return;
      }
      setDone(true);
      router.refresh(); // the navbar and pages show the new name
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  const fieldError = (name: string) =>
    errors[name] ? <p className="mt-1.5 text-sm text-danger">{errors[name]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate onChange={() => setDone(false)}>
      <SettingsCard icon={UserRound} title={t.profile.detailsTitle} text={t.profile.detailsText}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={labelClass}>
              {t.profile.name}
            </label>
            <input id="name" name="name" defaultValue={user.name} required autoComplete="name" className={inputClass} />
            {fieldError("name")}
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              {t.profile.phone} <span className="font-normal text-muted">{t.common.optional}</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              dir="ltr"
              defaultValue={user.phone ?? ""}
              autoComplete="tel"
              className={`${inputClass} rtl:text-right`}
            />
            {fieldError("phone")}
          </div>
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="email" className="text-sm font-medium text-ink">
                {t.profile.email}
              </label>
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Lock className="h-3.5 w-3.5" aria-hidden />
                {t.profile.emailLocked}
              </span>
            </div>
            <input
              id="email"
              value={email}
              readOnly
              dir="ltr"
              className={`${inputClass} cursor-not-allowed text-muted rtl:text-right`}
            />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        icon={MapPin}
        title={t.profile.location}
        text={t.profile.locationText}
        aside={
          <button
            type="button"
            onClick={shareLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-secondary hover:bg-surface-high hover:text-primary disabled:opacity-60"
          >
            <LocateFixed className="h-4 w-4" aria-hidden />
            {locating ? t.profile.gettingLocation : t.profile.useLocation}
          </button>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="address" className={labelClass}>
              {t.profile.address} <span className="font-normal text-muted">{t.common.optional}</span>
            </label>
            <input
              id="address"
              name="address"
              dir="auto"
              defaultValue={user.address ?? ""}
              autoComplete="street-address"
              className={inputClass}
            />
            {fieldError("address")}
          </div>
          {locationError && (
            <p role="alert" className="text-xs text-danger">
              {locationError}
            </p>
          )}
          <div className="relative h-64 overflow-hidden rounded-2xl sm:h-72">
            <LocationPickerLazy
              value={coords}
              onChange={(p) => {
                setCoords(p);
                setDone(false);
                setLocationError(null);
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted">
              {coords
                ? fmt(t.profile.locationSet, { lat: coords.lat.toFixed(4), lng: coords.lng.toFixed(4) })
                : t.profile.locationNone}
            </p>
            {coords && (
              <button
                type="button"
                onClick={() => {
                  setCoords(null);
                  setDone(false);
                }}
                className="inline-flex items-center gap-1 font-medium text-muted hover:text-danger"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                {t.profile.clearLocation}
              </button>
            )}
          </div>
          <p className="text-xs text-muted">
            {t.map.pickHint} {t.profile.locationHint}
          </p>
          {fieldError("lat")}
        </div>
      </SettingsCard>

      {error && (
        <p role="alert" className={errorBoxClass}>
          {error}
        </p>
      )}
      {done && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-mint/50 px-4 py-3 text-sm font-medium text-mint-ink"
        >
          <Check className="h-4 w-4" aria-hidden />
          {t.profile.saved}
        </p>
      )}

      <div className="flex justify-end">
        <button type="submit" disabled={pending} className={button("primary", "lg", "sm:min-w-52")}>
          <Check className="h-4 w-4" aria-hidden />
          {pending ? t.profile.saving : t.profile.save}
        </button>
      </div>
    </form>
  );
}

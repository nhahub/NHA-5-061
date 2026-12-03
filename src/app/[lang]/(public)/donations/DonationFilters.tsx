"use client";

// Filter bar for /donations: search, distance and "use my location". Filters live in the URL
// (?foodType=…&q=…&maxKm=…&lat=…&lng=…), so a filtered list can be shared or bookmarked.
// The food type is picked with the pills above the results (they show live counts).
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";

/** The distance choices, in km. */
const DISTANCES = [2, 5, 10, 25];

/** The search box, distance select and location button; each change updates the URL. */
export function DonationFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useI18n();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const lat = params.get("lat");
  const lng = params.get("lng");
  const hasLocation = Boolean(lat && lng);

  function go(next: URLSearchParams) {
    const query = next.toString();
    router.push(query ? `/donations?${query}` : "/donations");
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const foodType = params.get("foodType");
    if (foodType) next.set("foodType", foodType); // keep the chosen pill
    for (const key of ["q", "maxKm"]) {
      const value = String(form.get(key) ?? "").trim();
      if (value) next.set(key, value);
    }
    const view = params.get("view");
    if (view) next.set("view", view); // stay on the map (or list) when filtering
    if (hasLocation) {
      next.set("lat", lat!);
      next.set("lng", lng!);
    } else {
      next.delete("maxKm"); // distance only makes sense with a location
    }
    go(next);
  }

  function shareMyLocation() {
    if (!("geolocation" in navigator)) {
      setLocationError(t.browse.locationUnsupported);
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const next = new URLSearchParams(params.toString());
        next.set("lat", pos.coords.latitude.toFixed(5));
        next.set("lng", pos.coords.longitude.toFixed(5));
        go(next);
      },
      () => {
        setLocating(false);
        setLocationError(t.browse.locationFailed);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function clearLocation() {
    const next = new URLSearchParams(params.toString());
    next.delete("lat");
    next.delete("lng");
    next.delete("maxKm");
    go(next);
  }

  const field =
    "h-12 w-full rounded-full border border-transparent bg-surface text-sm text-ink transition-[border-color,box-shadow,background-color] " +
    "placeholder:text-subtle focus:border-primary focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-mint/60";

  return (
    <form
      onSubmit={onSubmit}
      // Re-create the form when the URL changes so the fields show the current filters.
      key={params.toString()}
      className="rounded-[20px] bg-white p-3 shadow-lift sm:p-4"
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute inset-s-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            name="q"
            type="search"
            defaultValue={params.get("q") ?? ""}
            placeholder={t.browse.searchPlaceholder}
            aria-label={t.browse.searchLabel}
            className={`${field} ps-12 pe-4`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
          <select
            name="maxKm"
            defaultValue={params.get("maxKm") ?? ""}
            aria-label={t.browse.maxDistanceLabel}
            disabled={!hasLocation}
            title={hasLocation ? undefined : t.browse.useLocationFirst}
            className={`${field} w-auto min-w-40 flex-1 px-4 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none lg:w-44`}
          >
            <option value="">{t.browse.anyDistance}</option>
            {DISTANCES.map((km) => (
              <option key={km} value={km}>
                {fmt(t.browse.withinKm, { km })}
              </option>
            ))}
          </select>
          {hasLocation ? (
            <span className="inline-flex h-12 items-center gap-1 rounded-full bg-mint/60 ps-4 pe-1.5 text-sm font-medium text-mint-ink">
              <MapPin className="h-4 w-4" aria-hidden />
              {t.browse.sortedByDistance}
              <button
                type="button"
                onClick={clearLocation}
                aria-label={t.browse.clearLocation}
                title={t.browse.clearLocation}
                className="ms-1 inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/60"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={shareMyLocation}
              disabled={locating}
              className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-primary/15 px-4 text-sm font-semibold text-primary transition-colors hover:bg-surface disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" aria-hidden />
              {locating ? t.browse.gettingLocation : t.browse.useMyLocation}
            </button>
          )}
          <button type="submit" className={button("primary", "md", "h-12 flex-1 sm:flex-none")}>
            <Search className="h-4 w-4" aria-hidden />
            {t.browse.search}
          </button>
        </div>
      </div>
      {locationError && (
        <p role="alert" className="mt-2 px-2 text-sm text-danger">
          {locationError}
        </p>
      )}
    </form>
  );
}

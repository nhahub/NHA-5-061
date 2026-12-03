"use client";

// Receiver dashboard: where the distances come from, and a button to use the browser location.
// If the browser already allows location for this site, it is used without asking (no popup).
// The location goes into the URL (?lat=&lng=) and the server recalculates the list.
import { Crosshair, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

/** The "distances from ..." line and the "Use my location" button. */
export function NearbyLocation({ source }: { source: "browser" | "saved" | "none" }) {
  const router = useRouter();
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  const locate = useCallback(
    (silent: boolean) => {
      if (!("geolocation" in navigator)) {
        if (!silent) setState("error");
        return;
      }
      if (!silent) setState("loading");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setState("idle");
          const lat = pos.coords.latitude.toFixed(5);
          const lng = pos.coords.longitude.toFixed(5);
          router.replace(`/dashboard?lat=${lat}&lng=${lng}`, { scroll: false });
        },
        () => setState(silent ? "idle" : "error"),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    },
    [router],
  );

  // Already allowed? Use it quietly. ("prompt" or "denied": wait for the button.)
  useEffect(() => {
    if (source === "browser" || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        if (status.state === "granted") locate(true);
      })
      .catch(() => {});
  }, [source, locate]);

  const text =
    source === "browser"
      ? t.dashboard.locationBrowser
      : source === "saved"
        ? t.dashboard.locationSaved
        : t.dashboard.locationNone;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="inline-flex items-center gap-1.5 text-muted">
        <MapPin className="h-4 w-4 text-forest/70" aria-hidden />
        {text}
      </span>
      {source !== "browser" && (
        <button
          type="button"
          onClick={() => locate(false)}
          disabled={state === "loading"}
          className="inline-flex items-center gap-1.5 font-medium text-forest underline-offset-4 hover:underline disabled:opacity-60"
        >
          <Crosshair className="h-4 w-4" aria-hidden />
          {state === "loading" ? t.dashboard.gettingLocation : t.dashboard.useMyLocation}
        </button>
      )}
      {state === "error" && <span className="text-danger">{t.dashboard.locationFailed}</span>}
    </div>
  );
}

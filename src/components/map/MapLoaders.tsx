"use client";

// Leaflet only works in the browser (it touches `window` as soon as it is imported),
// so the maps are loaded with next/dynamic and ssr: false. Pages import these wrappers,
// never the map files directly. While the map code downloads, a placeholder keeps the space.
import dynamic from "next/dynamic";
import { useI18n } from "@/i18n/client";

/** "Loading map…" box shown while the map code downloads. */
function MapPlaceholder() {
  const { t } = useI18n();
  return (
    <div className="flex h-full w-full animate-pulse items-center justify-center bg-surface text-sm text-muted">
      {t.map.loading}
    </div>
  );
}

/** Use these in pages (never the map files themselves). */
export const DonationsMapLazy = dynamic(() => import("./DonationsMap"), {
  ssr: false,
  loading: () => <MapPlaceholder />,
});

export const LocationPickerLazy = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <MapPlaceholder />,
});

export const PinMapLazy = dynamic(() => import("./PinMap"), {
  ssr: false,
  loading: () => <MapPlaceholder />,
});

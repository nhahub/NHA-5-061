"use client";

// Small map to choose a location: click to drop the pin, or drag the pin to move it.
// Used on /donations/new (pickup location) and /profile (saved location), next to the
// "use my current location" button. Browser only (loaded through MapLoaders.tsx).
import { useEffect } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { useI18n } from "@/i18n/client";
import { LeafletMap } from "./LeafletMap";
import { BaseLayers, CAIRO, pinIcon, round5 } from "./mapShared";

/** A place on the map. */
type Point = { lat: number; lng: number };

/** The pin you move. */
const pin = pinIcon("#1a4331");

/** Clicking the map moves the pin there. */
function ClickToPick({ onPick }: { onPick: (p: Point) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: round5(event.latlng.lat), lng: round5(event.latlng.lng) });
    },
  });
  return null;
}

/** When the location changes from outside (e.g. "use my current location"), bring it into view. */
function KeepInView({ value }: { value: Point | null }) {
  const map = useMap();
  useEffect(() => {
    if (value && !map.getBounds().contains([value.lat, value.lng])) {
      map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15));
    }
  }, [map, value]);
  return null;
}

/** A map where you choose a point. `onChange` gets the new point (5 decimals ≈ 1 m). */
export default function LocationPicker({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
  const { t } = useI18n();
  const start = value ?? CAIRO;

  return (
    <div dir="ltr" className="h-full w-full">
      <LeafletMap
        center={start}
        zoom={value ? 15 : 11}
        className="h-full w-full cursor-crosshair"
        ariaLabel={t.map.pickLabel}
      >
        <BaseLayers />
        <ClickToPick onPick={onChange} />
        <KeepInView value={value} />
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={pin}
            draggable
            title={t.map.pin}
            alt={t.map.pin}
            eventHandlers={{
              dragend(event) {
                const p = event.target.getLatLng();
                onChange({ lat: round5(p.lat), lng: round5(p.lng) });
              },
            }}
          />
        )}
      </LeafletMap>
    </div>
  );
}

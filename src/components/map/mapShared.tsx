"use client";

// Shared map pieces (browser only: this file imports Leaflet, so it is only loaded through
// the dynamic imports in MapLoaders.tsx, never during server rendering).
//
// Marker icons: we draw the pin ourselves (an inline SVG in a Leaflet divIcon) instead of
// Leaflet's default PNG icons. The default icons find their images through a CSS path that
// bundlers rewrite, which is why they often show up broken in production builds.
// An inline SVG has no image file to lose.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { AttributionControl, TileLayer, ZoomControl } from "react-leaflet";
import { useI18n } from "@/i18n/client";

/** Where maps start when there is no location (central Cairo). */
export const CAIRO = { lat: 30.0444, lng: 31.2357 };

/** A map pin in our colors. */
export function pinIcon(color: string, label?: string) {
  return L.divIcon({
    className: "fr-pin", // replaces Leaflet's white square "leaflet-div-icon" style
    html: `<svg width="30" height="42" viewBox="0 0 30 42" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.9 1 25.4 15 41 15 41s14-15.6 14-26.1C29 7.2 22.7 1 15 1z"
        fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <circle cx="15" cy="15" r="5.5" fill="#ffffff"/>
    </svg>${label ? `<span class="sr-only">${label}</span>` : ""}`,
    iconSize: [30, 42],
    iconAnchor: [15, 41], // the tip of the pin is the exact location
    popupAnchor: [0, -36],
  });
}

/**
 * OpenStreetMap tiles with the required attribution ("© OpenStreetMap contributors",
 * linked to the copyright page), plus zoom buttons and the attribution placed on the
 * page's start side (right in Arabic).
 */
export function BaseLayers() {
  const { t, dir } = useI18n();
  const rtl = dir === "rtl";
  return (
    <>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
        attribution={`&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">${t.map.attribution}</a>`}
      />
      <ZoomControl position={rtl ? "topright" : "topleft"} zoomInTitle={t.map.zoomIn} zoomOutTitle={t.map.zoomOut} />
      <AttributionControl position={rtl ? "bottomleft" : "bottomright"} />
    </>
  );
}

/** Round to 5 decimals (about 1 m), the precision we store. */
export const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

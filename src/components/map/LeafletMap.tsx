"use client";

// Our replacement for react-leaflet's <MapContainer>. Browser only (loaded via MapLoaders.tsx).
//
// Why: <MapContainer> creates the Leaflet map once, from a ref, and calls map.remove() in an
// effect cleanup, but never creates a new map when the effect runs again. Effects DO run again:
//  - React Strict Mode (development) mounts, unmounts and re-mounts every component once;
//  - Next.js 16 keeps pages you navigated away from in a hidden <Activity>, which cleans up their
//    effects, and re-runs them when you come back (back button, or the same link again).
// The layers were then added to the removed map ("reading 'appendChild'"), or a second map was
// created on the same <div> ("Map container is being reused by another instance").
//
// Here the map's whole life is one effect: created when the effect runs, fully removed in its
// cleanup. Layers (tiles, pins, controls) are only rendered once that map exists, and they are
// unmounted before it goes away. Works the same in Strict Mode, with <Activity> and in production.
import { LeafletContext, type LeafletContextInterface, createLeafletContext } from "@react-leaflet/core";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";

/** A place on the map. */
type Point = { lat: number; lng: number };

/** The map itself. Put markers inside it as children. */
export function LeafletMap({
  center,
  zoom,
  className = "",
  ariaLabel,
  options,
  children,
}: {
  /** Where the map starts (later changes are handled by children, e.g. with useMap()). */
  center: Point;
  zoom: number;
  className?: string;
  ariaLabel: string;
  options?: L.MapOptions;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [context, setContext] = useState<LeafletContextInterface | null>(null);

  // Read the starting view once; the map itself is not re-created when these change.
  const start = useRef({ center, zoom, options });

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const { center: c, zoom: z, options: o } = start.current;
    const map = L.map(node, { zoomControl: false, attributionControl: false, ...o }).setView([c.lat, c.lng], z);
    // Hand the new map to React so the layers can render inside it.
    setContext(createLeafletContext(map));
    return () => {
      setContext(null); // layers unmount first…
      map.remove(); // …then the map: removes its layers, events and panes, and frees the <div>
    };
  }, []);

  return (
    <div ref={containerRef} className={className} role="region" aria-label={ariaLabel}>
      {context && <LeafletContext value={context}>{children}</LeafletContext>}
    </div>
  );
}

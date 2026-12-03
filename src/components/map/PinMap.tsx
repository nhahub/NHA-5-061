"use client";

// A small map with one pin (the pickup point on the donation page). Nothing to click on it;
// it can be dragged and zoomed with the buttons. Browser only: loaded through MapLoaders.tsx.
import { Marker } from "react-leaflet";
import { LeafletMap } from "./LeafletMap";
import { BaseLayers, pinIcon } from "./mapShared";

/** The pickup point pin. */
const pin = pinIcon("#012d1d");

/** A map centered on one point, with a labeled pin. */
export default function PinMap({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  return (
    // Leaflet expects a left-to-right container (see DonationsMap).
    <div dir="ltr" className="h-full w-full">
      <LeafletMap
        center={{ lat, lng }}
        zoom={15}
        options={{ scrollWheelZoom: false }}
        className="h-full w-full"
        ariaLabel={label}
      >
        <BaseLayers />
        <Marker position={[lat, lng]} icon={pin} interactive={false} />
      </LeafletMap>
    </div>
  );
}

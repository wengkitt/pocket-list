"use client";
import { useRef, useEffect } from "react";
import type { Place } from "../db/places";
export default function FoodMap({
  items,
  open,
}: {
  items: Place[];
  open: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let closed = false,
      cleanup = () => {};
    import("leaflet").then((L) => {
      if (closed || !box.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false });
      const tiles = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        },
      ).addTo(m);
      tiles.once("tileerror", () => {
        if (!closed && tiles.isLoading())
          box.current?.setAttribute(
            "data-error",
            "Some map tiles unavailable. See the list below.",
          );
      });
      const points = items.map(({ lat, lng }): [number, number] => [lat, lng]);
      m.fitBounds(points, { padding: [36, 36], maxZoom: 16 });
      items.forEach((p, i) => {
        const label = document.createElement("span");
        label.textContent = p.name;
        L.marker(points[i], {
          title: p.name,
          icon: L.divIcon({
            className: "pin",
            html: String(i + 1),
            iconSize: [32, 32],
          }),
        })
          .bindTooltip(label)
          .on("click", () => open(p.id))
          .addTo(m);
      });
      cleanup = () => {
        m.remove();
      };
    });
    return () => {
      closed = true;
      cleanup();
    };
  }, [items, open]);
  return (
    <>
      <div ref={box} className="mapbox" />
      <p className="muted my-3">
        Pins are approximate. Open a place for directions.
      </p>
    </>
  );
}

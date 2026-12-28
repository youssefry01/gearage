"use client";

import type { Map as LeafletMap } from "leaflet";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import "leaflet/dist/leaflet.css";

/**
 * The branches on an OpenStreetMap map. Map pictures come from another server, which then sees the visitor's address, so
 * nothing loads until the button is pressed. Every branch is also in the list beside it, so the map is never the only way.
 */
export function BranchMap({
  places,
}: {
  places: readonly { id: string; name: string; lat: number; lng: number }[];
}) {
  const t = useTranslations("Branches");
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shown || !box.current) return;
    const element = box.current;
    let map: LeafletMap | undefined;
    let gone = false;
    void import("leaflet").then((L) => {
      if (gone) return;
      map = L.map(element, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      for (const p of places) {
        const label = document.createElement("strong");
        label.textContent = p.name;
        L.marker([p.lat, p.lng], {
          title: p.name,
          alt: p.name,
          icon: L.divIcon({
            className: "",
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -30],
            html: '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path fill="var(--primary)" stroke="var(--primary-foreground)" d="M12 1.5a8 8 0 0 0-8 8c0 5.6 8 13 8 13s8-7.4 8-13a8 8 0 0 0-8-8Z"/><circle cx="12" cy="9.5" r="3" fill="var(--primary-foreground)"/></svg>',
          }),
        })
          .addTo(map)
          .bindPopup(label);
      }
      if (places.length === 1) map.setView([places[0]!.lat, places[0]!.lng], 14);
      else
        map.fitBounds(
          places.map((p) => [p.lat, p.lng] as [number, number]),
          { padding: [40, 40] },
        );
    });
    return () => {
      gone = true;
      map?.remove();
    };
  }, [shown, places]);
  return shown ? (
    <div
      ref={box}
      role="region"
      aria-label={t("map")}
      className="border-border rounded-panel isolate h-96 border lg:h-full lg:min-h-96"
      data-testid="branch-map"
    />
  ) : (
    <div className="border-border bg-measure rounded-panel flex h-72 flex-col items-center justify-center gap-3 border p-6 text-center lg:h-full lg:min-h-96">
      <div className="bg-background border-border rounded-panel flex flex-col items-center gap-3 border p-5">
        <MapPin aria-hidden className="text-link size-8" />
        <p className="text-small text-muted-foreground max-w-xs">{t("mapNote")}</p>
        <Button onClick={() => setShown(true)} data-testid="show-map">
          {t("showMap")}
        </Button>
      </div>
    </div>
  );
}

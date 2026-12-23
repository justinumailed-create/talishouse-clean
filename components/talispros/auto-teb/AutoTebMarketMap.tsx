"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { AutoTebMarket } from "@/lib/talispros/auto-teb-markets";

function circlePolygon(latitude: number, longitude: number, radiusKm: number) {
  const points: [number, number][] = [];
  const latRadius = radiusKm / 110.574;
  const lngRadius = radiusKm / (111.32 * Math.cos((latitude * Math.PI) / 180));
  for (let step = 0; step <= 64; step += 1) {
    const angle = (step / 64) * Math.PI * 2;
    points.push([longitude + lngRadius * Math.cos(angle), latitude + latRadius * Math.sin(angle)]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [points] },
  };
}

export default function AutoTebMarketMap({
  market,
  caption,
}: {
  market: AutoTebMarket;
  caption: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = new maplibregl.Map({
      container,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "OpenStreetMap",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center: [market.longitude, market.latitude],
      zoom: 8,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      map.addSource("market-radius", {
        type: "geojson",
        data: circlePolygon(market.latitude, market.longitude, 80),
      });
      map.addLayer({
        id: "market-radius-fill",
        type: "fill",
        source: "market-radius",
        paint: { "fill-color": "#046BD9", "fill-opacity": 0.16 },
      });
      map.addLayer({
        id: "market-radius-line",
        type: "line",
        source: "market-radius",
        paint: { "line-color": "#046BD9", "line-width": 2 },
      });
      new maplibregl.Marker({ color: "#046BD9" })
        .setLngLat([market.longitude, market.latitude])
        .addTo(map);
    });
    return () => map.remove();
  }, [market]);

  return (
    <div data-testid="auto-teb-market-map">
      <p className="m-0 text-[13px] font-semibold !text-neutral-800">{caption}</p>
      <div ref={containerRef} className="mt-2 h-52 overflow-hidden rounded-xl bg-neutral-200 sm:h-64" />
    </div>
  );
}

"use client";

import { useEffect } from "react";
import type { MapCoordinates, MapFitPadding } from "@/lib/talismaps/map-engine";
import { useMapEngine } from "./MapEngineProvider";

interface MapEngineFitBoundsProps {
  coordinates: MapCoordinates[];
  padding?: MapFitPadding;
  /** Skip the automatic fit, for a restored user zoom. */
  skip?: boolean;
}

export default function MapEngineFitBounds({
  coordinates,
  padding = 72,
  skip = false,
}: MapEngineFitBoundsProps) {
  const { fitToCoordinates, isReady } = useMapEngine();
  const coordinateKey = coordinates
    .map((coordinate) => `${coordinate.latitude},${coordinate.longitude}`)
    .join("|");

  useEffect(() => {
    if (skip || !isReady || coordinates.length === 0) return;
    fitToCoordinates(coordinates, padding);
  }, [coordinateKey, coordinates, fitToCoordinates, isReady, padding, skip]);

  return null;
}

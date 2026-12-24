/**
 * Public Natural Earth 10m admin-1 boundary lines for the Markets maps.
 * USA: state lines. Canada: provincial and territorial lines.
 * Source: Natural Earth (public domain), stripped to geometry only.
 */

export const TALISU_US_STATE_BOUNDARIES_URL =
  "/talisu/mkts/us-state-boundaries.geojson";

export const TALISU_CA_PROVINCE_BOUNDARIES_URL =
  "/talisu/mkts/canada-province-boundaries.geojson";

export function marketsBoundaryGeoJsonUrl(region: "ca" | "us"): string {
  return region === "us"
    ? TALISU_US_STATE_BOUNDARIES_URL
    : TALISU_CA_PROVINCE_BOUNDARIES_URL;
}

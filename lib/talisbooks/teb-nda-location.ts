/**
 * IP-based location for signed TEB NDAs.
 * Captured from Vercel request headers at signing time. Admin-only.
 */

export type TebNdaIpLocation = {
  city: string | null;
  region: string | null;
  country: string | null;
};

const MAX_PART = 80;

function decodeHeaderValue(value: string | null | undefined): string | null {
  const raw = value?.trim() || "";
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw.replace(/\+/g, " "));
  } catch {
    decoded = raw;
  }
  const cleaned = decoded.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_PART);
}

function countryLabel(code: string | null): string | null {
  if (!code) return null;
  if (/^[A-Za-z]{2}$/.test(code)) {
    try {
      const name = new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase());
      if (name && name !== code.toUpperCase()) return name;
    } catch {
      // Keep the ISO code when the runtime cannot expand it.
    }
    return code.toUpperCase();
  }
  return code;
}

/** Read Vercel geolocation headers from the signing request. */
export function tebNdaLocationFromHeaders(headers: {
  get(name: string): string | null;
}): TebNdaIpLocation {
  return {
    city: decodeHeaderValue(headers.get("x-vercel-ip-city")),
    region: decodeHeaderValue(headers.get("x-vercel-ip-country-region")),
    country: decodeHeaderValue(headers.get("x-vercel-ip-country")),
  };
}

export function tebNdaLocationHasValue(location: TebNdaIpLocation | null | undefined): boolean {
  return Boolean(location?.city || location?.region || location?.country);
}

/** City, region, country for admin display. Empty when nothing was captured. */
export function formatTebNdaLocation(location: TebNdaIpLocation | null | undefined): string {
  if (!location) return "";
  return [location.city, location.region, countryLabel(location.country)].filter(Boolean).join(", ");
}

export function tebNdaLocationStoragePath(signedAt: string, id: string): string {
  const day = signedAt.slice(0, 10);
  return `nda/${day}/${id}.location.json`;
}

export function tebNdaLocationPathFromRecord(recordPath: string | null | undefined): string | null {
  const path = recordPath?.trim() || "";
  if (!path.endsWith(".html")) return null;
  return `${path.slice(0, -5)}.location.json`;
}

export function parseTebNdaLocationJson(raw: string | null | undefined): TebNdaIpLocation | null {
  if (!raw?.trim()) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const location: TebNdaIpLocation = {
      city: typeof value.city === "string" ? decodeHeaderValue(value.city) : null,
      region: typeof value.region === "string" ? decodeHeaderValue(value.region) : null,
      country: typeof value.country === "string" ? decodeHeaderValue(value.country) : null,
    };
    return tebNdaLocationHasValue(location) ? location : null;
  } catch {
    return null;
  }
}

/** Read a location line from a stored HTML record written after this change. */
export function parseTebNdaLocationFromHtml(html: string | null | undefined): TebNdaIpLocation | null {
  if (!html) return null;
  const match = html.match(/IP location:?<\/(?:td|p|strong)>\s*(?:<td>)?([^<]+)/i);
  const label = match?.[1]?.trim() || "";
  if (!label || label === "-") return null;
  return { city: label, region: null, country: null };
}

export function serializeTebNdaLocation(location: TebNdaIpLocation): string {
  return JSON.stringify({
    city: location.city,
    region: location.region,
    country: location.country,
    source: "vercel",
  });
}

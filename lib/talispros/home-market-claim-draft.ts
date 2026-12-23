/**
 * Claim-page draft kept in localStorage so Register, then Back, restores
 * the visitor's Personalize form and built Mapsite preview.
 *
 * Nothing is saved on the server. Keys are per market, plus a latest pointer
 * so `/home-market` can reopen the same Claim after Back. Drafts expire
 * 24 hours after they were last saved, and stay after "Back to the map".
 */

import {
  HOME_MARKET_BROKERAGE_MAX,
  HOME_MARKET_FIRST_NAME_MAX,
  isHomeMarketAccountType,
  type HomeMarketAccountType,
} from "@/lib/talispros/home-market-flow";

export const HOME_MARKET_CLAIM_DRAFT_VERSION = 1;
export const HOME_MARKET_CLAIM_DRAFT_PREFIX = "talispros.homeMarket.claimDraft.v1:";
export const HOME_MARKET_CLAIM_DRAFT_LATEST_KEY = "talispros.homeMarket.claimDraft.v1.latest";
/** Keep stored photos inside a typical localStorage quota. */
export const HOME_MARKET_CLAIM_PHOTO_MAX_CHARS = 900_000;
/** Claim drafts last at least this long in the same browser. */
export const HOME_MARKET_CLAIM_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export type HomeMarketClaimStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type HomeMarketClaimPin = {
  streetAddress: string;
  latitude: string;
  longitude: string;
  manualPlacement: boolean;
  reverseGeocodedAddress: string;
  mapZoom: number;
  mlsUrl: string;
  brokerUrl: string;
  pinWriteup: string;
  futurePinColor: string | null;
  futurePinIcon: string | null;
  futurePinBorder: string | null;
  futurePinLabel: string | null;
  futurePinWhiteCenter: boolean;
  futurePinAnimated: boolean;
  futurePinCategoryBadge: string | null;
};

export type HomeMarketClaimDraft = {
  version: typeof HOME_MARKET_CLAIM_DRAFT_VERSION;
  marketId: string;
  place: string;
  firstName: string;
  accountType: HomeMarketAccountType | null;
  brokerage: string;
  photoUrl: string;
  pin: HomeMarketClaimPin;
  built: boolean;
  savedAt: number;
};

export function homeMarketClaimDraftKey(marketId: string): string {
  return `${HOME_MARKET_CLAIM_DRAFT_PREFIX}${marketId}`;
}

export function persistableHomeMarketPhotoUrl(photoUrl: string): string {
  const value = photoUrl.trim();
  if (!value.startsWith("data:image/")) return "";
  if (value.length > HOME_MARKET_CLAIM_PHOTO_MAX_CHARS) return "";
  return value;
}

function asString(value: unknown, max = 500): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function asNullableString(value: unknown, max = 80): string | null {
  if (value == null) return null;
  return typeof value === "string" ? value.slice(0, max) : null;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asZoom(value: unknown): number {
  const zoom = typeof value === "number" ? value : Number(value);
  return Number.isFinite(zoom) && zoom > 0 ? zoom : 9;
}

function parsePin(value: unknown): HomeMarketClaimPin | null {
  if (!value || typeof value !== "object") return null;
  const pin = value as Record<string, unknown>;
  const latitude = asString(pin.latitude, 32);
  const longitude = asString(pin.longitude, 32);
  if (!latitude || !longitude) return null;
  return {
    streetAddress: asString(pin.streetAddress, 240),
    latitude,
    longitude,
    manualPlacement: asBoolean(pin.manualPlacement, true),
    reverseGeocodedAddress: asString(pin.reverseGeocodedAddress, 240),
    mapZoom: asZoom(pin.mapZoom),
    mlsUrl: asString(pin.mlsUrl, 500),
    brokerUrl: asString(pin.brokerUrl, 500),
    pinWriteup: asString(pin.pinWriteup, 170),
    futurePinColor: asNullableString(pin.futurePinColor, 32),
    futurePinIcon: asNullableString(pin.futurePinIcon, 40),
    futurePinBorder: asNullableString(pin.futurePinBorder, 40),
    futurePinLabel: asNullableString(pin.futurePinLabel, 80),
    futurePinWhiteCenter: asBoolean(pin.futurePinWhiteCenter),
    futurePinAnimated: asBoolean(pin.futurePinAnimated),
    futurePinCategoryBadge: asNullableString(pin.futurePinCategoryBadge, 40),
  };
}

function asSavedAt(value: unknown): number | null {
  const savedAt = typeof value === "number" ? value : Number(value);
  return Number.isFinite(savedAt) && savedAt > 0 ? savedAt : null;
}

export function homeMarketClaimDraftExpired(savedAt: number, now = Date.now()): boolean {
  return now - savedAt > HOME_MARKET_CLAIM_DRAFT_TTL_MS;
}

export function parseHomeMarketClaimDraft(
  raw: string | null | undefined,
  now = Date.now(),
): HomeMarketClaimDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.version !== HOME_MARKET_CLAIM_DRAFT_VERSION) return null;
    const marketId = asString(parsed.marketId, 80).trim();
    if (!marketId) return null;
    const pin = parsePin(parsed.pin);
    if (!pin) return null;
    const savedAt = asSavedAt(parsed.savedAt);
    if (savedAt == null || homeMarketClaimDraftExpired(savedAt, now)) return null;
    const accountRaw = parsed.accountType;
    const accountType =
      accountRaw == null || accountRaw === ""
        ? null
        : typeof accountRaw === "string" && isHomeMarketAccountType(accountRaw)
          ? accountRaw
          : null;
    if (accountRaw != null && accountRaw !== "" && !accountType) return null;
    return {
      version: HOME_MARKET_CLAIM_DRAFT_VERSION,
      marketId,
      place: asString(parsed.place, 240),
      firstName: asString(parsed.firstName, HOME_MARKET_FIRST_NAME_MAX),
      accountType,
      brokerage: asString(parsed.brokerage, HOME_MARKET_BROKERAGE_MAX),
      photoUrl: persistableHomeMarketPhotoUrl(asString(parsed.photoUrl, HOME_MARKET_CLAIM_PHOTO_MAX_CHARS + 1)),
      pin,
      built: asBoolean(parsed.built),
      savedAt,
    };
  } catch {
    return null;
  }
}

const claimDraftListeners = new Set<() => void>();
const draftSnapshots = new Map<string, { raw: string; draft: HomeMarketClaimDraft | null }>();
let latestSnapshotRaw = "";
let latestSnapshotDraft: HomeMarketClaimDraft | null = null;

function emitHomeMarketClaimDraft(): void {
  for (const listener of claimDraftListeners) listener();
}

export function subscribeHomeMarketClaimDraft(listener: () => void): () => void {
  claimDraftListeners.add(listener);
  return () => {
    claimDraftListeners.delete(listener);
  };
}

function readStorage(): HomeMarketClaimStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(storage: HomeMarketClaimStorage | null, key: string): string {
  if (!storage) return "";
  try {
    return storage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

/** Stable client snapshot for useSyncExternalStore. */
export function getHomeMarketClaimDraftSnapshot(marketId: string): HomeMarketClaimDraft | null {
  const raw = readRaw(readStorage(), homeMarketClaimDraftKey(marketId));
  const cached = draftSnapshots.get(marketId);
  if (cached && cached.raw === raw) return cached.draft;
  const parsed = parseHomeMarketClaimDraft(raw);
  const draft = parsed?.marketId === marketId ? parsed : null;
  draftSnapshots.set(marketId, { raw, draft });
  return draft;
}

/** Stable latest-draft snapshot for useSyncExternalStore. */
export function getLatestHomeMarketClaimDraftSnapshot(): HomeMarketClaimDraft | null {
  const storage = readStorage();
  const latestId = readRaw(storage, HOME_MARKET_CLAIM_DRAFT_LATEST_KEY).trim();
  const raw = latestId ? `${latestId}\n${readRaw(storage, homeMarketClaimDraftKey(latestId))}` : "";
  if (raw === latestSnapshotRaw) return latestSnapshotDraft;
  latestSnapshotRaw = raw;
  latestSnapshotDraft = latestId ? readHomeMarketClaimDraft(latestId, storage) : null;
  return latestSnapshotDraft;
}

export function readHomeMarketClaimDraft(
  marketId: string,
  storage: HomeMarketClaimStorage | null = readStorage(),
): HomeMarketClaimDraft | null {
  if (!storage || !marketId.trim()) return null;
  try {
    const draft = parseHomeMarketClaimDraft(storage.getItem(homeMarketClaimDraftKey(marketId)));
    return draft?.marketId === marketId ? draft : null;
  } catch {
    return null;
  }
}

export function readLatestHomeMarketClaimDraft(
  storage: HomeMarketClaimStorage | null = readStorage(),
): HomeMarketClaimDraft | null {
  if (!storage) return null;
  try {
    const latestId = storage.getItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY)?.trim() ?? "";
    if (!latestId) return null;
    return readHomeMarketClaimDraft(latestId, storage);
  } catch {
    return null;
  }
}

export function writeHomeMarketClaimDraft(
  draft: Omit<HomeMarketClaimDraft, "version" | "savedAt">,
  storage: HomeMarketClaimStorage | null = readStorage(),
  now = Date.now(),
): void {
  if (!storage || !draft.marketId.trim()) return;
  const payload: HomeMarketClaimDraft = {
    version: HOME_MARKET_CLAIM_DRAFT_VERSION,
    marketId: draft.marketId.trim(),
    place: draft.place,
    firstName: draft.firstName.slice(0, HOME_MARKET_FIRST_NAME_MAX),
    accountType: draft.accountType,
    brokerage: draft.brokerage.slice(0, HOME_MARKET_BROKERAGE_MAX),
    photoUrl: persistableHomeMarketPhotoUrl(draft.photoUrl),
    pin: draft.pin,
    built: draft.built,
    savedAt: now,
  };
  try {
    const key = homeMarketClaimDraftKey(payload.marketId);
    const previous = parseHomeMarketClaimDraft(storage.getItem(key), now);
    if (
      previous &&
      previous.marketId === payload.marketId &&
      previous.place === payload.place &&
      previous.firstName === payload.firstName &&
      previous.accountType === payload.accountType &&
      previous.brokerage === payload.brokerage &&
      previous.photoUrl === payload.photoUrl &&
      previous.built === payload.built &&
      JSON.stringify(previous.pin) === JSON.stringify(payload.pin) &&
      storage.getItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY) === payload.marketId
    ) {
      return;
    }
    storage.setItem(key, JSON.stringify(payload));
    storage.setItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY, payload.marketId);
    emitHomeMarketClaimDraft();
  } catch {
    // Local storage may be unavailable or full in strict privacy modes.
  }
}

export function clearHomeMarketClaimDraft(
  marketId?: string | null,
  storage: HomeMarketClaimStorage | null = readStorage(),
): void {
  if (!storage) return;
  try {
    const latestId = storage.getItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY)?.trim() ?? "";
    const id = (marketId ?? latestId).trim();
    if (id) storage.removeItem(homeMarketClaimDraftKey(id));
    if (!marketId || latestId === id) storage.removeItem(HOME_MARKET_CLAIM_DRAFT_LATEST_KEY);
    emitHomeMarketClaimDraft();
  } catch {
    // Local storage may be unavailable in strict privacy modes.
  }
}

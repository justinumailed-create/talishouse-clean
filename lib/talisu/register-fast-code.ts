/**
 * Register page FAST Code entry (Arun and Ralf, Dec 7). A visitor's name
 * gives the initials (Nicole Schindler: ns); the first FAST Code is ns01.
 * When it is not free, the next free codes are offered (ns02, ns03, ...).
 *
 * Uses the same initials and sequence rules as every other FAST Code flow
 * (services/fast-code.service.ts), so the first suggestion is always the
 * code generateFastCode would issue for that name.
 */
import {
  formatFastCode,
  getNextFastCodeSequence,
} from "@/services/fast-code.service";
import {
  extractInitials,
  validateAndNormalizeFastCodeInput,
} from "@/validators/fast-code.validator";

/** How many free FAST Codes are offered at once. */
export const REGISTER_FAST_CODE_SUGGESTIONS = 3;

const MAX_SEQUENCE = 99;

export type RegisterFastCodeName = {
  firstName: string;
  middleName?: string | null;
  lastName: string;
};

export type FastCodeAvailability = {
  /** The name's first FAST Code (initials + 01), lowercase. */
  requested: string;
  /** True when the first FAST Code is free and issuable. */
  available: boolean;
  /** Free FAST Codes to choose from, lowercase, best first. */
  options: string[];
};

/** Initials for a name (2 or 3 letters). Throws FastCodeValidationError on a bad name. */
export function registerFastCodePrefix(name: RegisterFastCodeName): string {
  const normalized = validateAndNormalizeFastCodeInput({
    firstName: name.firstName,
    middleName: name.middleName ?? null,
    lastName: name.lastName,
  });
  const prefix = extractInitials(normalized).replace(/[^a-z]/g, "");
  if (!/^[a-z]{2,3}$/.test(prefix)) {
    throw new Error("Unable to derive FAST Code initials from name");
  }
  return prefix;
}

/**
 * Is the name's first code free, and which codes can be offered.
 * Options continue after the highest issued sequence, like generateFastCode,
 * so a freed gap is never handed out again.
 */
export function fastCodeAvailability(
  prefix: string,
  existingCodes: readonly string[],
  count: number = REGISTER_FAST_CODE_SUGGESTIONS,
): FastCodeAvailability {
  const p = prefix.trim().toLowerCase();
  const requested = formatFastCode(p, 1);
  let next: number;
  try {
    next = getNextFastCodeSequence(p, [...existingCodes]);
  } catch {
    return { requested, available: false, options: [] };
  }
  const options: string[] = [];
  for (let seq = next; seq <= MAX_SEQUENCE && options.length < count; seq += 1) {
    options.push(formatFastCode(p, seq));
  }
  return { requested, available: next === 1, options };
}

/** FAST Codes are shown in capitals (NS01); stored lowercase (ns01). */
export function displayRegisterFastCode(code: string): string {
  return code.trim().toUpperCase();
}

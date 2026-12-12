"use server";

import { cookies, headers } from "next/headers";
import { getLocale } from "@/lib/i18n/server";
import { findClaimedMapSite } from "@/lib/talisu/pmc-gate";
import {
  CONTRACT_AGENT_COOKIE,
  getContractAgentById,
  getSignedContractForFastCode,
  getLatestSignedContractForAgentCode,
  recordServiceAgreementSignature,
  redeemAgentContractCode,
  signCookieValue,
  verifyCookieValue,
} from "@/lib/talispros/mapsite-contract-service";
import {
  PMC_PATHS,
  contractFieldsText,
  normalizeFastCodeParam,
  pmcHref,
  validateContractSignature,
  type ContractSignatureInput,
} from "@/lib/talispros/mapsite-contract";
import {
  SERVICE_AGREEMENT_NOT_A_BROKERAGE,
  SERVICE_AGREEMENT_VERSION,
  serviceAgreementPlainText,
} from "@/lib/talisu/pmc-legal";

async function requestMeta() {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || null;
  return { ip, userAgent: h.get("user-agent") };
}

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/** How long one signing session's unlock token stays valid (server-side cap). */
const CONTRACT_SIGN_SESSION_MAX_AGE = 60 * 60 * 4; // 4 hours
const SIGN_SESSION_SCOPE = "sign-session";
// Same values as lib/talisu/register-entry.ts (not imported: that module is server-only).
const REGISTER_ENTRY_COOKIE = "talisu_reg_entry";
const REGISTER_ENTRY_COOKIE_SCOPE = "reg-entry";
const REGISTER_ENTRY_COOKIE_MAX_AGE = 60 * 60 * 12;

/**
 * Client enters their agent's permanent code → Contract unlocks for THIS page
 * visit only (Arun, Dec 13). No cookie is set: the signed token is returned to
 * the page and kept in memory, so a reload, a new tab or a new visit asks for
 * the code again. Any older 12 h unlock cookie is cleared.
 */
export async function unlockPmcContractAction(input: {
  code: string;
  fastCode?: string | null;
}): Promise<
  | { ok: true; agentName: string; token: string; signed: SignedForSession | null }
  | { ok: false; error: "badCode" | "tooMany" | "notReady" }
> {
  const meta = await requestMeta();
  const result = await redeemAgentContractCode({
    code: input.code,
    fastCode: normalizeFastCodeParam(input.fastCode),
    ...meta,
  });
  if ("error" in result) return { ok: false, error: result.error };
  (await cookies()).delete(CONTRACT_AGENT_COOKIE);
  const claimed = await findClaimedMapSite(normalizeFastCodeParam(input.fastCode));
  return {
    ok: true,
    agentName: result.agent.name,
    token: signCookieValue(SIGN_SESSION_SCOPE, result.agent.id, CONTRACT_SIGN_SESSION_MAX_AGE),
    signed: await findSignedForSession(result.agent, claimed?.fastCode ?? null),
  };
}

export async function clearPmcContractAgentAction(): Promise<void> {
  (await cookies()).delete(CONTRACT_AGENT_COOKIE);
}

export type SignedForSession = {
  signerName: string;
  fastCode: string | null;
  signedAt: string;
};

/**
 * Read-only lookup of an existing signature for this signing session
 * (Arun, Dec 13: signed status is not a browser thing).
 * With a claimed Mapsite FAST Code: the latest Service Agreement signed for
 * that FAST Code. Without one: the latest signature recorded with this
 * agent's code (agent_code).
 */
async function findSignedForSession(
  agent: { id: string; code: string },
  fastCode: string | null,
): Promise<SignedForSession | null> {
  const row = fastCode
    ? await getSignedContractForFastCode(fastCode)
    : await getLatestSignedContractForAgentCode(agent.code);
  return row ? { signerName: row.signerName, fastCode: row.fastCode, signedAt: row.signedAt } : null;
}

/** Agent for this signing session, from the in-memory token the page sends back. */
async function readSessionAgent(token: string | null | undefined) {
  const id = verifyCookieValue(SIGN_SESSION_SCOPE, token);
  return id ? getContractAgentById(id) : null;
}

/** @deprecated The unlock cookie no longer opens the Contract page. */
export async function readUnlockedContractAgent() {
  const id = verifyCookieValue("agent", (await cookies()).get(CONTRACT_AGENT_COOKIE)?.value);
  return id ? getContractAgentById(id) : null;
}


/** Sign the Service Agreement → attribute to the agent → go to Register (Aisha). */
export async function signPmcContractAction(
  input: ContractSignatureInput & { unlockToken?: string | null },
): Promise<{ ok: true; href: string } | { ok: false; error: string }> {
  const invalid = validateContractSignature(input);
  if (invalid) return { ok: false, error: invalid };

  // FAST Code is derived, never asked for. When the page passes the visitor's
  // claimed Mapsite it is verified and attached; a code that is not a claimed
  // (non-demo) Mapsite is still refused; with none, the agreement is recorded
  // against the agent only.
  const requestedFastCode = normalizeFastCodeParam(input.fastCode);
  const claimed = requestedFastCode ? await findClaimedMapSite(requestedFastCode) : null;
  if (requestedFastCode && !claimed) return { ok: false, error: "needFastCode" };
  const fastCode: string | null = claimed?.fastCode ?? null;
  const mapsiteId: string | null = claimed?.id ?? null;
  // Every signing records its own signature (insert only; existing records
  // are never changed).
  const email = input.signerEmail?.trim() || null;
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, error: "badEmail" };
  }
  const agent = await readSessionAgent(input.unlockToken);
  if (!agent) return { ok: false, error: "locked" };
  const meta = await requestMeta();
  const filled = contractFieldsText(input.fields);
  const result = await recordServiceAgreementSignature({
    mapsiteId,
    fastCode,
    agent,
    signerName: input.signerName.trim(),
    signerBusiness: input.signerBusiness?.trim().slice(0, 200) || null,
    signerEmail: email,
    signatureType: input.signatureType,
    signatureText: input.signatureType === "typed" ? input.signatureText?.trim() || null : null,
    signatureImage: input.signatureType === "drawn" ? input.signatureImage ?? null : null,
    contractText: [
      serviceAgreementPlainText(),
      "",
      ...(filled ? [filled, ""] : []),
      `Acknowledgement: ${SERVICE_AGREEMENT_NOT_A_BROKERAGE}`,
      `Agreement version: ${SERVICE_AGREEMENT_VERSION}`,
    ].join("\n"),
    locale: await getLocale(),
    ...meta,
  });
  if ("error" in result) return { ok: false, error: result.error };
  const jar = await cookies();
  jar.delete(CONTRACT_AGENT_COOKIE);
  // The contract unlock used to double as the Register entry. Keep that flow
  // working for the signer who just signed, without reopening the Contract.
  jar.set(
    REGISTER_ENTRY_COOKIE,
    signCookieValue(REGISTER_ENTRY_COOKIE_SCOPE, agent.id, REGISTER_ENTRY_COOKIE_MAX_AGE),
    cookieOpts(REGISTER_ENTRY_COOKIE_MAX_AGE),
  );
  return { ok: true, href: pmcHref(PMC_PATHS.register, { fastCode }) };
}

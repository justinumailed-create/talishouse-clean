"use server";

import { cookies, headers } from "next/headers";
import { getLocale } from "@/lib/i18n/server";
import { findClaimedMapSite } from "@/lib/talisu/pmc-gate";
import {
  CONTRACT_AGENT_COOKIE,
  CONTRACT_AGENT_COOKIE_MAX_AGE,
  CONTRACT_SIGNED_COOKIE,
  CONTRACT_SIGNED_COOKIE_MAX_AGE,
  getContractAgentById,
  getSignedContractById,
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

/** Client enters their agent's permanent code → Contract unlocks (12 h). */
export async function unlockPmcContractAction(input: {
  code: string;
  fastCode?: string | null;
}): Promise<{ ok: true; agentName: string } | { ok: false; error: "badCode" | "tooMany" | "notReady" }> {
  const meta = await requestMeta();
  const result = await redeemAgentContractCode({
    code: input.code,
    fastCode: normalizeFastCodeParam(input.fastCode),
    ...meta,
  });
  if ("error" in result) return { ok: false, error: result.error };
  (await cookies()).set(
    CONTRACT_AGENT_COOKIE,
    signCookieValue("agent", result.agent.id, CONTRACT_AGENT_COOKIE_MAX_AGE),
    cookieOpts(CONTRACT_AGENT_COOKIE_MAX_AGE),
  );
  return { ok: true, agentName: result.agent.name };
}

export async function clearPmcContractAgentAction(): Promise<void> {
  (await cookies()).delete(CONTRACT_AGENT_COOKIE);
}

export async function readUnlockedContractAgent() {
  const id = verifyCookieValue("agent", (await cookies()).get(CONTRACT_AGENT_COOKIE)?.value);
  return id ? getContractAgentById(id) : null;
}

export async function readSignedContractId(): Promise<string | null> {
  return verifyCookieValue("signed", (await cookies()).get(CONTRACT_SIGNED_COOKIE)?.value);
}

/** Sign the Service Agreement → attribute to the agent → go to Register (Aisha). */
export async function signPmcContractAction(
  input: ContractSignatureInput,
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
  // Already signed by THIS browser for this FAST Code → just continue. Another
  // visitor's signature on file never blocks or stands in for this signer:
  // they record their own (insert only; existing records are never changed).
  const ownId = await readSignedContractId();
  const own = ownId ? await getSignedContractById(ownId) : null;
  if (fastCode && own && own.fastCode?.toLowerCase() === fastCode.toLowerCase()) {
    return { ok: true, href: pmcHref(PMC_PATHS.register, { fastCode }) };
  }
  const email = input.signerEmail?.trim() || null;
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, error: "badEmail" };
  }
  const agent = await readUnlockedContractAgent();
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
  jar.set(
    CONTRACT_SIGNED_COOKIE,
    signCookieValue("signed", result.id, CONTRACT_SIGNED_COOKIE_MAX_AGE),
    cookieOpts(CONTRACT_SIGNED_COOKIE_MAX_AGE),
  );
  return { ok: true, href: pmcHref(PMC_PATHS.register, { fastCode }) };
}

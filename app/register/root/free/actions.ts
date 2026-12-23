"use server";

import { randomUUID } from "node:crypto";
import { createAccount } from "@/lib/account-service";
import { finalizeRegistrationClientAccess } from "@/lib/client-analytics-auth";
import { createMapSiteFromAccount } from "@/lib/mapsite-service";
import { generateRegistrationNumber } from "@/lib/registration-number";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { hasCheckoutAccess } from "@/lib/talisu/register-entry";
import {
  isRegisterTestingOfferAccount,
  isRegisterTestingOfferActive,
  mapsiteAccountTypeForOffer,
  planTypeForOfferAccount,
  REGISTER_TESTING_OFFER_PROVIDER,
  registerTestingOfferOrderKey,
  userRoleForOfferAccount,
  type RegisterTestingOfferAccount,
} from "@/lib/talisu/register-testing-offer";
import {
  isValidRootAccount,
  normalizeRootAccountInput,
} from "@/lib/talisu/register-plan";
import { createUser, updateUserFastCode } from "@/lib/user-service";

export type RegisterTestingOfferError =
  | "closed"
  | "locked"
  | "account"
  | "name"
  | "email"
  | "rootAccount"
  | "rootNotFound"
  | "emailTaken"
  | "unavailable"
  | "failed";

export type RegisterTestingOfferResult =
  | { ok: true; redirectUrl: string; fastCode: string }
  | { ok: false; error: RegisterTestingOfferError };

export type RegisterTestingOfferInput = {
  account?: string | null;
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  rootAccount?: string | null;
};

const NAME_SHAPE = /^[\p{L}][\p{L}\s'-]{0,79}$/u;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanName(value: string | null | undefined): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

async function rootAccountExists(code: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from("mapsites")
    .select("id")
    .or(`fast_code.eq.${code},slug.eq.${code}`)
    .limit(1);
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

async function emailAlreadyRegistered(email: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data: account } = await supabase
    .from("accounts")
    .select("id")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();
  if (account?.id) return true;
  const { data: mapsite } = await supabase
    .from("mapsites")
    .select("id")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();
  return Boolean(mapsite?.id);
}

/**
 * Free testing-offer registration. Reuses the same account, FAST Code and
 * Mapsite creation as paid Root registration, then returns through /app
 * the way SamCart checkout does. The server refuses the write after the
 * offer end time.
 */
export async function completeRegisterTestingOfferAction(
  input: RegisterTestingOfferInput,
): Promise<RegisterTestingOfferResult> {
  if (!(await hasCheckoutAccess())) return { ok: false, error: "locked" };
  if (!isRegisterTestingOfferActive()) return { ok: false, error: "closed" };

  const accountRaw = String(input?.account ?? "").trim().toLowerCase();
  if (!isRegisterTestingOfferAccount(accountRaw)) {
    return { ok: false, error: "account" };
  }
  const account: RegisterTestingOfferAccount = accountRaw;

  const firstName = cleanName(input?.firstName);
  const middleName = cleanName(input?.middleName) || null;
  const lastName = cleanName(input?.lastName);
  if (!NAME_SHAPE.test(firstName) || !NAME_SHAPE.test(lastName)) {
    return { ok: false, error: "name" };
  }
  if (middleName && !NAME_SHAPE.test(middleName)) {
    return { ok: false, error: "name" };
  }

  const email = String(input?.email ?? "").trim().toLowerCase();
  if (!EMAIL_SHAPE.test(email)) return { ok: false, error: "email" };

  const phone = String(input?.phone ?? "").trim() || null;
  const rootAccount = normalizeRootAccountInput(input?.rootAccount ?? "");
  if (account === "derivative") {
    if (!rootAccount || !isValidRootAccount(rootAccount)) {
      return { ok: false, error: "rootAccount" };
    }
  }

  if (!isSupabaseAdminConfigured()) return { ok: false, error: "unavailable" };

  try {
    if (account === "derivative" && !(await rootAccountExists(rootAccount))) {
      return { ok: false, error: "rootNotFound" };
    }
    if (await emailAlreadyRegistered(email)) {
      return { ok: false, error: "emailTaken" };
    }

    const user = await createUser({
      firstName,
      lastName,
      email,
      phone,
      role: userRoleForOfferAccount(account),
    });

    const created = await createAccount({
      firstName,
      middleName,
      lastName,
      email,
      userId: user.id,
      accountType: mapsiteAccountTypeForOffer(account),
    });

    await updateUserFastCode(user.id, created.fastCode);

    const mapsite = await createMapSiteFromAccount(created, {
      phone,
      accountType: mapsiteAccountTypeForOffer(account),
    });

    const supabase = getSupabaseAdmin();
    await supabase
      .from("mapsites")
      .update({ status: "active", interest_form_enabled: true })
      .eq("id", mapsite.id);

    const orderKey = registerTestingOfferOrderKey(randomUUID());
    const { error: paymentError } = await supabase.from("talispros_payments").insert({
      email,
      plan_type: planTypeForOfferAccount(account),
      paypal_order_id: orderKey,
      payment_provider: REGISTER_TESTING_OFFER_PROVIDER,
      payment_status: "completed",
      mapsite_id: mapsite.id,
      fast_code: created.fastCode,
    });
    if (paymentError) {
      console.warn("[register/testing-offer] payment mark failed:", paymentError.message);
    }

    const { data: existingNumbers } = await supabase
      .from("registrations")
      .select("registration_number");
    const registrationNumber = generateRegistrationNumber(
      (existingNumbers || []).map((row) => row.registration_number),
    );
    const { error: registrationError } = await supabase.from("registrations").insert({
      email,
      account_type: mapsiteAccountTypeForOffer(account),
      fast_code: created.fastCode,
      amount_paid: 0,
      monthly_subscription: 0,
      registration_number: registrationNumber,
      paypal_order_id: orderKey,
      status: "active",
    });
    if (registrationError) {
      console.warn(
        "[register/testing-offer] registration mark failed:",
        registrationError.message,
      );
    }

    await finalizeRegistrationClientAccess(email, created.fastCode);

    const params = new URLSearchParams({
      orderid: orderKey,
      email,
      fastCode: created.fastCode,
    });
    return {
      ok: true,
      fastCode: created.fastCode,
      redirectUrl: `/app?${params.toString()}`,
    };
  } catch (error) {
    console.error("[register/testing-offer] Registration failed:", error);
    return { ok: false, error: "failed" };
  }
}

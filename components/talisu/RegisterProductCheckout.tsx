import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import RegisterCheckoutAlign from "@/components/talisu/RegisterCheckoutAlign";
import SamCartWebCheckout from "@/components/talisu/SamCartWebCheckout";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import { getLocale } from "@/lib/i18n/server";
import { PMC_PATHS } from "@/lib/talispros/mapsite-contract";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { hasCheckoutAccess } from "@/lib/talisu/register-entry";
import {
  isPublicPinTebCheckout,
  isRegisterCheckoutId,
  type RegisterCheckoutId,
} from "@/lib/talisu/register-checkout";
import {
  registerCheckoutProduct,
  SAMCART_CHECKOUT_SUBDOMAIN,
} from "@/lib/talisu/register-checkout.server";
import {
  displayRegisterCode,
  parseRegisterPlan,
  registerPlanForCheckout,
  REGISTER_DERIVATIVE_LEVEL,
  REGISTER_EXISTING_LEVEL,
  REGISTER_PIN_PATH,
  REGISTER_PLAN_COOKIE,
} from "@/lib/talisu/register-plan";

/**
 * Product checkout: Aisha's portrait at about 25%, SamCart at about 75%.
 * PIN and TEB embed the shared tebpin checkout with no registration-code gate.
 * Other products return the official sc-checkout element only after that gate.
 */
export default async function RegisterProductCheckout({
  product,
}: {
  product: RegisterCheckoutId;
}) {
  if (!isRegisterCheckoutId(product)) notFound();
  // PIN and TEB share the public tebpin checkout (Ralf, Dec 20). Other
  // products still open only after the registration-code gate.
  if (!isPublicPinTebCheckout(product) && !(await hasCheckoutAccess())) {
    redirect(`/register?locked=code&product=${product}`);
  }
  const samcartProduct = registerCheckoutProduct(product);
  if (!samcartProduct) notFound();

  const copy = getDictionary(await getLocale()).talisu.register;
  const checkout = copy.actions.checkouts.find((item) => item.id === product);
  const sidebar = checkout && "sidebar" in checkout ? checkout.sidebar : [];
  const directoryLabel =
    checkout && "directoryLabel" in checkout ? checkout.directoryLabel.trim() : "";

  // Register PIN form (Ralf, Dec 8): the level, FAST Code and Root Account
  // chosen on /register, carried in a browser cookie (no database write).
  const plan = registerPlanForCheckout(
    parseRegisterPlan((await cookies()).get(REGISTER_PLAN_COOKIE)?.value),
    product,
  );
  const planCopy = copy.pinForm.plan;
  const planIsExisting = plan?.level === REGISTER_EXISTING_LEVEL;
  const planLevel = plan
    ? (copy.actions.checkouts.find((item) => item.id === plan.level)?.label ?? plan.level)
    : "";
  const planIsPinStep = product === "pin";

  return (
    <div
      className="talis-working-bg min-h-[calc(100dvh-7.5rem)] bg-[#f6f3ee] text-neutral-950"
      data-testid={`register-checkout-${product}`}
    >
      <RegisterCheckoutAlign />
      <div
        className="register-checkout-grid mx-auto grid w-full max-w-[1600px] grid-cols-1 bg-[#f6f3ee] lg:grid-cols-4 lg:items-start"
        data-testid="register-checkout-grid"
      >
        <aside
          className="register-checkout-aside flex flex-col bg-[#f6f3ee] lg:col-span-1"
          data-testid="register-checkout-aside"
        >
          <div className="relative h-[180px] shrink-0 sm:h-[200px] lg:h-[220px]">
            <Image
              src={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
              alt={copy.leaderLine}
              fill
              priority
              sizes="(min-width: 1024px) 25vw, 100vw"
              className="object-cover"
              style={{ objectPosition: "center 20%" }}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-4 pt-14 text-white">
              <div className="text-[18px] font-semibold leading-tight">{copy.leaderLine}</div>
            </div>
          </div>
          {plan ? (
            <div
              className="mx-4 mt-4 rounded-xl border border-[#046BD9]/25 bg-[#EAF3FF] px-3.5 py-3 text-[14px] leading-snug text-neutral-800 sm:mx-5"
              data-testid="register-checkout-plan"
              data-step={planIsPinStep ? "pin" : "account"}
              data-fast-code={plan.fastCode}
            >
              <div className="font-semibold text-neutral-950">
                {planIsPinStep ? planCopy.pinStep : planCopy.accountStep}
              </div>
              <div className="mt-1.5">{fmt(planCopy.fastCode, { code: displayRegisterCode(plan.fastCode) })}</div>
              {planIsExisting ? null : <div>{fmt(planCopy.level, { level: planLevel })}</div>}
              {plan.rootAccount ? (
                <div>{fmt(planCopy.rootAccount, { code: displayRegisterCode(plan.rootAccount) })}</div>
              ) : null}
              <div className="mt-1.5 text-neutral-700">
                {planIsExisting
                  ? planCopy.existingPin
                  : plan.level === REGISTER_DERIVATIVE_LEVEL
                    ? planCopy.derivativePins
                    : planCopy.onePin}
              </div>
              {planIsPinStep ? null : (
                <>
                  <div className="mt-1.5 text-neutral-700">{planCopy.next}</div>
                  <Link
                    href={REGISTER_PIN_PATH}
                    data-testid="register-checkout-plan-pin"
                    className="mt-2.5 inline-flex min-h-10 items-center justify-center rounded-full bg-[#046BD9] px-4 text-[14px] font-semibold text-white no-underline hover:bg-[#0358b3]"
                  >
                    {planCopy.continuePin}
                  </Link>
                </>
              )}
            </div>
          ) : null}
          {sidebar.length ? (
            <div
              className="space-y-3 px-4 py-4 text-[15px] leading-[1.45] text-neutral-800 sm:px-5 sm:py-5"
              data-testid={`register-checkout-sidebar-${product}`}
            >
              {sidebar.map((block, index) =>
                "items" in block ? (
                  <ul key={index} className="m-0 list-disc space-y-1 pl-5">
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <div key={index}>{block.text}</div>
                ),
              )}
              {directoryLabel ? (
                <Link
                  href={PMC_PATHS.mediaDirectory}
                  data-testid="register-checkout-directory"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-neutral-950 px-4 text-[14px] font-semibold text-white no-underline hover:bg-neutral-800"
                >
                  {directoryLabel}
                </Link>
              ) : null}
            </div>
          ) : null}
        </aside>
        <div className="min-w-0 w-full px-3 py-4 sm:px-5 lg:col-span-3 lg:py-6">
          <SamCartWebCheckout product={samcartProduct} subdomain={SAMCART_CHECKOUT_SUBDOMAIN} />
        </div>
      </div>
    </div>
  );
}

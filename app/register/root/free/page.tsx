import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import RegisterTestingOfferCountdown from "@/components/talisu/RegisterTestingOfferCountdown";
import RegisterTestingOfferForm from "@/components/talisu/RegisterTestingOfferForm";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE } from "@/lib/talispros/market-pages";
import { hasCheckoutAccess } from "@/lib/talisu/register-entry";
import {
  isRegisterTestingOfferAccount,
  registerTestingOfferWindow,
} from "@/lib/talisu/register-testing-offer";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/register/root");
}

export default async function RegisterTestingOfferFreePage({
  searchParams,
}: {
  searchParams?: Promise<{ account?: string | string[] }>;
}) {
  if (!(await hasCheckoutAccess())) {
    redirect("/register?locked=code&product=root");
  }
  const window = registerTestingOfferWindow();
  if (!window.active) redirect("/register/root");

  const raw = (await searchParams)?.account;
  const account = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() ?? "";
  if (!isRegisterTestingOfferAccount(account)) notFound();

  const copy = getDictionary(await getLocale()).talisu.register;
  const offer = copy.testingOffer;
  const serverNow = Date.now();

  return (
    <div
      className="talis-working-bg min-h-[calc(100dvh-7.5rem)] bg-[#f6f3ee] text-neutral-950"
      data-testid="register-testing-offer-page"
    >
      <div className="register-checkout-grid mx-auto grid w-full max-w-[1600px] grid-cols-1 bg-[#f6f3ee] lg:grid-cols-4 lg:items-start">
        <aside className="register-checkout-aside flex flex-col bg-[#f6f3ee] lg:col-span-1">
          <div className="relative h-[200px] shrink-0 sm:h-[220px] lg:h-[240px]">
            <Image
              src={MAPSITE_MARKET_PARTNER_FALLBACK_IMAGE}
              alt={copy.leaderLine}
              fill
              priority
              sizes="(min-width: 1024px) 25vw, 100vw"
              className="object-cover"
              style={{ objectPosition: "center 18%" }}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-4 pt-14 text-white">
              <div className="text-[18px] font-semibold leading-tight">{copy.leaderLine}</div>
            </div>
          </div>
        </aside>
        <div className="min-w-0 w-full px-3 py-4 sm:px-5 lg:col-span-3 lg:py-6">
          <div className="mb-4 rounded-xl border border-[#046BD9]/25 bg-[#EAF3FF] px-4 py-4">
            <div className="text-[18px] font-semibold text-neutral-950">{offer.title}</div>
            <RegisterTestingOfferCountdown
              endsAt={window.endsAt}
              serverNow={serverNow}
              label={offer.countdownLabel}
              hoursLabel={offer.hours}
              minutesLabel={offer.minutes}
              secondsLabel={offer.seconds}
            />
          </div>
          <RegisterTestingOfferForm account={account} />
          <Link
            href="/register/root"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-white px-4 text-[14px] font-semibold text-neutral-900 no-underline tsplits-btn tsplits-btn-white"
          >
            {offer.back}
          </Link>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import RegisterTestingOfferCountdown from "@/components/talisu/RegisterTestingOfferCountdown";
import {
  REGISTER_TESTING_OFFER_ACCOUNTS,
  registerTestingOfferFreePath,
  type RegisterTestingOfferAccount,
} from "@/lib/talisu/register-testing-offer";

export type RegisterTestingOfferCopy = {
  title: string;
  body: string;
  countdownLabel: string;
  hours: string;
  minutes: string;
  seconds: string;
  choose: string;
  accounts: Record<RegisterTestingOfferAccount, string>;
};

export default function RegisterTestingOfferPanel({
  copy,
  endsAt,
  serverNow,
}: {
  copy: RegisterTestingOfferCopy;
  endsAt: number;
  serverNow: number;
}) {
  return (
    <section
      className="mb-4 rounded-xl border border-[#046BD9]/25 bg-[#EAF3FF] px-4 py-4 text-neutral-900 sm:px-5"
      data-testid="register-testing-offer"
    >
      <h2 className="m-0 text-[22px] font-semibold leading-tight text-neutral-950">
        {copy.title}
      </h2>
      <p className="mt-2 mb-0 text-[15px] leading-snug text-neutral-800">{copy.body}</p>
      <RegisterTestingOfferCountdown
        endsAt={endsAt}
        serverNow={serverNow}
        label={copy.countdownLabel}
        hoursLabel={copy.hours}
        minutesLabel={copy.minutes}
        secondsLabel={copy.seconds}
      />
      <div className="mt-4 text-[14px] font-semibold text-neutral-950">{copy.choose}</div>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {REGISTER_TESTING_OFFER_ACCOUNTS.map((account) => (
          <Link
            key={account}
            href={registerTestingOfferFreePath(account)}
            data-testid={`register-testing-offer-${account}`}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#046BD9] px-4 text-center text-[14px] font-semibold text-white no-underline hover:bg-[#0358b3] tsplits-btn tsplits-btn-blue"
          >
            {copy.accounts[account]}
          </Link>
        ))}
      </div>
    </section>
  );
}

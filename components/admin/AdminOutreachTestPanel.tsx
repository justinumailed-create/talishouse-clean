"use client";

import { useState, useTransition } from "react";
import { sendOutreachTestAction } from "@/app/admin/email/actions";
import type { InboundEmailCopy } from "@/lib/inbound-email-copy";
import { streetFromListingAddress } from "@/lib/outreach/nice-listing";
import { cardClass } from "@/components/admin/ui";

const primaryBtn =
  "inline-flex h-10 items-center justify-center rounded-md bg-[#046bd9] px-4 text-sm font-semibold text-white hover:bg-[#0358b3] disabled:cursor-not-allowed disabled:opacity-50 tsplits-btn tsplits-btn-blue";
const fieldClass =
  "h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none focus:border-[#046bd9] focus:ring-2 focus:ring-[#046bd9]/20";

function errorCopy(code: string, copy: InboundEmailCopy): string {
  if (code === "missing_first_name") return copy.sendTestNeedFirstName;
  if (code === "missing_listing_address") return copy.sendTestNeedAddress;
  if (code === "missing_street_for_subject") return copy.sendTestNeedStreet;
  if (code === "recipient_not_allowed") return copy.sendTestRecipientBlocked;
  return copy.sendTestError;
}

export default function AdminOutreachTestPanel({
  recipients,
  copy,
  onSent,
}: {
  recipients: string[];
  copy: InboundEmailCopy;
  onSent?: () => void;
}) {
  const [to, setTo] = useState(recipients[0] ?? "");
  const [firstName, setFirstName] = useState("");
  const [listingAddress, setListingAddress] = useState("");
  const [streetForSubject, setStreetForSubject] = useState("");
  const [streetTouched, setStreetTouched] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function updateListingAddress(value: string) {
    setListingAddress(value);
    if (!streetTouched) setStreetForSubject(streetFromListingAddress(value));
  }

  function sendTest() {
    startTransition(async () => {
      setError(null);
      setNotice(null);
      const result = await sendOutreachTestAction({
        to,
        firstName,
        listingAddress,
        streetForSubject: streetForSubject.trim() || streetFromListingAddress(listingAddress),
      });
      if (result.ok) {
        setNotice(copy.sendTestSent);
        onSent?.();
      } else {
        setError(errorCopy(result.error, copy));
      }
    });
  }

  return (
    <section className={`${cardClass} p-5`} data-testid="admin-outreach-test-panel">
      <h2 className="text-lg font-semibold text-neutral-900">{copy.sendTestTitle}</h2>
      <p className="mt-1 text-sm text-neutral-600">{copy.sendTestSubtitle}</p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          sendTest();
        }}
      >
        <label className="block text-sm font-medium text-neutral-800">
          {copy.sendTestRecipient}
          <select
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className={`${fieldClass} mt-1`}
            data-testid="outreach-test-recipient"
          >
            {recipients.map((email) => (
              <option key={email} value={email}>
                {email}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.sendTestFirstName}
          <input
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            placeholder={copy.sendTestFirstNamePlaceholder}
            className={`${fieldClass} mt-1`}
            data-testid="outreach-test-first-name"
            autoComplete="given-name"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-800 sm:col-span-2">
          {copy.sendTestListingAddress}
          <input
            value={listingAddress}
            onChange={(event) => updateListingAddress(event.target.value)}
            placeholder={copy.sendTestListingPlaceholder}
            className={`${fieldClass} mt-1`}
            data-testid="outreach-test-listing-address"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-800 sm:col-span-2">
          {copy.sendTestStreetForSubject}
          <input
            value={streetForSubject}
            onChange={(event) => {
              setStreetTouched(true);
              setStreetForSubject(event.target.value);
            }}
            placeholder={copy.sendTestStreetPlaceholder}
            className={`${fieldClass} mt-1`}
            data-testid="outreach-test-street-for-subject"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className={primaryBtn}
            disabled={pending || recipients.length === 0}
            data-testid="outreach-test-send"
          >
            {pending ? copy.sendTestSending : copy.sendTestButton}
          </button>
          {notice ? <p className="mt-2 text-sm text-green-700">{notice}</p> : null}
          {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        </div>
      </form>
    </section>
  );
}

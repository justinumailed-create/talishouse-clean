"use client";

import { useState, useTransition } from "react";
import { previewNiceListingAction, sendNiceListingAction } from "@/app/admin/crm/actions";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import type { OutreachCrmContact } from "@/lib/outreach-crm/model";
import { cardClass } from "@/components/admin/ui";
import { crmFieldClass, crmPrimaryBtn, crmSecondaryBtn } from "./styles";

type Preview = {
  subject: string;
  text: string;
  testRouted: boolean;
  recipients: string[];
  intendedRecipient: string | null;
};

export default function OutreachCrmSendPanel({
  copy,
  contact,
  blockedReason,
}: {
  copy: OutreachCrmCopy;
  contact: OutreachCrmContact;
  blockedReason: string | null;
}) {
  const listings = contact.listings.filter((listing) => listing.address.trim());
  const [listingAddress, setListingAddress] = useState(listings[0]?.address || "");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function errorCopy(code: string): string {
    if (code === "quebec_blocked") return copy.blockedQuebec;
    if (code === "nova_scotia_held") return copy.heldNovaScotia;
    if (code === "already_emailed") return copy.alreadyEmailed;
    if (code === "need_listing") return copy.needListing;
    if (code === "need_email") return copy.needEmail;
    return code;
  }

  function showPreview() {
    startTransition(async () => {
      setError(null);
      setNotice(null);
      const result = await previewNiceListingAction({ contactId: contact.id, listingAddress });
      if (!result.ok) {
        setPreview(null);
        setError(errorCopy(result.error));
        return;
      }
      setPreview(result.preview);
    });
  }

  function send() {
    startTransition(async () => {
      setError(null);
      const result = await sendNiceListingAction({ contactId: contact.id, listingAddress });
      if (!result.ok) {
        setError(errorCopy(result.error));
        return;
      }
      setNotice(copy.sent);
      setPreview(null);
    });
  }

  return (
    <section className={`${cardClass} p-5`} data-testid="crm-send-panel">
      <h2 className="text-lg font-semibold text-neutral-900">{copy.sendNiceListing}</h2>
      {blockedReason ? <p className="mt-2 text-sm text-amber-800">{blockedReason}</p> : null}
      <label className="mt-3 block text-sm font-medium text-neutral-800">
        {copy.chooseListing}
        <select
          className={`${crmFieldClass} mt-1`}
          value={listingAddress}
          onChange={(event) => {
            setListingAddress(event.target.value);
            setPreview(null);
          }}
          data-testid="crm-listing-select"
        >
          {listings.length === 0 ? <option value="">{copy.needListing}</option> : null}
          {listings.map((listing) => (
            <option key={listing.address} value={listing.address}>
              {listing.address}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3">
        <button
          type="button"
          className={crmPrimaryBtn}
          disabled={pending || Boolean(blockedReason) || !listingAddress}
          onClick={showPreview}
          data-testid="crm-send-preview-button"
        >
          {copy.sendNiceListing}
        </button>
      </div>
      {preview ? (
        <div className="mt-4 space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4" data-testid="crm-send-preview">
          <p className="text-sm font-semibold text-neutral-900">{copy.previewTitle}</p>
          {preview.testRouted ? (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-950" data-testid="crm-test-route-notice">
              {copy.testRouteNotice}
            </p>
          ) : (
            <p className="text-sm text-neutral-700">{copy.liveRouteNotice}</p>
          )}
          <p className="text-sm text-neutral-700">
            {copy.intendedRecipient}: {preview.intendedRecipient || copy.needEmail}
          </p>
          <p className="text-sm text-neutral-700">
            {copy.actualRecipients}: {preview.recipients.join(", ")}
          </p>
          <p className="text-sm text-neutral-900">
            <span className="font-semibold">{copy.subject}: </span>
            {preview.subject}
          </p>
          <pre className="whitespace-pre-wrap rounded-md border border-neutral-200 bg-white p-3 text-sm text-neutral-800">
            {preview.text}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={crmPrimaryBtn} disabled={pending} onClick={send} data-testid="crm-send-confirm">
              {pending ? copy.sending : copy.previewSend}
            </button>
            <button type="button" className={crmSecondaryBtn} onClick={() => setPreview(null)}>
              {copy.previewCancel}
            </button>
          </div>
        </div>
      ) : null}
      {notice ? <p className="mt-2 text-sm text-green-700">{notice}</p> : null}
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
    </section>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkOutreachCrmDuplicateAction, saveOutreachCrmContactAction } from "@/app/admin/crm/actions";
import { joinContactNotes, splitContactNotes } from "@/lib/outreach-crm/activity";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import {
  OUTREACH_CRM_ROLES,
  OUTREACH_CRM_STATUSES,
  type OutreachCrmContact,
  type OutreachCrmListing,
  type OutreachCrmSource,
} from "@/lib/outreach-crm/model";
import { cardClass } from "@/components/admin/ui";
import { crmAreaClass, crmFieldClass, crmPrimaryBtn, crmSecondaryBtn } from "./styles";

export default function OutreachCrmContactForm({
  copy,
  contact,
}: {
  copy: OutreachCrmCopy;
  contact?: OutreachCrmContact | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState(contact?.ownerName || "");
  const [role, setRole] = useState(contact?.role || "owner-broker");
  const [cellPhone, setCellPhone] = useState(contact?.cellPhone || "");
  const [officePhone, setOfficePhone] = useState(contact?.officePhone || "");
  const [email, setEmail] = useState(contact?.email || "");
  const [brokerageName, setBrokerageName] = useState(contact?.brokerageName || "");
  const [market, setMarket] = useState(contact?.market || "");
  const [province, setProvince] = useState(contact?.province || "");
  const [country, setCountry] = useState(contact?.country || "Canada");
  const [address, setAddress] = useState(contact?.address || "");
  const existingActivity = splitContactNotes(contact?.notes).activities;
  const [notes, setNotes] = useState(splitContactNotes(contact?.notes).freeNotes);
  const [status, setStatus] = useState(contact?.status || "new");
  const [listings, setListings] = useState<OutreachCrmListing[]>(
    contact?.listings.length ? contact.listings : [{ address: "", url: "" }],
  );
  const [sources, setSources] = useState<OutreachCrmSource[]>(
    contact?.sources.length ? contact.sources : [{ url: "", label: "", fetchedOn: "" }],
  );

  function save() {
    startTransition(async () => {
      setError(null);
      setNotice(null);
      const duplicate = await checkOutreachCrmDuplicateAction({
        brokerageName,
        province,
        excludeId: contact?.id,
      });
      if (duplicate.duplicate) {
        setError(copy.duplicateWarn);
        return;
      }
      const result = await saveOutreachCrmContactAction({
        id: contact?.id,
        ownerName,
        role,
        cellPhone,
        officePhone,
        email,
        brokerageName,
        market,
        province,
        country,
        address,
        notes: joinContactNotes(notes, existingActivity),
        status,
        listings: listings.map((listing) => ({ address: listing.address, url: listing.url })),
        sources: sources.map((source) => ({
          url: source.url,
          label: source.label,
          fetchedOn: source.fetchedOn,
        })),
      });
      if (!result.ok) {
        setError(result.error === "duplicate_brokerage" ? copy.duplicateBrokerage : result.error);
        return;
      }
      setNotice(copy.saved);
      router.push(`/admin/crm/${result.id}`);
      router.refresh();
    });
  }

  return (
    <form
      className={`${cardClass} space-y-4 p-5`}
      data-testid="crm-contact-form"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-neutral-800">
          {copy.ownerName}
          <input className={`${crmFieldClass} mt-1`} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.role}
          <select className={`${crmFieldClass} mt-1`} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
            {OUTREACH_CRM_ROLES.map((item) => (
              <option key={item} value={item}>
                {copy.roleLabel[item]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.cellPhone}
          <input className={`${crmFieldClass} mt-1`} value={cellPhone} onChange={(e) => setCellPhone(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.officePhone}
          <input className={`${crmFieldClass} mt-1`} value={officePhone} onChange={(e) => setOfficePhone(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.email}
          <input className={`${crmFieldClass} mt-1`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.brokerage}
          <input className={`${crmFieldClass} mt-1`} value={brokerageName} onChange={(e) => setBrokerageName(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.market}
          <input className={`${crmFieldClass} mt-1`} value={market} onChange={(e) => setMarket(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.province}
          <input className={`${crmFieldClass} mt-1`} value={province} onChange={(e) => setProvince(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.country}
          <input className={`${crmFieldClass} mt-1`} value={country} onChange={(e) => setCountry(e.target.value)} />
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          {copy.status}
          <select className={`${crmFieldClass} mt-1`} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            {OUTREACH_CRM_STATUSES.map((item) => (
              <option key={item} value={item}>
                {copy.statusLabel[item]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium text-neutral-800">
        {copy.address}
        <input className={`${crmFieldClass} mt-1`} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>

      <div>
        <p className="text-sm font-medium text-neutral-800">{copy.listings}</p>
        <div className="mt-2 space-y-2">
          {listings.map((listing, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-2">
              <input
                className={crmFieldClass}
                placeholder={copy.listingAddress}
                value={listing.address}
                onChange={(e) =>
                  setListings((current) => current.map((item, i) => (i === index ? { ...item, address: e.target.value } : item)))
                }
              />
              <input
                className={crmFieldClass}
                placeholder={copy.listingUrl}
                value={listing.url || ""}
                onChange={(e) =>
                  setListings((current) => current.map((item, i) => (i === index ? { ...item, url: e.target.value } : item)))
                }
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          className={`${crmSecondaryBtn} mt-2`}
          onClick={() => setListings((current) => [...current, { address: "", url: "" }])}
        >
          {copy.addListing}
        </button>
      </div>

      <div>
        <p className="text-sm font-medium text-neutral-800">{copy.sources}</p>
        <div className="mt-2 space-y-2">
          {sources.map((source, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-3">
              <input
                className={crmFieldClass}
                placeholder={copy.sourceUrl}
                value={source.url}
                onChange={(e) =>
                  setSources((current) => current.map((item, i) => (i === index ? { ...item, url: e.target.value } : item)))
                }
              />
              <input
                className={crmFieldClass}
                placeholder={copy.sourceLabel}
                value={source.label}
                onChange={(e) =>
                  setSources((current) => current.map((item, i) => (i === index ? { ...item, label: e.target.value } : item)))
                }
              />
              <input
                className={crmFieldClass}
                type="date"
                value={source.fetchedOn || ""}
                onChange={(e) =>
                  setSources((current) => current.map((item, i) => (i === index ? { ...item, fetchedOn: e.target.value } : item)))
                }
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          className={`${crmSecondaryBtn} mt-2`}
          onClick={() => setSources((current) => [...current, { url: "", label: "", fetchedOn: "" }])}
        >
          {copy.addSource}
        </button>
      </div>

      <label className="block text-sm font-medium text-neutral-800">
        {copy.notes}
        <textarea className={`${crmAreaClass} mt-1 min-h-24`} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="text-sm text-green-700">{notice}</p> : null}
      <button type="submit" className={crmPrimaryBtn} disabled={pending}>
        {pending ? copy.saving : contact ? copy.save : copy.create}
      </button>
    </form>
  );
}

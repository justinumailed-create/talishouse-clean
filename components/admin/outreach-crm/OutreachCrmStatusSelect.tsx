"use client";

import { useTransition } from "react";
import { updateOutreachCrmStatusAction } from "@/app/admin/crm/actions";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import { CRM_STATUS_PILL } from "@/lib/outreach-crm/format";
import { OUTREACH_CRM_STATUSES, type OutreachCrmStatus } from "@/lib/outreach-crm/model";

export default function OutreachCrmStatusSelect({
  copy,
  contactId,
  status,
  onChanged,
}: {
  copy: OutreachCrmCopy;
  contactId: string;
  status: OutreachCrmStatus;
  onChanged?: (status: OutreachCrmStatus) => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <label className={`relative inline-flex max-w-full items-center rounded-md ${CRM_STATUS_PILL[status]}`}>
      <span className="pointer-events-none whitespace-nowrap px-2 py-0.5 text-[11px] font-semibold">
        {copy.statusLabel[status]}
      </span>
      <select
        className="absolute inset-0 cursor-pointer opacity-0"
        value={status}
        disabled={pending}
        aria-label={copy.status}
        data-testid={`crm-status-${contactId}`}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          const next = event.target.value as OutreachCrmStatus;
          startTransition(async () => {
            const result = await updateOutreachCrmStatusAction({ contactId, status: next });
            if (result.ok) onChanged?.(next);
          });
        }}
      >
        {OUTREACH_CRM_STATUSES.map((item) => (
          <option key={item} value={item}>
            {copy.statusLabel[item]}
          </option>
        ))}
      </select>
    </label>
  );
}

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
    <label className="inline-flex max-w-full">
      <span className="sr-only">{copy.status}</span>
      <select
        className={`h-6 max-w-[11rem] cursor-pointer appearance-none rounded-md border-0 px-2 text-[11px] font-semibold outline-none ${CRM_STATUS_PILL[status]}`}
        value={status}
        disabled={pending}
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

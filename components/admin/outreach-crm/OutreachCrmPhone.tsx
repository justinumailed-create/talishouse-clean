"use client";

import { useState } from "react";
import { formatCrmPhone } from "@/lib/outreach-crm/format";

export default function OutreachCrmPhone({
  value,
  copyLabel,
  copiedLabel,
}: {
  value: string | null | undefined;
  copyLabel: string;
  copiedLabel: string;
}) {
  const formatted = formatCrmPhone(value);
  const [copied, setCopied] = useState(false);
  if (!formatted) return <span className="text-neutral-400"> </span>;

  return (
    <button
      type="button"
      className="whitespace-nowrap font-medium text-neutral-800 hover:text-[#046bd9]"
      title={copied ? copiedLabel : copyLabel}
      data-testid="crm-cell-phone"
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(formatted);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        } catch {
          setCopied(false);
        }
      }}
    >
      {formatted}
    </button>
  );
}

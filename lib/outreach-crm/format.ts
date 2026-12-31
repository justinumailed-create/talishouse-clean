import { parseNanpPhone } from "@/lib/talispros/nanp-phone";
import type { OutreachCrmStatus } from "./model";

/** Compact NANP display used in the CRM list and record highlights: (709) 632-1415. */
export function formatCrmPhone(value: string | null | undefined): string {
  const digits = parseNanpPhone(value || "");
  if (!digits) return (value || "").trim();
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export const CRM_STATUS_PILL: Record<OutreachCrmStatus, string> = {
  new: "bg-[#046bd9]/10 text-[#046bd9]",
  emailed: "bg-sky-50 text-sky-800",
  replied: "bg-emerald-50 text-emerald-800",
  sms_due: "bg-amber-50 text-amber-900",
  call_booked: "bg-violet-50 text-violet-800",
  not_interested: "bg-neutral-100 text-neutral-600",
};

export const CRM_PAGE_SIZE = 50;

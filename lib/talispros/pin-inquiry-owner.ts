/**
 * Inquiry routing for a PIN flag (Ralf, Dec 22):
 * Derivative PIN -> the Derivative FAST Code.
 * FSBO or Adpro PIN assigned to a Root -> that Root FAST Code.
 * Otherwise the PIN owner's FAST Code.
 */

import {
  pinAccountLevelForAccountType,
  type PinAccountLevel,
} from "@/lib/talispros/mapsite-pin-assignment";

export function pinInquiryOwnerFastCode(input: {
  pinOwnerFastCode: string;
  pinOwnerAccountType?: string | null;
  assignedFastCode?: string | null;
}): string {
  const owner = input.pinOwnerFastCode.trim().toLowerCase();
  const assigned = input.assignedFastCode?.trim().toLowerCase() || "";
  const level: PinAccountLevel = pinAccountLevelForAccountType(input.pinOwnerAccountType);
  if (level === "agent") return owner;
  if ((level === "fsbo" || level === "adpro") && assigned) return assigned;
  return owner;
}

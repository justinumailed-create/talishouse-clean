/**
 * Complete signed NDA HTML for admin records. Includes the signature,
 * IP address, and IP-based location. Not shown to visitors.
 */

import { isValidSignatureImage } from "@/lib/talispros/mapsite-contract";
import {
  formatTebNdaLocation,
  type TebNdaIpLocation,
} from "@/lib/talisbooks/teb-nda-location";

export type TebNdaRecordInput = {
  id: string;
  bookSlug: string;
  bookTitle?: string | null;
  fastCode?: string | null;
  signerName: string;
  signerEmail: string;
  signatureType: "typed" | "drawn";
  signatureText: string | null;
  signatureImage: string | null;
  contractText: string;
  signedAt: string;
  ip: string | null;
  location: TebNdaIpLocation | null;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dash(value: string | null | undefined): string {
  const trimmed = value?.trim() || "";
  return trimmed || "-";
}

export function tebNdaSignatureHtml(input: {
  signatureType: "typed" | "drawn" | string;
  signatureText: string | null;
  signatureImage: string | null;
}): string {
  if (input.signatureType === "drawn" && isValidSignatureImage(input.signatureImage)) {
    return `<img alt="Signature" src="${input.signatureImage}" style="max-height:120px">`;
  }
  const typed = input.signatureText?.trim() || "";
  if (!typed) return "<p>-</p>";
  return `<p style="font-family:cursive;font-size:28px">${escapeHtml(typed)}</p>`;
}

export function buildTebNdaRecordHtml(input: TebNdaRecordInput): string {
  const locationLabel = formatTebNdaLocation(input.location);
  const rows: Array<[string, string]> = [
    ["TEB", input.bookSlug],
    ["TEB title", dash(input.bookTitle)],
    ["FAST Code", input.fastCode ? input.fastCode.toUpperCase() : "-"],
    ["Signer", input.signerName],
    ["Email", input.signerEmail],
    ["Signed at (UTC)", input.signedAt],
    ["IP address", dash(input.ip)],
    ["IP location", dash(locationLabel)],
    ["Record id", input.id],
    ["Provider", "Tsplits\u2122 in-app e-signature"],
  ];
  return `<!doctype html><html><head><meta charset="utf-8"><title>Signed NDA ${escapeHtml(
    input.bookSlug,
  )}</title></head><body style="font-family:system-ui;max-width:760px;margin:32px auto;line-height:1.5">
<h1>Signed NDA</h1>
<p>Tsplits Inc. Non-Disclosure Agreement</p>
<pre style="white-space:pre-wrap;font-family:inherit;border:1px solid #ddd;padding:16px">${escapeHtml(
    input.contractText,
  )}</pre>
<h2>Signature</h2>
${tebNdaSignatureHtml(input)}
<table style="font-size:13px">${rows
    .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
    .join("")}</table>
</body></html>`;
}

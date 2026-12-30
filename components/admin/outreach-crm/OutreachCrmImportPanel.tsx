"use client";

import { useState, useTransition } from "react";
import { importOutreachCrmCsvAction, previewOutreachCrmImportAction } from "@/app/admin/crm/actions";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import type { OutreachCrmCsvPreviewRow } from "@/lib/outreach-crm/csv";
import { cardClass } from "@/components/admin/ui";
import { crmPrimaryBtn, crmSecondaryBtn } from "./styles";

export default function OutreachCrmImportPanel({ copy }: { copy: OutreachCrmCopy }) {
  const [rows, setRows] = useState<OutreachCrmCsvPreviewRow[] | null>(null);
  const [csvText, setCsvText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      setCsvText(text);
      startTransition(async () => {
        setError(null);
        setNotice(null);
        const preview = await previewOutreachCrmImportAction(text);
        if (!preview.ok) {
          setRows(null);
          setError(preview.error === "missing_columns" ? copy.csvMissing : copy.csvEmpty);
          return;
        }
        setRows(preview.rows);
      });
    };
    reader.readAsText(file);
  }

  function importRows() {
    startTransition(async () => {
      setError(null);
      const result = await importOutreachCrmCsvAction(csvText);
      if (!result.ok) {
        setError(result.error === "missing_columns" ? copy.csvMissing : result.error);
        return;
      }
      setNotice(`${copy.csvImported} ${result.imported}`);
    });
  }

  return (
    <section className={`${cardClass} p-5`} data-testid="crm-import-panel">
      <h2 className="text-lg font-semibold text-neutral-900">{copy.csvTitle}</h2>
      <p className="mt-1 text-sm text-neutral-600">{copy.csvHelp}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className={crmSecondaryBtn}>
          {copy.csvChoose}
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            data-testid="crm-csv-file"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
        </label>
        {rows ? (
          <button type="button" className={crmPrimaryBtn} disabled={pending} onClick={importRows} data-testid="crm-csv-import">
            {copy.csvImport}
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p className="mt-3 text-sm text-green-700">{notice}</p> : null}
      {rows ? (
        <div className="mt-4 overflow-x-auto" data-testid="crm-import-preview">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-3 py-2 font-semibold">{copy.brokerage}</th>
                <th className="px-3 py-2 font-semibold">{copy.ownerName}</th>
                <th className="px-3 py-2 font-semibold">{copy.market}</th>
                <th className="px-3 py-2 font-semibold">{copy.province}</th>
                <th className="px-3 py-2 font-semibold">{copy.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((row) => (
                <tr key={`${row.line}-${row.brokerageKey}`}>
                  <td className="px-3 py-2 text-neutral-900">{row.brokerage}</td>
                  <td className="px-3 py-2">{row.contactName}</td>
                  <td className="px-3 py-2">{row.city}</td>
                  <td className="px-3 py-2">{row.province}</td>
                  <td className="px-3 py-2">
                    {[
                      row.duplicate ? copy.csvDuplicate : null,
                      row.blocked ? `${copy.csvBlocked}: ${copy.blockedQuebec}` : null,
                      row.held ? `${copy.csvHeld}: ${copy.heldUntil} ${row.gateLabel?.replace(/^held until /, "") || ""}`.trim() : null,
                      !row.duplicate && !row.blocked && !row.held ? copy.csvReady : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

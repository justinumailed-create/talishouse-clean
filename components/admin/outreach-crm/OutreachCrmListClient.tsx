"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  bulkMarkOutreachCrmSampleAction,
  bulkUpdateOutreachCrmStatusAction,
  updateOutreachCrmStatusAction,
} from "@/app/admin/crm/actions";
import type { OutreachCrmCopy } from "@/lib/outreach-crm/copy";
import {
  CRM_SAVED_VIEWS,
  crmFiltersToQuery,
  type OutreachCrmListFilters,
  type OutreachCrmSavedView,
  type OutreachCrmSortKey,
} from "@/lib/outreach-crm/filters";
import { CRM_STATUS_PILL } from "@/lib/outreach-crm/format";
import { marketSendGate } from "@/lib/outreach-crm/market-rules";
import { OUTREACH_CRM_STATUSES, type OutreachCrmContact, type OutreachCrmStatus } from "@/lib/outreach-crm/model";
import OutreachCrmImportPanel from "./OutreachCrmImportPanel";
import OutreachCrmPhone from "./OutreachCrmPhone";
import OutreachCrmStatusSelect from "./OutreachCrmStatusSelect";
import {
  crmCompactFieldClass,
  crmCompactPrimaryBtn,
  crmCompactSecondaryBtn,
  crmFieldClass,
  crmPrimaryBtn,
  crmSecondaryBtn,
} from "./styles";

type ListContact = OutreachCrmContact & { sample: boolean };

function hrefFor(filters: OutreachCrmListFilters, patch: Partial<OutreachCrmListFilters> = {}): string {
  const next = { ...filters, ...patch };
  const query = new URLSearchParams(crmFiltersToQuery(next));
  const text = query.toString();
  return text ? `/admin/crm?${text}` : "/admin/crm";
}

function when(iso: string | null, locale: "en" | "de"): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat(locale === "de" ? "de-DE" : "en-CA", {
    dateStyle: "medium",
  }).format(new Date(iso));
}

export default function OutreachCrmListClient({
  copy,
  locale,
  contacts,
  filters,
  markets,
  provinces,
  holdUntil,
  total,
  page,
  pageCount,
}: {
  copy: OutreachCrmCopy;
  locale: "en" | "de";
  contacts: ListContact[];
  filters: OutreachCrmListFilters;
  markets: string[];
  provinces: string[];
  holdUntil: string;
  total: number;
  page: number;
  pageCount: number;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [search, setSearch] = useState(filters.search);
  const [bulkStatus, setBulkStatus] = useState<OutreachCrmStatus>("emailed");
  const [pending, startTransition] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);

  const allSelected = contacts.length > 0 && contacts.every((contact) => selected.includes(contact.id));

  const kanban = useMemo(() => {
    const columns = Object.fromEntries(OUTREACH_CRM_STATUSES.map((status) => [status, [] as ListContact[]])) as Record<
      OutreachCrmStatus,
      ListContact[]
    >;
    for (const contact of contacts) columns[contact.status].push(contact);
    return columns;
  }, [contacts]);

  function go(patch: Partial<OutreachCrmListFilters>) {
    router.push(hrefFor(filters, { page: 1, ...patch }));
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function applySaved(view: OutreachCrmSavedView) {
    setViewOpen(false);
    router.push(
      hrefFor({
        ...filters,
        savedView: view,
        hasCell: false,
        status: "",
        onePerMarket: false,
        researchSample: false,
        notContacted: false,
        page: 1,
      }),
    );
  }

  function sortBy(key: OutreachCrmSortKey) {
    const dir = filters.sort === key && filters.dir === "asc" ? "desc" : "asc";
    go({ sort: key, dir, page: 1 });
  }

  function gateLabel(contact: OutreachCrmContact): string | null {
    const gate = marketSendGate(contact.province, { novaScotiaHoldUntil: holdUntil });
    if (gate.allowed) return null;
    if (gate.reason === "quebec_blocked") return copy.blockedQuebec;
    if (gate.reason === "nova_scotia_held") return `${copy.heldUntil} ${holdUntil}`;
    return gate.label;
  }

  const sortMark = (key: OutreachCrmSortKey) => (filters.sort === key ? (filters.dir === "desc" ? " ↓" : " ↑") : "");

  return (
    <div className="space-y-3" data-testid="crm-list-shell">
      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#046bd9] text-white">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 19V7l8-4 8 4v12" />
                <path d="M9 19v-6h6v6" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#046bd9]">{copy.kicker}</p>
              <h1 className="text-xl font-semibold text-neutral-900">{copy.objectTitle}</h1>
              <p className="text-xs text-neutral-500">
                {total} {copy.recordCount} · {copy.targetMarkets}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/crm/new" className={crmCompactPrimaryBtn} data-testid="crm-new-button">
              {copy.newRecord}
            </Link>
            <button type="button" className={crmCompactSecondaryBtn} onClick={() => setImportOpen((open) => !open)} data-testid="crm-import-toggle">
              {copy.importCsv}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2">
          <div className="relative">
            <button
              type="button"
              className={crmCompactSecondaryBtn}
              onClick={() => setViewOpen((open) => !open)}
              data-testid="crm-list-view-switcher"
            >
              {copy.listView}: {copy.savedViewLabel[filters.savedView]}
            </button>
            {viewOpen ? (
              <ul className="absolute z-20 mt-1 min-w-48 rounded-md border border-neutral-200 bg-white py-1 shadow-md">
                {CRM_SAVED_VIEWS.map((view) => (
                  <li key={view}>
                    <button
                      type="button"
                      className={`block w-full px-3 py-1.5 text-left text-sm ${
                        filters.savedView === view ? "bg-[#046bd9]/10 font-semibold text-[#046bd9]" : "text-neutral-800 hover:bg-neutral-50"
                      }`}
                      onClick={() => applySaved(view)}
                    >
                      {copy.savedViewLabel[view]}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <form
            className="flex min-w-[16rem] flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              go({ search, page: 1 });
            }}
          >
            <input
              className={crmCompactFieldClass}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={copy.searchHint}
              data-testid="crm-search"
            />
            <button type="submit" className={crmCompactSecondaryBtn}>
              {copy.search}
            </button>
          </form>
          <div className="flex items-center gap-1">
            <Link
              href={hrefFor(filters, { layout: "table" })}
              className={filters.layout === "table" ? crmCompactPrimaryBtn : crmCompactSecondaryBtn}
              data-testid="crm-table-toggle"
            >
              {copy.tableView}
            </Link>
            <Link
              href={hrefFor(filters, { layout: "kanban" })}
              className={filters.layout === "kanban" ? crmCompactPrimaryBtn : crmCompactSecondaryBtn}
              data-testid="crm-kanban-toggle"
            >
              {copy.kanbanView}
            </Link>
          </div>
          <button
            type="button"
            className={crmCompactSecondaryBtn}
            onClick={() => setFiltersOpen((open) => !open)}
            data-testid="crm-filters-toggle"
          >
            {filtersOpen ? copy.hideFilters : copy.filters}
          </button>
        </div>

        {selected.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 bg-[#046bd9]/5 px-4 py-2" data-testid="crm-bulk-bar">
            <span className="text-xs font-semibold text-neutral-700">
              {selected.length} {copy.selected}
            </span>
            <select className={`${crmCompactFieldClass} w-40`} value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as OutreachCrmStatus)}>
              {OUTREACH_CRM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {copy.statusLabel[status]}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={crmCompactPrimaryBtn}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await bulkUpdateOutreachCrmStatusAction({ ids: selected, status: bulkStatus });
                  setSelected([]);
                  router.refresh();
                })
              }
            >
              {copy.changeStatus}
            </button>
            <button
              type="button"
              className={crmCompactSecondaryBtn}
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await bulkMarkOutreachCrmSampleAction({ ids: selected });
                  setSelected([]);
                  router.refresh();
                })
              }
            >
              {copy.markSample}
            </button>
          </div>
        ) : null}

        <div className={`grid ${filtersOpen ? "lg:grid-cols-[minmax(0,1fr)_16rem]" : ""}`}>
          <div className="min-w-0">
            {contacts.length === 0 ? (
              <p className="p-5 text-sm text-neutral-500">{copy.emptyFiltered}</p>
            ) : filters.layout === "kanban" ? (
              <div className="flex gap-3 overflow-x-auto p-3" data-testid="crm-kanban">
                {OUTREACH_CRM_STATUSES.map((status) => (
                  <section
                    key={status}
                    className="flex w-48 shrink-0 flex-col rounded-md border border-neutral-200 bg-neutral-50"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (!dragId) return;
                      const contactId = dragId;
                      setDragId(null);
                      startTransition(async () => {
                        await updateOutreachCrmStatusAction({ contactId, status });
                        router.refresh();
                      });
                    }}
                  >
                    <header className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
                      <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${CRM_STATUS_PILL[status]}`}>
                        {copy.statusLabel[status]}
                      </span>
                      <span className="text-xs text-neutral-500">{kanban[status].length}</span>
                    </header>
                    <ul className="flex flex-1 flex-col gap-2 p-2">
                      {kanban[status].map((contact) => (
                        <li
                          key={contact.id}
                          draggable
                          onDragStart={() => setDragId(contact.id)}
                          className="cursor-grab rounded-md border border-neutral-200 bg-white p-2 shadow-sm"
                          data-testid="crm-kanban-card"
                        >
                          <Link href={`/admin/crm/${contact.id}`} className="text-sm font-semibold text-[#046bd9]">
                            {contact.ownerName}
                          </Link>
                          <p className="truncate text-xs text-neutral-600">{contact.brokerageName}</p>
                          <p className="text-xs text-neutral-500">
                            {contact.market || ""} {contact.province || ""}
                          </p>
                          {contact.cellPhone ? (
                            <div className="mt-1">
                              <OutreachCrmPhone value={contact.cellPhone} copyLabel={copy.copyPhone} copiedLabel={copy.copied} />
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto" data-testid="crm-contact-list">
                <table className="w-full table-fixed text-left text-[12px]">
                  <colgroup>
                    <col className="w-8" />
                    <col className="w-[13%]" />
                    <col className="w-[13%]" />
                    <col className="w-[10%]" />
                    <col className="w-[11%]" />
                    <col className="w-[11%]" />
                    <col className="w-[13%]" />
                    <col className="w-[10%]" />
                    <col className="w-[10%]" />
                    <col className="w-[10%]" />
                  </colgroup>
                  <thead className="sticky top-0 z-10 border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th className="w-8 px-2 py-2">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={() => setSelected(allSelected ? [] : contacts.map((contact) => contact.id))}
                          aria-label={copy.selected}
                        />
                      </th>
                      {(
                        [
                          ["ownerName", copy.ownerName],
                          ["brokerageName", copy.brokerage],
                          ["market", copy.market],
                          ["province", copy.province],
                          ["cellPhone", copy.cellPhone],
                          ["email", copy.email],
                          ["status", copy.status],
                          ["lastContactedAt", copy.lastContacted],
                          ["role", copy.role],
                        ] as Array<[OutreachCrmSortKey, string]>
                      ).map(([key, label]) => (
                        <th key={key} className="px-2 py-2 font-semibold leading-tight">
                          <button type="button" className="hover:text-[#046bd9]" onClick={() => sortBy(key)}>
                            {label}
                            {sortMark(key)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {contacts.map((contact) => {
                      const blocked = gateLabel(contact);
                      return (
                        <tr key={contact.id} className="hover:bg-[#046bd9]/5">
                          <td className="px-2 py-1.5">
                            <input
                              type="checkbox"
                              checked={selected.includes(contact.id)}
                              onChange={() => toggle(contact.id)}
                              aria-label={contact.ownerName}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Link href={`/admin/crm/${contact.id}`} className="font-semibold text-[#046bd9]">
                              {contact.ownerName}
                            </Link>
                            {contact.sample ? (
                              <span className="mt-0.5 inline-flex rounded-md bg-[#046bd9]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#046bd9]">
                                {copy.researchSample}
                              </span>
                            ) : null}
                          </td>
                          <td className="truncate px-2 py-1.5 text-neutral-800" title={contact.brokerageName}>{contact.brokerageName}</td>
                          <td className="truncate px-2 py-1.5" title={contact.market || ""}>{contact.market || ""}</td>
                          <td className="px-2 py-1.5">
                            <span className="whitespace-nowrap">{contact.province || ""}</span>
                            {blocked ? (
                              <span className="mt-0.5 inline-flex rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-amber-900">
                                {blocked}
                              </span>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-2 py-1.5">
                            <OutreachCrmPhone value={contact.cellPhone} copyLabel={copy.copyPhone} copiedLabel={copy.copied} />
                          </td>
                          <td className="truncate px-2 py-1.5" title={contact.email || ""}>{contact.email || ""}</td>
                          <td className="px-2 py-1.5">
                            <OutreachCrmStatusSelect copy={copy} contactId={contact.id} status={contact.status} onChanged={() => router.refresh()} />
                          </td>
                          <td className="whitespace-nowrap px-2 py-1.5 text-neutral-600">{when(contact.lastContactedAt, locale)}</td>
                          <td className="whitespace-nowrap px-2 py-1.5">{copy.roleLabel[contact.role]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {filters.layout === "table" && pageCount > 1 ? (
              <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-2 text-xs text-neutral-600">
                <span>
                  {copy.pageOf} {page} / {pageCount}
                </span>
                <div className="flex gap-2">
                  <Link
                    href={hrefFor(filters, { page: Math.max(1, page - 1) })}
                    className={crmCompactSecondaryBtn}
                    aria-disabled={page <= 1}
                  >
                    {copy.previousPage}
                  </Link>
                  <Link href={hrefFor(filters, { page: Math.min(pageCount, page + 1) })} className={crmCompactSecondaryBtn}>
                    {copy.nextPage}
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

          {filtersOpen ? (
            <aside className="border-t border-neutral-200 bg-neutral-50 p-3 lg:border-l lg:border-t-0" data-testid="crm-filters">
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  go({
                    ownersOnly: data.get("owners") === "1",
                    hasCell: data.get("cell") === "1",
                    market: String(data.get("market") || ""),
                    province: String(data.get("province") || ""),
                    status: String(data.get("status") || ""),
                    page: 1,
                  });
                }}
              >
                <label className="flex items-center gap-2 text-sm text-neutral-800">
                  <input type="checkbox" name="owners" value="1" defaultChecked={filters.ownersOnly} />
                  {copy.ownersOnly}
                </label>
                <label className="flex items-center gap-2 text-sm text-neutral-800">
                  <input type="checkbox" name="cell" value="1" defaultChecked={filters.hasCell} />
                  {copy.hasCell}
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  {copy.market}
                  <select name="market" defaultValue={filters.market} className={`${crmFieldClass} mt-1`}>
                    <option value="">{copy.allMarkets}</option>
                    {markets.map((market) => (
                      <option key={market} value={market}>
                        {market}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  {copy.province}
                  <select name="province" defaultValue={filters.province} className={`${crmFieldClass} mt-1`}>
                    <option value="">{copy.allProvinces}</option>
                    {provinces.map((province) => (
                      <option key={province} value={province}>
                        {province}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-medium text-neutral-700">
                  {copy.status}
                  <select name="status" defaultValue={filters.status} className={`${crmFieldClass} mt-1`}>
                    <option value="">{copy.allStatuses}</option>
                    {Object.entries(copy.statusLabel).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className={crmPrimaryBtn}>
                    {copy.applyFilters}
                  </button>
                  <Link href="/admin/crm" className={crmSecondaryBtn}>
                    {copy.clearFilters}
                  </Link>
                </div>
                <Link href={hrefFor(filters, { savedView: "one_per_market", onePerMarket: true })} className={crmSecondaryBtn} data-testid="crm-one-per-market">
                  {copy.onePerMarket}
                </Link>
              </form>
            </aside>
          ) : null}
        </div>
      </div>

      {importOpen ? <OutreachCrmImportPanel copy={copy} /> : null}
    </div>
  );
}

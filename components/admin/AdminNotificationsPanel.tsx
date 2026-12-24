"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import type { AdminNotificationRecord } from "@/lib/talispros/admin-notifications";
import { urlGateCodeFromNotification } from "@/lib/talispros/admin-notifications";
import {
  approveAutoTebRequestAction,
  markNotificationReadAction,
} from "@/app/admin/notifications/actions";
import { buildClaimedMapSitePath } from "@/lib/talispros/mapsite-state";
import { autoTebRequestStatus } from "@/lib/talispros/auto-teb-request";
import {
  groupAutoTebSavedPlacements,
  readAutoTebSavedPlacements,
} from "@/lib/talispros/auto-teb-placements";
import { maskKyptronixForAdmin } from "@/lib/admin-display-privacy";

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function AdminNotificationsPanel({
  initialNotifications,
  loadError,
  autoTebOnly = false,
}: {
  initialNotifications: AdminNotificationRecord[];
  loadError?: string | null;
  autoTebOnly?: boolean;
}) {
  const [items, setItems] = useState(
    autoTebOnly
      ? initialNotifications.filter((item) => item.type === "auto_teb_request")
      : initialNotifications,
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const unreadCount = useMemo(
    () => items.filter((item) => !item.readAt).length,
    [items],
  );

  function markRead(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const result = await markNotificationReadAction(id);
      setPendingId(null);
      if (!result.success) return;
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, readAt: item.readAt || new Date().toISOString() }
            : item,
        ),
      );
    });
  }

  function approve(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const result = await approveAutoTebRequestAction(id);
      setPendingId(null);
      if (!result.success) return;
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                metadata: {
                  ...item.metadata,
                  status: "approved",
                  approvedAt: result.approvedAt || new Date().toISOString(),
                },
              }
            : item,
        ),
      );
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">
            {autoTebOnly ? "Auto TEB requests" : "Notifications"}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {autoTebOnly
              ? "Brokerages that asked for an Auto TEB Listings eBook. Each request shows the brokerage, preferred market, request time, listing placements, and Pending or Approved status. The visitor can view the Sample Brokerage Listings eBook when the steps finish."
              : "Secure codes from Mapsite URL clicks, and Auto TEB requests, land here. Codes are single-use and expire after 30 minutes. Auto TEB requests show the brokerage, preferred market, request time, listing placements, and status. The visitor can view the Sample Brokerage Listings eBook when the steps finish."}
          </p>
        </div>
        <p className="text-sm text-neutral-600">
          {unreadCount} unread · {items.length} total
        </p>
      </div>

      {loadError ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {loadError}
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
          {autoTebOnly
            ? "No Auto TEB requests yet. New requests appear here with Pending status until they are approved."
            : "No notifications yet. Mapsite URL codes and Auto TEB requests appear here."}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const code = urlGateCodeFromNotification(item);
            const fastCode =
              typeof item.metadata.fastCode === "string"
                ? item.metadata.fastCode
                : null;
            const propertyTitle =
              typeof item.metadata.propertyTitle === "string"
                ? item.metadata.propertyTitle
                : null;
            const expiresAt =
              typeof item.metadata.expiresAt === "string"
                ? item.metadata.expiresAt
                : null;
            const source =
              typeof item.metadata.source === "string"
                ? item.metadata.source
                : null;
            const unread = !item.readAt;
            const isAutoTeb = item.type === "auto_teb_request";
            const brokerage =
              typeof item.metadata.brokerage === "string"
                ? maskKyptronixForAdmin(item.metadata.brokerage)
                : null;
            const marketName =
              typeof item.metadata.marketName === "string"
                ? maskKyptronixForAdmin(item.metadata.marketName)
                : null;
            const marketCode =
              typeof item.metadata.marketCode === "string"
                ? item.metadata.marketCode
                : null;
            const requestedAt =
              typeof item.metadata.requestedAt === "string"
                ? item.metadata.requestedAt
                : item.createdAt;
            const autoTebStatus = isAutoTeb
              ? autoTebRequestStatus(item.metadata)
              : null;
            const savedPlacements = isAutoTeb
              ? readAutoTebSavedPlacements(item.metadata)
              : [];
            const placementGroups = groupAutoTebSavedPlacements(savedPlacements);

            return (
              <li
                key={item.id}
                className={`rounded-xl border bg-white px-4 py-3 shadow-sm ${
                  unread ? "border-neutral-900/20" : "border-neutral-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="m-0 text-sm font-semibold text-neutral-900">
                        {maskKyptronixForAdmin(item.title)}
                      </p>
                      {unread ? (
                        <span className="rounded-md bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white tsplits-btn tsplits-btn-black">
                          New
                        </span>
                      ) : null}
                    </div>
                    <p className="m-0 text-xs text-neutral-500">
                      {formatWhen(item.createdAt)}
                      {source ? ` · via ${source}` : ""}
                      {expiresAt ? ` · expires ${formatWhen(expiresAt)}` : ""}
                    </p>
                    {propertyTitle ? (
                      <p className="m-0 text-xs text-neutral-600">{propertyTitle}</p>
                    ) : null}
                    {isAutoTeb ? (
                      <div className="mt-2 space-y-1 text-sm text-neutral-700">
                        {brokerage ? <p className="m-0">Brokerage: {brokerage}</p> : null}
                        {marketName || marketCode ? (
                          <p className="m-0">
                            Preferred market: {marketCode ? `${marketCode} ` : ""}
                            {marketName ?? ""}
                          </p>
                        ) : null}
                        <p className="m-0">Request time: {formatWhen(requestedAt)}</p>
                        {fastCode ? (
                          <p className="m-0" data-testid={`auto-teb-fast-code-${item.id}`}>
                            FAST Code: {fastCode.trim().toUpperCase()}
                          </p>
                        ) : null}
                        <p className="m-0">
                          Status: {autoTebStatus === "approved" ? "Approved" : "Pending"}
                        </p>
                        <div className="mt-2" data-testid={`auto-teb-placements-${item.id}`}>
                          <p className="m-0 font-medium text-neutral-800">Listing placements</p>
                          {savedPlacements.length === 0 ? (
                            <p className="m-0 text-neutral-600">
                              Saved when the visitor finishes the Auto TEB steps.
                            </p>
                          ) : (
                            <div className="mt-1 space-y-2">
                              {placementGroups.map((group) =>
                                group.items.length === 0 ? null : (
                                  <div key={group.layout}>
                                    <p className="m-0 text-[13px] font-semibold text-neutral-800">
                                      {group.label} ({group.items.length})
                                    </p>
                                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-neutral-700">
                                      {group.items.map((placement) => (
                                        <li key={placement.id}>
                                          {maskKyptronixForAdmin(placement.name)}
                                          {placement.place
                                            ? `, ${maskKyptronixForAdmin(placement.place)}`
                                            : ""}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}
                    {code ? (
                      <>
                        <p className="mt-2 inline-flex rounded-lg bg-neutral-100 px-3 py-2 font-mono text-xl tracking-[0.35em] text-neutral-900">
                          {code}
                        </p>
                        <p className="m-0 text-xs leading-relaxed text-neutral-500">
                          {maskKyptronixForAdmin(item.body)}
                        </p>
                      </>
                    ) : (
                      <p className="m-0 text-sm text-neutral-700">{maskKyptronixForAdmin(item.body)}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-stretch gap-2">
                    {fastCode && !isAutoTeb ? (
                      <Link
                        href={buildClaimedMapSitePath({ fastCode })}
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-neutral-200 px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                      >
                        Open Mapsite
                      </Link>
                    ) : null}
                    {isAutoTeb && autoTebStatus !== "approved" ? (
                      <button
                        type="button"
                        data-testid={`auto-teb-approve-${item.id}`}
                        disabled={pending && pendingId === item.id}
                        onClick={() => approve(item.id)}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--talis-nav-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--talis-nav-blue-hover)] disabled:opacity-50"
                      >
                        Approve
                      </button>
                    ) : null}
                    {unread ? (
                      <button
                        type="button"
                        disabled={pending && pendingId === item.id}
                        onClick={() => markRead(item.id)}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-neutral-900 px-3 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

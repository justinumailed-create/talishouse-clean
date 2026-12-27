"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DASHBOARD_HASH_SECTIONS,
  DASHBOARD_SECTION_PARAM,
  isRetiredDashboardHash,
} from "@/lib/admin-dashboard-sections";

/**
 * Links inside the dashboard sections (and older bookmarks) point at anchors such
 * as /admin/dashboard#leads-to-approve. Retired anchors land on the Overview.
 * Remaining section anchors still open the matching ?section= view.
 */
export default function DashboardHashRedirect() {
  const router = useRouter();
  useEffect(() => {
    const go = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (isRetiredDashboardHash(hash)) {
        router.replace("/admin/dashboard");
        return;
      }
      const id = DASHBOARD_HASH_SECTIONS[hash];
      if (!id) return;
      const params = new URLSearchParams(window.location.search);
      params.set(DASHBOARD_SECTION_PARAM, id);
      router.replace(`/admin/dashboard?${params.toString()}`);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [router]);
  return null;
}

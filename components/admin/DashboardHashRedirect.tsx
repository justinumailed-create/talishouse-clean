"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DASHBOARD_HASH_SECTIONS, DASHBOARD_SECTION_PARAM } from "@/lib/admin-dashboard-sections";

/**
 * Links inside the dashboard sections (and older bookmarks) point at anchors such
 * as /admin/dashboard#leads-to-approve. Sections now open one at a time, so send
 * those anchors to the matching ?section= view and keep the other query values.
 */
export default function DashboardHashRedirect() {
  const router = useRouter();
  useEffect(() => {
    const go = () => {
      const hash = window.location.hash.replace(/^#/, "");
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

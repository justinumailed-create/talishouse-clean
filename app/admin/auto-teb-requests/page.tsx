import { redirect } from "next/navigation";
import { requireAdminScopePage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/** Retired Auto TEB admin screen. Requests stay on Notifications. */
export default async function AdminAutoTebRequestsPage() {
  await requireAdminScopePage("dashboard");
  redirect("/admin/notifications");
}

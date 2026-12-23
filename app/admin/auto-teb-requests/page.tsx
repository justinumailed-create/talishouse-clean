import { requireAdminScopePage } from "@/lib/admin-auth";
import { listAdminNotifications } from "@/lib/talispros/admin-notifications";
import AdminNotificationsPanel from "@/components/admin/AdminNotificationsPanel";

export const dynamic = "force-dynamic";

/** Auto TEB requests only, using the same notifications store and Approve action. */
export default async function AdminAutoTebRequestsPage() {
  await requireAdminScopePage("dashboard");
  const { notifications, error } = await listAdminNotifications(100);

  return (
    <AdminNotificationsPanel
      autoTebOnly
      initialNotifications={notifications.filter((item) => item.type === "auto_teb_request")}
      loadError={error ?? null}
    />
  );
}

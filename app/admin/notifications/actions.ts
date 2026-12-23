"use server";

import { requireAdminPage } from "@/lib/admin-auth";
import {
  getAdminNotification,
  markAdminNotificationRead,
  updateAdminNotificationMetadata,
} from "@/lib/talispros/admin-notifications";
import { autoTebRequestStatus } from "@/lib/talispros/auto-teb-request";

export async function markNotificationReadAction(
  id: string,
): Promise<{ success: boolean; error?: string }> {
  await requireAdminPage();
  return markAdminNotificationRead(id);
}

export async function approveAutoTebRequestAction(
  id: string,
): Promise<{ success: boolean; error?: string; approvedAt?: string }> {
  await requireAdminPage();
  const loaded = await getAdminNotification(id);
  if (!loaded.ok) return { success: false, error: loaded.error };
  const notification = loaded.notification;
  if (!notification || notification.type !== "auto_teb_request") {
    return { success: false, error: "Auto TEB request not found." };
  }
  if (autoTebRequestStatus(notification.metadata) === "approved") {
    const approvedAt =
      typeof notification.metadata.approvedAt === "string"
        ? notification.metadata.approvedAt
        : new Date().toISOString();
    return { success: true, approvedAt };
  }

  const approvedAt = new Date().toISOString();
  const saved = await updateAdminNotificationMetadata(id, {
    ...notification.metadata,
    status: "approved",
    approvedAt,
  });
  if (!saved.success) return saved;
  return { success: true, approvedAt };
}

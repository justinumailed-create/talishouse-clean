import { redirect } from "next/navigation";
import { requireAdminScopePage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/** Retired Follow Ups screen. Old bookmarks land on the admin dashboard. */
export default async function FollowUpsPage() {
  await requireAdminScopePage("dashboard");
  redirect("/admin/dashboard");
}

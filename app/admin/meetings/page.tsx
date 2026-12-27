import { redirect } from "next/navigation";
import { requireAdminScopePage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/** Retired meetings index. Old bookmarks land on the admin dashboard. */
export default async function MeetingsIndexPage() {
  await requireAdminScopePage("dashboard");
  redirect("/admin/dashboard");
}

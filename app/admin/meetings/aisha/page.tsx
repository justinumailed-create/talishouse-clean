import { redirect } from "next/navigation";
import { requireAdminScopePage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/** Retired Meetings by Aisha screen. Old bookmarks land on the admin dashboard. */
export default async function MeetingsAishaPage() {
  await requireAdminScopePage("dashboard");
  redirect("/admin/dashboard");
}

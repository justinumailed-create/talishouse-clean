import { redirect } from "next/navigation";
import { requireAdminScopePage } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/** Retired To-dos screen. Old bookmarks land on the admin dashboard. */
export default async function TodosPage() {
  await requireAdminScopePage("dashboard");
  redirect("/admin/dashboard");
}

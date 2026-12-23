import AutoTebAssignFastCode from "@/components/talispros/auto-teb/AutoTebAssignFastCode";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/mapsites/auto-teb/fast-code");
}

/** Assign or open a FAST Code after seeing how an Auto TEB is made. */
export default function AutoTebAssignFastCodePage() {
  return <AutoTebAssignFastCode />;
}

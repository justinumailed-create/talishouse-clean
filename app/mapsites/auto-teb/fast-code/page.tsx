import AutoTebAssignFastCode from "@/components/talispros/auto-teb/AutoTebAssignFastCode";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/mapsites/auto-teb/fast-code");
}

/** Assign or enter a FAST Code before requesting an Auto TEB. */
export default function AutoTebAssignFastCodePage() {
  return <AutoTebAssignFastCode />;
}

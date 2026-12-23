import AutoTebProcess from "@/components/talispros/auto-teb/AutoTebProcess";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/mapsites/auto-teb");
}

/** Visual walkthrough of how an Auto TEB Listings eBook is made. */
export default function AutoTebProcessPage() {
  return <AutoTebProcess />;
}

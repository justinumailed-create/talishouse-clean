import MarketsMapOrGate from "@/components/talisu/MarketsMapOrGate";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/markets");
}

/**
 * Do More: the Talismaps™ map (formerly Markets).
 * Open to everyone. USA Pins and Canada Pins open their own pins maps. Service Agreement links
 * to the existing contract page.
 */
export default function TalisUMarketsPage() {
  return <MarketsMapOrGate region="ca" />;
}

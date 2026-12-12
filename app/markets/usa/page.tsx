import MarketsMapOrGate from "@/components/talisu/MarketsMapOrGate";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/markets/usa");
}

/**
 * Do More, USA: native Talismaps™ map of the 30 US market PINs.
 * Open to everyone, same as /markets. No redirect or link to Taliswebs.
 * The USA and Canada buttons on this page go to Claim.
 */
export default function TalisUUsMarketsPage() {
  return <MarketsMapOrGate region="us" />;
}

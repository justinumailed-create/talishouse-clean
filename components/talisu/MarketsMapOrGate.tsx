import TalisUMarketsMapApp from "@/components/talisu/TalisUMarketsMapApp";
import type { MarketsRegion } from "@/components/talisu/TalisUMarketsMapApp";

/**
 * Do More map. Open to everyone: no password and no admin session.
 * USA and Canada on this page go to Claim. The Service Agreement link
 * opens the existing contract page, which keeps its agent-code gate.
 */
export default function MarketsMapOrGate({ region }: { region: MarketsRegion }) {
  return <TalisUMarketsMapApp region={region} />;
}

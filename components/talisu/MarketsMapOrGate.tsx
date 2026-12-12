import TalisUMarketsMapApp from "@/components/talisu/TalisUMarketsMapApp";
import type { MarketsRegion } from "@/components/talisu/TalisUMarketsMapApp";

/**
 * Do More map. Open to everyone: no password and no admin session.
 * USA Pins and Canada Pins on this page open their own pins maps. The Service Agreement link
 * opens the existing contract page, which keeps its agent-code gate.
 */
export default function MarketsMapOrGate({ region }: { region: MarketsRegion }) {
  return <TalisUMarketsMapApp region={region} />;
}

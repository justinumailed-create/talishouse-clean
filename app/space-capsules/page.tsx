import TalisUMktsHeader from "@/components/talisu/TalisUMktsHeader";
import IncomeUnitsCard from "@/components/talispros/space-capsules/IncomeUnitsCard";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/space-capsules");
}

/**
 * Do More: Space Capsules (Arun, Dec 14). Shows Income Units, Proposal by
 * Webster, moved here from the Build Mapsite map card.
 */
export default function SpaceCapsulesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-neutral-100">
      <TalisUMktsHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <IncomeUnitsCard />
      </main>
    </div>
  );
}

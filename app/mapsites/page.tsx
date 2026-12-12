import DemoMapsitesPanel from "@/components/talispros/demo-mapsite/DemoMapsitesPanel";
import { pageMetadata } from "@/lib/seo/page-metadata";

export async function generateMetadata() {
  const meta = await pageMetadata("/mapsites");
  // Internal marketing page: keep SEO tags, but never index it.
  return { ...meta, robots: { index: false, follow: false } };
}

export const dynamic = "force-dynamic";

export default function MapsitesPage() {
  return <DemoMapsitesPanel />;
}

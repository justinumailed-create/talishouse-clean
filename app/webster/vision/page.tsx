import { pageMetadata } from "@/lib/seo/page-metadata";
import { ownershipTopicFromId } from "@/lib/talispros/ownership-contact";
import DiscussProjectClient from "@/components/talisu/DiscussProjectClient";

export async function generateMetadata() {
  return pageMetadata("/webster/vision");
}

/**
 * The Project Vision page with Webster's portrait on the left. The "Talk to
 * Webster" buttons on /talisu/discuss and /vision open it. Its own button
 * scrolls to the form and never starts a call.
 */
export default async function WebsterVisionPage({
  searchParams,
}: {
  searchParams?: Promise<{ topic?: string | string[]; code?: string | string[] }>;
}) {
  const query = (await searchParams) ?? {};
  const raw = query.topic;
  const rawCode = query.code;
  const topic = ownershipTopicFromId(Array.isArray(raw) ? raw[0] : raw);
  const code = (Array.isArray(rawCode) ? rawCode[0] : rawCode)?.trim() || null;
  return <DiscussProjectClient topic={topic} code={code} variant="webster" />;
}

import { transcriptParts } from "@/lib/talispros/transcript-brand";

/** Shown text of an agent line. The audio keeps the original words. */
export default function AgentTranscriptLine({
  text,
  linkSite = true,
}: {
  text: string;
  /** Standalone bot pages keep the site name as text, with no link. */
  linkSite?: boolean;
}) {
  return transcriptParts(text).map((part, index) =>
    part.kind === "link" && linkSite ? (
      <a
        key={index}
        href="https://tsplits.com"
        className="guide-site-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        tsplits.com
      </a>
    ) : (
      <span key={index}>{part.kind === "link" ? "tsplits.com" : part.text}</span>
    ),
  );
}

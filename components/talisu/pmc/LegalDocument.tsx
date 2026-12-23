import type { ReactNode } from "react";
import { legalSectionId, type LegalBlock, type LegalSection } from "@/lib/talisu/pmc-legal";

export type LegalTextRenderer = (
  text: string,
  ctx: { section: LegalSection; index: number },
) => ReactNode | undefined;

function Block({
  block,
  section,
  index,
  renderText,
}: {
  block: LegalBlock;
  section: LegalSection;
  index: number;
  renderText?: LegalTextRenderer;
}) {
  if (typeof block === "string") {
    const custom = renderText?.(block, { section, index });
    if (custom === null) return null;
    return <p>{custom === undefined ? block : custom}</p>;
  }
  if ("list" in block) {
    return (
      <ul className="list-disc space-y-1.5 pl-5">
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <ol className="list-[lower-alpha] space-y-1.5 pl-5">
      {block.lettered.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ol>
  );
}

/** Numbered legal sections (Service Agreement / ToS / Privacy Policy). */
export default function LegalDocument({
  sections,
  intro,
  compact = false,
  renderText,
}: {
  sections: LegalSection[];
  intro?: string;
  compact?: boolean;
  /** Optional: replace a plain text block (for example to show fillable fields in place of blanks). */
  renderText?: LegalTextRenderer;
}) {
  return (
    <div className={`space-y-7 text-[15px] leading-relaxed text-neutral-700 ${compact ? "text-[14px]" : ""}`}>
      {intro ? <p className="text-neutral-800">{intro}</p> : null}
      {sections.map((s) => (
        <section
          key={legalSectionId(s)}
          id={legalSectionId(s)}
          data-testid={s.id ? `legal-${s.id}` : undefined}
          className={`scroll-mt-24 ${s.draft ? "rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-5" : ""}`}
        >
          <h2 className="mb-2.5 flex flex-wrap items-baseline gap-2 text-lg font-bold text-neutral-900">
            {s.n != null ? <span className="text-[#0069CF]">{s.n}.</span> : null}
            {s.title}
            {s.draft ? (
              <span className="rounded-md bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900 tsplits-btn tsplits-btn-amber">
                {s.draft}
              </span>
            ) : null}
          </h2>
          <div className="space-y-3">
            {s.blocks.map((b, i) => (
              <Block key={i} block={b} section={s} index={i} renderText={renderText} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

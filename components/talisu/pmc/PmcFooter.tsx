import Link from "next/link";

/**
 * Back / Next row on PMC sequence pages that have a previous or next step.
 */
export default function PmcFooter({
  labels,
  back,
  next,
}: {
  labels: {
    back: string;
  };
  fastCode?: string | null;
  back?: { href: string } | null;
  next?: { href: string; label: string } | null;
}) {
  if (!back && !next) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-6">
        {back ? (
          <Link
            href={back.href}
            className="rounded-md border border-black/15 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:border-[#0069CF] hover:text-[#0069CF] tsplits-btn tsplits-btn-white"
          >
            ← {labels.back}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={next.href}
            data-testid="pmc-next"
            className="group inline-flex items-center gap-2 rounded-md bg-[#0069CF] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#0069CF]/25 transition hover:bg-[#0058ad] tsplits-btn tsplits-btn-blue-deep"
          >
            {next.label}
            <span className="transition group-hover:translate-x-0.5">→</span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}

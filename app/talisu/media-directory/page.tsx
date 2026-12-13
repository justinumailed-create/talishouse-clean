import { pageMetadata } from "@/lib/seo/page-metadata";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dictionaries";
import MediaDirectoryClient from "@/components/talisu/pmc/MediaDirectoryClient";
import { pmcMediaRows } from "@/lib/talisu/pmc-media-directory";

export async function generateMetadata() {
  return pageMetadata("/talisu/media-directory");
}

/**
 * Standalone Media Directory (Arun, Dec 13): reached only from the Register
 * "promote it globally" link. No step bar, no step label, no Back / Next.
 */
export default async function MediaDirectoryPage() {
  const t = getDictionary(await getLocale()).pmc;

  return (
    <div data-testid="pmc-media-directory" className="pmc-page">
      <section className="bg-gradient-to-br from-[#06182f] to-[#0069CF] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14">
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{t.media.title}</h1>
          <div className="mt-5 max-w-3xl space-y-3 text-[16px] leading-relaxed text-white/85">
            {t.media.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="font-semibold text-white">{t.media.syndicationNote}</p>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6">
        <MediaDirectoryClient rows={pmcMediaRows()} />
      </section>
    </div>
  );
}

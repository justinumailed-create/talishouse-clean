import { isMattedSpreadPage } from "@/lib/talisbooks/viewer/spread-layout";
import TalisBooksMapsPageView from "@/components/talisbooks/viewer/TalisBooksMapsPageView";
import {
  TALISBOOKS_COVER_TEMPLATES,
  type TalisBooksCoverTemplateId,
} from "@/lib/talisbooks/covers";
import TalisBooksCoverPreview from "@/components/talisbooks/covers/TalisBooksCoverPreview";
import type { TalisBooksViewerPage } from "@/lib/talisbooks/viewer";
import {
  RM22_BLEED_CAPTION,
  RM22_BLEED_TITLE,
  RM22_BLEED_TITLE_SHADOW,
  RM22_INTRINSIC_BODY,
  RM22_INTRINSIC_CAPTION,
  RM22_INTRINSIC_SIGNOFF,
  RM22_INTRINSIC_TITLE,
  RM22_LEFT_LEAF_PAGE,
  RM22_RIGHT_LEAF_PAGE,
  boxToPagePercent,
  fontSizeCqh,
} from "@/lib/talisbooks/rm22-layout";
import { isRm22PhotoPlaceholderUrl } from "@/lib/talisbooks/rm22-template";

interface TalisBooksPageRendererProps {
  page: TalisBooksViewerPage;
}

function resolveCoverTemplateId(id?: TalisBooksCoverTemplateId) {
  if (id && id in TALISBOOKS_COVER_TEMPLATES) {
    return id;
  }
  return "vista-overlay" as const;
}

function AgentIntroPageView({ page }: { page: TalisBooksViewerPage }) {
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--agent-intro">
      <div
        className="talisbooks-viewer-page__logo-band"
        style={
          page.brokerageLogoUrl
            ? { backgroundImage: `url(${page.brokerageLogoUrl})` }
            : undefined
        }
      >
        <div className="talisbooks-viewer-page__logo-scrim">
          <p className="talisbooks-viewer-page__logo-label">Brokerage</p>
          <p className="talisbooks-viewer-page__logo-name">{page.brokerageName}</p>
        </div>
      </div>

      <div className="talisbooks-viewer-page__agent-grid">
        <div className="talisbooks-viewer-page__portrait-col">
          <div
            className="talisbooks-viewer-page__portrait"
            style={
              page.agentPhotoUrl
                ? { backgroundImage: `url(${page.agentPhotoUrl})` }
                : undefined
            }
          />
          <p className="talisbooks-viewer-page__agent-name">{page.agentName}</p>
          {page.agentTitle ? (
            <p className="talisbooks-viewer-page__agent-role">{page.agentTitle}</p>
          ) : null}
          {page.agentPhone ? (
            <p className="talisbooks-viewer-page__agent-contact">{page.agentPhone}</p>
          ) : null}
          {page.agentEmail ? (
            <p className="talisbooks-viewer-page__agent-contact">{page.agentEmail}</p>
          ) : null}
        </div>

        <div className="talisbooks-viewer-page__mission-col">
          <p className="talisbooks-viewer-page__eyebrow">Slogan & Mission</p>
          {page.slogan ? (
            <h2 className="talisbooks-viewer-page__slogan">{page.slogan}</h2>
          ) : null}
          {page.mission ? (
            <p className="talisbooks-viewer-page__mission">{page.mission}</p>
          ) : null}
          {page.brokerageLine ? (
            <p className="talisbooks-viewer-page__meta">{page.brokerageLine}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AgentSummaryPageView({ page }: { page: TalisBooksViewerPage }) {
  const brokerageLabel =
    page.brokerageName?.trim() || page.brokerageLine?.trim() || "Brokerage Name";
  const backgroundUrl = page.heroImageUrl?.trim() || "";

  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--agent-summary",
        backgroundUrl ? "talisbooks-viewer-page--agent-summary-has-bg" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {backgroundUrl ? (
        <div
          className="talisbooks-viewer-page__summary-bg"
          style={{ backgroundImage: `url(${backgroundUrl})` }}
          aria-hidden="true"
        />
      ) : null}
      <div className="talisbooks-viewer-page__summary-content">
        <header className="talisbooks-viewer-page__summary-header">
          <div
            className="talisbooks-viewer-page__summary-header-logo"
            style={
              page.brokerageLogoUrl
                ? { backgroundImage: `url(${page.brokerageLogoUrl})` }
                : undefined
            }
            aria-hidden={!page.brokerageLogoUrl}
          />
          <p className="talisbooks-viewer-page__summary-header-name">
            {brokerageLabel}
          </p>
        </header>

        <div className="talisbooks-viewer-page__summary-agent">
          <div
            className="talisbooks-viewer-page__summary-agent-photo"
            style={
              page.agentPhotoUrl
                ? { backgroundImage: `url(${page.agentPhotoUrl})` }
                : undefined
            }
          />
          <div className="talisbooks-viewer-page__summary-agent-copy">
            <h2 className="talisbooks-viewer-page__summary-agent-name">
              {page.agentName?.trim() || "Agent Name"}
            </h2>
            {page.agentTitle?.trim() ? (
              <p className="talisbooks-viewer-page__summary-agent-title">
                {page.agentTitle.trim()}
              </p>
            ) : null}
            <div className="talisbooks-viewer-page__summary-agent-contacts">
              {page.agentPhone?.trim() ? (
                <p className="talisbooks-viewer-page__summary-agent-contact">
                  {page.agentPhone.trim()}
                </p>
              ) : null}
              {page.agentEmail?.trim() ? (
                <p className="talisbooks-viewer-page__summary-agent-contact">
                  {page.agentEmail.trim()}
                </p>
              ) : null}
            </div>
            {page.slogan?.trim() ? (
              <p className="talisbooks-viewer-page__summary-agent-slogan">
                {page.slogan.trim()}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateCaptionBar({
  text,
  style,
  spreadLeaf,
}: {
  text: string;
  style: { left: string; top: string; width: string; height: string };
  spreadLeaf?: "left" | "right";
}) {
  const trimmed = text.trim();
  return (
    <div
      className={[
        "talisbooks-viewer-page__template-caption",
        spreadLeaf ? "talisbooks-viewer-page__template-caption--spread" : "",
        spreadLeaf ? `talisbooks-viewer-page__template-caption--${spreadLeaf}` : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={spreadLeaf ? undefined : style}
    >
      {trimmed ? <p>{trimmed}</p> : null}
    </div>
  );
}

function SplitCopyLeftView({ page }: { page: TalisBooksViewerPage }) {
  const rawUrl = page.heroImageUrl?.trim() || "";
  const imageUrl = isRm22PhotoPlaceholderUrl(rawUrl) ? "" : rawUrl;
  const caption = page.title?.trim() || "";
  const captionPos = boxToPagePercent(RM22_INTRINSIC_CAPTION.box, RM22_LEFT_LEAF_PAGE);
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--split-copy talisbooks-viewer-page--split-copy-left">
      {imageUrl ? (
        <img
          className="talisbooks-viewer-page__split-image"
          src={imageUrl}
          alt=""
          draggable={false}
        />
      ) : (
        <div className="talisbooks-viewer-page__split-image-empty" aria-hidden="true" />
      )}
      <TemplateCaptionBar
        text={caption}
        style={captionPos}
      />
    </div>
  );
}

function SplitCopyRightView({ page }: { page: TalisBooksViewerPage }) {
  const titlePos = boxToPagePercent(RM22_INTRINSIC_TITLE.box, RM22_RIGHT_LEAF_PAGE);
  const bodyPos = boxToPagePercent(RM22_INTRINSIC_BODY.box, RM22_RIGHT_LEAF_PAGE);
  const signoffPos = boxToPagePercent(RM22_INTRINSIC_SIGNOFF.box, RM22_RIGHT_LEAF_PAGE);
  const title = page.title?.trim() || "Intrinsic Value";
  const body = page.body?.trim() || "";
  const signoff = page.signoff?.trim() || "";
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--split-copy talisbooks-viewer-page--split-copy-right">
      <h2
        className="talisbooks-viewer-page__split-title"
        style={{
          ...titlePos,
          fontSize: fontSizeCqh(RM22_INTRINSIC_TITLE.style.fontSize),
          lineHeight: fontSizeCqh(RM22_INTRINSIC_TITLE.style.lineHeight),
        }}
      >
        {title}
      </h2>
      <p
        className="talisbooks-viewer-page__split-body"
        style={{
          ...bodyPos,
          fontSize: fontSizeCqh(RM22_INTRINSIC_BODY.style.fontSize),
          lineHeight: fontSizeCqh(RM22_INTRINSIC_BODY.style.lineHeight),
        }}
      >
        {body}
      </p>
      {signoff ? (
        <p
          className="talisbooks-viewer-page__split-signoff"
          style={{
            ...signoffPos,
            fontSize: fontSizeCqh(RM22_INTRINSIC_SIGNOFF.style.fontSize),
            lineHeight: fontSizeCqh(RM22_INTRINSIC_SIGNOFF.style.lineHeight),
          }}
        >
          {signoff}
        </p>
      ) : null}
    </div>
  );
}

function TemplateSpreadOverlays({
  page,
  leaf,
}: {
  page: TalisBooksViewerPage;
  leaf: "left" | "right";
}) {
  const role = page.templateRole;
  if (!role || role === "product-sheet" || role === "intrinsic") return null;
  const heading = role === "photo-caption" ? "" : page.title?.trim() || "";
  const caption =
    role === "photo-caption"
      ? page.title?.trim() || ""
      : page.body?.trim() || "";
  const pageBox = leaf === "right" ? RM22_RIGHT_LEAF_PAGE : RM22_LEFT_LEAF_PAGE;
  const titlePos = boxToPagePercent(RM22_BLEED_TITLE.box, pageBox);
  const captionPos = boxToPagePercent(RM22_BLEED_CAPTION.box, pageBox);
  return (
    <>
      {heading ? (
        <p
          className="talisbooks-viewer-page__template-bleed-title"
          style={{
            ...titlePos,
            fontSize: fontSizeCqh(RM22_BLEED_TITLE.style.fontSize),
            lineHeight: fontSizeCqh(RM22_BLEED_TITLE.style.lineHeight),
            color: RM22_BLEED_TITLE.style.color,
            textShadow: RM22_BLEED_TITLE_SHADOW,
          }}
        >
          {heading}
        </p>
      ) : null}
      <TemplateCaptionBar
        text={caption}
        style={captionPos}
        spreadLeaf={leaf}
      />
    </>
  );
}

function AdvertisementKicker({ page }: { page: TalisBooksViewerPage }) {
  if (!page.advertisement) return null;
  return (
    <p className="talisbooks-viewer-page__ad-kicker">
      {page.advertisementLabel?.trim() || "Advertisement"}
    </p>
  );
}

function FacingPageView({ page }: { page: TalisBooksViewerPage }) {
  const captionsEnabled = page.captionsEnabled === true;
  const skipped = page.captionSkipped === true;
  const captionText = skipped ? "" : page.title?.trim() || "";
  const showCaptionSlot = captionsEnabled;
  const imageUrl = page.heroImageUrl?.trim() || "";

  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--facing",
        captionsEnabled ? "talisbooks-viewer-page--facing-captions" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <AdvertisementKicker page={page} />
      <div className="talisbooks-viewer-page__facing-stage">
        {imageUrl ? (
          <img
            className="talisbooks-viewer-page__facing-image"
            src={imageUrl}
            alt={page.title || "Property"}
            draggable={false}
          />
        ) : (
          <div className="talisbooks-viewer-page__facing-empty" aria-hidden="true" />
        )}
      </div>
      {showCaptionSlot ? (
        <div
          className={[
            "talisbooks-viewer-page__facing-caption",
            page.captionAlign === "left"
              ? "talisbooks-viewer-page__facing-caption--left"
              : "talisbooks-viewer-page__facing-caption--right",
            skipped || !captionText
              ? "talisbooks-viewer-page__facing-caption--empty"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {captionText ? <p>{captionText}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function ContinuousSpreadPageView({ page }: { page: TalisBooksViewerPage }) {
  const captionsEnabled = page.captionsEnabled === true;
  const skipped = page.captionSkipped === true;
  const captionText = skipped ? "" : page.title?.trim() || "";
  const leaf = page.layout === "centerfold_right" ? "right" : "left";
  const rawUrl = page.spreadImageUrl?.trim() || page.heroImageUrl?.trim() || "";
  const imageUrl = isRm22PhotoPlaceholderUrl(rawUrl) ? "" : rawUrl;
  const showCaptionText = Boolean(captionText) && leaf === "left";
  const templateOverlay = Boolean(page.templateId && page.templateRole);

  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--spread-mat",
        `talisbooks-viewer-page--spread-${leaf}`,
        captionsEnabled ? "talisbooks-viewer-page--spread-captions" : "",
        templateOverlay ? "talisbooks-viewer-page--template-spread" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="talisbooks-viewer-page__spread-stage">
        {imageUrl ? (
          <img
            className="talisbooks-viewer-page__spread-image"
            src={imageUrl}
            alt={page.title || "Property spread"}
            draggable={false}
          />
        ) : (
          <div
            className="talisbooks-viewer-page__split-image-empty"
            aria-hidden="true"
          />
        )}
        {templateOverlay ? (
          <TemplateSpreadOverlays page={page} leaf={leaf} />
        ) : null}
      </div>
      {captionsEnabled && !templateOverlay ? (
        <div
          className={[
            "talisbooks-viewer-page__spread-caption",
            leaf === "right" || skipped || !captionText
              ? "talisbooks-viewer-page__spread-caption--empty"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {showCaptionText ? <p>{captionText}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function GlobalContentPageView({ page }: { page: TalisBooksViewerPage }) {
  const leaf = page.brochureLeaf === "right" ? "right" : "left";
  const imageUrl = page.spreadImageUrl?.trim() || page.heroImageUrl?.trim() || "";
  return (
    <div
      className={[
        "talisbooks-viewer-page",
        "talisbooks-viewer-page--global-content",
        `talisbooks-viewer-page--spread-${leaf}`,
      ].join(" ")}
    >
      <AdvertisementKicker page={page} />
      <div className="talisbooks-viewer-page__global-hero">
        {imageUrl ? (
          <img
            className="talisbooks-viewer-page__global-spread-image"
            src={imageUrl}
            alt=""
            draggable={false}
          />
        ) : null}
        <div className="talisbooks-viewer-page__global-overlay">
          {page.title?.trim() ? (
            <p className="talisbooks-viewer-page__global-title">{page.title}</p>
          ) : null}
          {page.body?.trim() ? (
            <p className="talisbooks-viewer-page__global-caption">{page.body}</p>
          ) : null}
          {page.pricingLine?.trim() ? (
            <p className="talisbooks-viewer-page__global-price">{page.pricingLine}</p>
          ) : null}
          {page.disclaimer?.trim() ? (
            <p className="talisbooks-viewer-page__global-disclaimer">
              {page.disclaimer}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function CustomContentPageView({ page }: { page: TalisBooksViewerPage }) {
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--custom-content">
      <AdvertisementKicker page={page} />
      <div
        className="talisbooks-viewer-page__custom-logo"
        style={
          page.brokerageLogoUrl
            ? { backgroundImage: `url(${page.brokerageLogoUrl})` }
            : undefined
        }
        aria-hidden={!page.brokerageLogoUrl}
      />
      <p className="talisbooks-viewer-page__custom-name">
        {page.brokerageName?.trim() || page.title}
      </p>
      {page.agentName?.trim() ? (
        <p className="talisbooks-viewer-page__custom-agent">{page.agentName}</p>
      ) : null}
      {page.agentTitle?.trim() ? (
        <p className="talisbooks-viewer-page__custom-role">{page.agentTitle}</p>
      ) : null}
      {page.body?.trim() ? (
        <p className="talisbooks-viewer-page__custom-body">{page.body}</p>
      ) : null}
    </div>
  );
}

function PropertyContentPageView({ page }: { page: TalisBooksViewerPage }) {
  if (page.layout === "split_copy_left") {
    return <SplitCopyLeftView page={page} />;
  }
  if (page.layout === "split_copy_right") {
    return <SplitCopyRightView page={page} />;
  }
  if (page.layout === "facing") {
    return <FacingPageView page={page} />;
  }
  if (isMattedSpreadPage(page)) {
    return <ContinuousSpreadPageView page={page} />;
  }
  if (page.layout === "global_content") {
    return <GlobalContentPageView page={page} />;
  }
  if (page.layout === "custom_content") {
    return <CustomContentPageView page={page} />;
  }

  const layout = page.layout ?? "caption";

  if (layout === "quote") {
    const essay = (page.body?.trim().length ?? 0) > 160;
    return (
      <div
        className={[
          "talisbooks-viewer-page",
          "talisbooks-viewer-page--quote",
          essay ? "talisbooks-viewer-page--essay" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="talisbooks-viewer-page__quote-frame">
          {page.title?.trim() ? (
            <p className="talisbooks-viewer-page__quote-eyebrow">{page.title}</p>
          ) : null}
          {page.body?.trim() ? (
            <p className="talisbooks-viewer-page__quote-body">{page.body}</p>
          ) : (
            <p className="talisbooks-viewer-page__quote-body talisbooks-viewer-page__quote-body--empty">
              Add an intro write-up…
            </p>
          )}
        </div>
      </div>
    );
  }

  const isBleed =
    layout === "full_bleed" ||
    layout === "centerfold_left" ||
    layout === "centerfold_right" ||
    layout === "parting";
  const isCenterfold =
    layout === "centerfold_left" || layout === "centerfold_right";
  const usesContinuousSpread = Boolean(isCenterfold && page.spreadImageUrl);
  const heroUrl = usesContinuousSpread ? page.spreadImageUrl : page.heroImageUrl;
  // One caption per centerfold — live on the right page only.
  const showCaption =
    Boolean(page.title?.trim() || page.body?.trim()) &&
    layout !== "centerfold_left";

  if (isBleed) {
    const exact = page.exactPdfPage === true;
    return (
      <div
        className={[
          "talisbooks-viewer-page",
          "talisbooks-viewer-page--property",
          "talisbooks-viewer-page--bleed",
          exact ? "talisbooks-viewer-page--exact-pdf" : "",
          layout === "centerfold_left" ? "talisbooks-viewer-page--fold-left" : "",
          layout === "centerfold_right" ? "talisbooks-viewer-page--fold-right" : "",
          usesContinuousSpread ? "talisbooks-viewer-page--fold-continuous" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <div
          className="talisbooks-viewer-page__bleed-hero"
          style={
            heroUrl
              ? { backgroundImage: `url(${heroUrl})` }
              : {
                  backgroundImage:
                    "linear-gradient(145deg, #1c1917 0%, #44403c 48%, #a8a29e 100%)",
                }
          }
        />
        {!exact && showCaption ? (
          <div className="talisbooks-viewer-page__bleed-caption">
            {page.title?.trim() ? (
              <h2 className="talisbooks-viewer-page__title">{page.title}</h2>
            ) : null}
            {page.body?.trim() ? (
              <p className="talisbooks-viewer-page__body-text">{page.body}</p>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--property">
      <div
        className={[
          "talisbooks-viewer-page__hero",
          page.imageFit === "contain" ? "talisbooks-viewer-page__hero--contain" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={
          page.heroImageUrl
            ? { backgroundImage: `url(${page.heroImageUrl})` }
            : {
                backgroundImage:
                  "linear-gradient(145deg, #1c1917 0%, #44403c 48%, #a8a29e 100%)",
              }
        }
      />
      <div className="talisbooks-viewer-page__caption">
        <h2 className="talisbooks-viewer-page__title">{page.title}</h2>
        {page.body ? <p className="talisbooks-viewer-page__body-text">{page.body}</p> : null}
      </div>
    </div>
  );
}

function ComposedCoverPageView({ page }: { page: TalisBooksViewerPage }) {
  const hero = page.heroImageUrl?.trim() || "";
  const logo = page.brokerageLogoUrl?.trim() || "";
  const name = page.brokerageName?.trim() || page.title;
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--composed-cover">
      {hero ? (
        <img
          className="talisbooks-viewer-page__composed-hero"
          src={hero}
          alt=""
          draggable={false}
        />
      ) : (
        <div className="talisbooks-viewer-page__composed-hero talisbooks-viewer-page__composed-hero--empty" />
      )}
      <div className="talisbooks-viewer-page__composed-scrim">
        {logo ? (
          <img
            className={[
              "talisbooks-viewer-page__composed-logo",
              page.logoPlate === "none"
                ? "talisbooks-viewer-page__composed-logo--plain"
                : page.logoPlate === "dark"
                  ? "talisbooks-viewer-page__composed-logo--dark"
                  : "talisbooks-viewer-page__composed-logo--plate",
            ].join(" ")}
            src={logo}
            alt=""
            draggable={false}
          />
        ) : null}
        <h2 className="talisbooks-viewer-page__composed-name">{name}</h2>
        {page.subtitle?.trim() ? (
          <p className="talisbooks-viewer-page__composed-subtitle">{page.subtitle}</p>
        ) : null}
        {page.body?.trim() ? (
          <p className="talisbooks-viewer-page__composed-credit">{page.body}</p>
        ) : null}
      </div>
    </div>
  );
}

function TebCoverPageView({ page }: { page: TalisBooksViewerPage }) {
  if (page.composedCover) {
    return <ComposedCoverPageView page={page} />;
  }
  // Self-service / pinned / PDF covers: full-bleed art only (no agent chrome).
  if (page.heroImageUrl?.trim()) {
    return (
      <div className="talisbooks-viewer-page talisbooks-viewer-page--bleed talisbooks-viewer-page--exact-pdf talisbooks-viewer-page--cover-art">
        <div
          className="talisbooks-viewer-page__bleed-hero"
          style={{ backgroundImage: `url(${page.heroImageUrl})` }}
        />
      </div>
    );
  }

  const agencyName = page.brokerageName?.trim() || page.brokerageLine?.trim();
  const agentName = page.agentName?.trim();
  const hasAgency = Boolean(page.brokerageLogoUrl?.trim() || agencyName);
  const hasAgent = Boolean(agentName || page.agentPhotoUrl?.trim());

  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--teb-cover">
      <div className="talisbooks-viewer-page__teb-band talisbooks-viewer-page__teb-band--top">
        <h2 className="talisbooks-viewer-page__teb-title">{page.title}</h2>

        {hasAgency ? (
          <div className="talisbooks-viewer-page__teb-brand">
            {page.brokerageLogoUrl ? (
              <div
                className="talisbooks-viewer-page__teb-brand-logo"
                style={{ backgroundImage: `url(${page.brokerageLogoUrl})` }}
                aria-hidden="true"
              />
            ) : null}
            {agencyName ? (
              <p className="talisbooks-viewer-page__teb-brand-name">{agencyName}</p>
            ) : null}
          </div>
        ) : null}

        {hasAgent ? (
          <div className="talisbooks-viewer-page__teb-agent">
            {page.agentPhotoUrl ? (
              <div
                className="talisbooks-viewer-page__teb-agent-photo"
                style={{ backgroundImage: `url(${page.agentPhotoUrl})` }}
                aria-hidden="true"
              />
            ) : null}
            <div className="talisbooks-viewer-page__teb-agent-copy">
              {agentName ? (
                <p className="talisbooks-viewer-page__teb-agent-name">{agentName}</p>
              ) : null}
              {page.agentTitle?.trim() ? (
                <p className="talisbooks-viewer-page__teb-agent-title">
                  {page.agentTitle.trim()}
                </p>
              ) : null}
              {page.agentPhone?.trim() ? (
                <p className="talisbooks-viewer-page__teb-agent-contact">
                  {page.agentPhone.trim()}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="talisbooks-viewer-page__teb-hero">
        <div
          className="talisbooks-viewer-page__teb-hero-fallback"
          aria-hidden="true"
        />
      </div>
      <div className="talisbooks-viewer-page__teb-band talisbooks-viewer-page__teb-band--bottom">
        <p className="talisbooks-viewer-page__teb-caption">
          {page.subtitle ?? page.address ?? ""}
        </p>
      </div>
    </div>
  );
}

function ListingPageView({ page }: { page: TalisBooksViewerPage }) {
  const photo = page.heroImageUrl?.trim() || "";
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--listing">
      <div className="talisbooks-viewer-page__listing-visual">
        {photo ? (
          <img src={photo} alt="" draggable={false} />
        ) : (
          <div className="talisbooks-viewer-page__listing-visual-empty" />
        )}
      </div>
      <div className="talisbooks-viewer-page__listing-copy">
        {page.subtitle?.trim() ? (
          <p className="talisbooks-viewer-page__listing-kicker">{page.subtitle}</p>
        ) : null}
        <h2 className="talisbooks-viewer-page__listing-address">{page.title}</h2>
        {page.pricingLine?.trim() ? (
          <p className="talisbooks-viewer-page__listing-price">{page.pricingLine}</p>
        ) : null}
        {page.signoff?.trim() ? (
          <p className="talisbooks-viewer-page__listing-facts">{page.signoff}</p>
        ) : null}
        {page.body?.trim() ? (
          <p className="talisbooks-viewer-page__listing-body">{page.body}</p>
        ) : null}
        <footer className="talisbooks-viewer-page__listing-footer">
          <span>{page.brokerageName}</span>
          <span>{[page.agentPhone, page.slogan].filter(Boolean).join(" · ")}</span>
          <span className="talisbooks-viewer-page__listing-number">{page.pageNumber}</span>
        </footer>
      </div>
    </div>
  );
}

function EssayPageView({ page }: { page: TalisBooksViewerPage }) {
  const facts = [page.address, page.brokerageLine, page.agentPhone].filter(
    (line): line is string => Boolean(line?.trim()),
  );
  const sentences = (page.body || "").split(/(?<=\.)\s+/).filter(Boolean);
  const pull = sentences[0] || "";
  const rest = sentences.slice(1).join(" ");
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--essay">
      <p className="talisbooks-viewer-page__essay-kicker">{page.subtitle || "The brokerage"}</p>
      <h2 className="talisbooks-viewer-page__essay-title">{page.title}</h2>
      {pull ? <p className="talisbooks-viewer-page__essay-pull">{pull}</p> : null}
      {rest ? <p className="talisbooks-viewer-page__essay-body">{rest}</p> : null}
      {facts.length > 0 ? (
        <ul className="talisbooks-viewer-page__essay-facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ContactPageView({ page }: { page: TalisBooksViewerPage }) {
  const logo = page.brokerageLogoUrl?.trim() || "";
  const monogram = (page.brokerageName || page.title || "")
    .split(/\s+/)
    .filter((word) => word && !/^(the|of|and|realty|real|estate|group|inc)$/i.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--contact">
      <div
        className={[
          "talisbooks-viewer-page__contact-mark",
          page.logoPlate === "dark" ? "talisbooks-viewer-page__contact-mark--dark" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {logo ? (
          <img src={logo} alt="" draggable={false} />
        ) : (
          <span>{monogram || "RE"}</span>
        )}
      </div>
      <p className="talisbooks-viewer-page__contact-brokerage">{page.brokerageName}</p>
      <h2 className="talisbooks-viewer-page__contact-name">{page.agentName || page.title}</h2>
      {page.agentTitle?.trim() ? (
        <p className="talisbooks-viewer-page__contact-role">{page.agentTitle}</p>
      ) : null}
      {page.agentPhone?.trim() ? (
        <p className="talisbooks-viewer-page__contact-line">{page.agentPhone}</p>
      ) : null}
      {page.address?.trim() ? (
        <p className="talisbooks-viewer-page__contact-line">{page.address}</p>
      ) : null}
      {page.slogan?.trim() ? (
        <p className="talisbooks-viewer-page__contact-site">{page.slogan}</p>
      ) : null}
    </div>
  );
}

function ListingTileFooter({ page }: { page: TalisBooksViewerPage }) {
  return (
    <footer className="talisbooks-viewer-page__tiles-footer">
      <span>{page.brokerageName}</span>
      <span className="talisbooks-viewer-page__listing-number">{page.pageNumber}</span>
    </footer>
  );
}

function ListingHeading({ page }: { page: TalisBooksViewerPage }) {
  return (
    <header className="talisbooks-viewer-page__tiles-head">
      {page.subtitle?.trim() ? (
        <p className="talisbooks-viewer-page__listing-kicker">{page.subtitle}</p>
      ) : null}
      <h2 className="talisbooks-viewer-page__tiles-title">{page.title}</h2>
    </header>
  );
}

/** Quarter Page: up to four listings on one page. */
function QuarterListingsPageView({ page }: { page: TalisBooksViewerPage }) {
  const tiles = (page.tiles ?? []).slice(0, 4);
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--quarter">
      <ListingHeading page={page} />
      <div className="talisbooks-viewer-page__quarter-grid">
        {tiles.map((tile) => (
          <article key={tile.title + tile.place} className="talisbooks-viewer-page__quarter-card">
            <div className="talisbooks-viewer-page__quarter-photo">
              {tile.photoUrl ? <img src={tile.photoUrl} alt={tile.title} draggable={false} /> : null}
            </div>
            <p className="talisbooks-viewer-page__listing-kicker">{tile.place}</p>
            <h3 className="talisbooks-viewer-page__quarter-name">{tile.title}</h3>
            {tile.price ? <p className="talisbooks-viewer-page__quarter-price">{tile.price}</p> : null}
            {tile.facts ? <p className="talisbooks-viewer-page__quarter-facts">{tile.facts}</p> : null}
            {tile.line ? <p className="talisbooks-viewer-page__quarter-line">{tile.line}</p> : null}
          </article>
        ))}
      </div>
      <ListingTileFooter page={page} />
    </div>
  );
}

/** Classifieds: a page of small listings, two columns once there are more than eight. */
function ClassifiedsPageView({ page }: { page: TalisBooksViewerPage }) {
  const tiles = (page.tiles ?? []).slice(0, 12);
  const columns = tiles.length > 8 ? 2 : 1;
  const rows = Math.max(1, Math.ceil(tiles.length / columns));
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--classifieds">
      <ListingHeading page={page} />
      <ul
        className="talisbooks-viewer-page__classifieds-list"
        style={{
          gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))",
          gridTemplateRows: "repeat(" + rows + ", minmax(0, 1fr))",
        }}
      >
        {tiles.map((tile) => (
          <li key={tile.title + tile.place} className="talisbooks-viewer-page__classifieds-item">
            <div className="talisbooks-viewer-page__classifieds-thumb">
              {tile.photoUrl ? <img src={tile.photoUrl} alt={tile.title} draggable={false} /> : null}
            </div>
            <div className="talisbooks-viewer-page__classifieds-text">
              <p className="talisbooks-viewer-page__listing-kicker">
                {[tile.place, tile.facts, tile.pageRef ? "Page " + tile.pageRef : ""]
                  .filter(Boolean)
                  .join("  ·  ")}
              </p>
              {tile.price ? <p className="talisbooks-viewer-page__classifieds-price">{tile.price}</p> : null}
              {tile.line ? <p className="talisbooks-viewer-page__classifieds-line">{tile.line}</p> : null}
            </div>
          </li>
        ))}
      </ul>
      <ListingTileFooter page={page} />
    </div>
  );
}

/** More photos of one listing, three or four to a page. */
function PhotoGalleryPageView({ page }: { page: TalisBooksViewerPage }) {
  const images = (page.galleryImages ?? []).slice(0, 4);
  return (
    <div className="talisbooks-viewer-page talisbooks-viewer-page--gallery">
      <ListingHeading page={page} />
      <div
        className={
          "talisbooks-viewer-page__gallery-grid talisbooks-viewer-page__gallery-grid--" + images.length
        }
      >
        {images.map((url, index) => (
          <div key={url} className={"talisbooks-viewer-page__gallery-cell talisbooks-viewer-page__gallery-cell--" + (index + 1)}>
            <img src={url} alt={page.title} draggable={false} />
          </div>
        ))}
      </div>
      <ListingTileFooter page={page} />
    </div>
  );
}

export default function TalisBooksPageRenderer({ page }: TalisBooksPageRendererProps) {
  if (page.layout === "listing") {
    return <ListingPageView page={page} />;
  }
  if (page.layout === "essay") {
    return <EssayPageView page={page} />;
  }
  if (page.layout === "listing_quarter") {
    return <QuarterListingsPageView page={page} />;
  }
  if (page.layout === "listing_classifieds") {
    return <ClassifiedsPageView page={page} />;
  }
  if (page.layout === "photo_gallery") {
    return <PhotoGalleryPageView page={page} />;
  }
  if (page.layout === "contact") {
    return <ContactPageView page={page} />;
  }
  if (page.layout === "split_copy_left") {
    return <SplitCopyLeftView page={page} />;
  }
  if (page.layout === "split_copy_right") {
    return <SplitCopyRightView page={page} />;
  }
  if (page.layout === "maps") {
    return <TalisBooksMapsPageView page={page} />;
  }

  if (page.layout === "facing") {
    return <FacingPageView page={page} />;
  }
  if (isMattedSpreadPage(page)) {
    return <ContinuousSpreadPageView page={page} />;
  }
  if (page.layout === "global_content") {
    return <GlobalContentPageView page={page} />;
  }
  if (page.layout === "custom_content") {
    return <CustomContentPageView page={page} />;
  }

  if (page.pageRole === "cover") {
    if (page.layout === "cover") {
      return <TebCoverPageView page={page} />;
    }
    const template = TALISBOOKS_COVER_TEMPLATES[resolveCoverTemplateId(page.coverTemplateId)];
    return (
      <div className="talisbooks-viewer-page talisbooks-viewer-page--cover">
        <TalisBooksCoverPreview
          template={template}
          content={{
            title: page.title,
            subtitle: page.subtitle ?? page.address ?? "",
            heroImageUrl: page.heroImageUrl ?? "",
            heroImageAlt: page.title,
          }}
        />
      </div>
    );
  }

  if (page.pageRole === "agent_brokerage") {
    if (page.layout === "agent_summary") {
      return <AgentSummaryPageView page={page} />;
    }
    return <AgentIntroPageView page={page} />;
  }

  return <PropertyContentPageView page={page} />;
}

import type { TalisBooksPageRole } from "../types";
import type { TalisBooksCoverTemplateId } from "../covers";

export type TalisBooksViewerPageLayout =
  | "cover"
  | "agent_intro"
  | "agent_summary"
  | "caption"
  | "full_bleed"
  | "centerfold_left"
  | "centerfold_right"
  | "parting"
  | "maps"
  /** Framed intro write-up — white page, large dark-gray centered text. */
  | "quote"
  /** Level 1 facing page — image centered on white mat, no bleed. */
  | "facing"
  /** Level 3 custom / root-account content. */
  | "custom_content"
  /** Level 3 Glasshouse™ + pricing global content. */
  | "global_content"
  /**
   * RM22 / Jarlberg split-copy spread: left leaf is the image slot,
   * right leaf is the designed text region (Intrinsic Value).
   */
  | "split_copy_left"
  | "split_copy_right"
  /** System Talisbook listing: photo or map, price, facts, write-up. */
  | "listing"
  /** System Talisbook about page: heading, body, and a facts panel. */
  | "essay"
  /** System Talisbook contact page: logo or monogram, no portrait placeholder. */
  | "contact"
  /** Quarter Page: four listings on one page, each with a photo, price, facts, and a short line. */
  | "listing_quarter"
  /** Classifieds: a page of small listings, each with a thumbnail, price, suburb, and a short line. */
  | "listing_classifieds"
  /** More photos of one listing, three or four to a page. */
  | "photo_gallery";

/** One small listing on a Quarter Page or a Classifieds page. */
export interface TalisBooksViewerListingTile {
  title: string;
  /** Suburb or town. */
  place: string;
  price?: string;
  /** "4 bedrooms · 3 bathrooms" style line. Quarter Pages only. */
  facts?: string;
  /** One short line of our own words. */
  line?: string;
  photoUrl?: string;
  /** Page the full write-up is on, when the book has one. */
  pageRef?: number;
}

export interface TalisBooksViewerPage {
  id: string;
  pageNumber: number;
  pageRole: TalisBooksPageRole;
  title: string;
  subtitle?: string;
  body?: string;
  heroImageUrl?: string;
  /**
   * Full landscape original for centerfold spreads.
   * When set, left/right pages share this image with continuous crop so the join aligns.
   */
  spreadImageUrl?: string;
  layout?: TalisBooksViewerPageLayout;
  coverTemplateId?: TalisBooksCoverTemplateId;
  /** Maps layout — property PIN latitude. */
  latitude?: number;
  /** Maps layout — property PIN longitude. */
  longitude?: number;
  /** Maps layout — initial zoom (defaults to 14). */
  mapZoom?: number;
  agentName?: string;
  agentTitle?: string;
  agentPhone?: string;
  agentEmail?: string;
  agentPhotoUrl?: string;
  brokerageName?: string;
  brokerageLine?: string;
  brokerageLogoUrl?: string;
  slogan?: string;
  mission?: string;
  address?: string;
  /**
   * Exact PDF raster page — show image only (no captions / ebook chrome).
   */
  exactPdfPage?: boolean;
  /** Which half of a wrap cover this leaf is (self-service / PDF split). */
  coverSpreadHalf?: "front" | "back";
  /**
   * Permanent / system pages (e.g. Glasshouse brochure).
   * Clients cannot edit these; admins replace the global source.
   */
  isPermanent?: boolean;
  /** When false, live editor and client mutations are blocked. Default true. */
  clientEditable?: boolean;
  /** Stable key for global permanent page sources. */
  systemKey?: string;
  /** Leaf within a permanent spread (Glasshouse brochure). */
  brochureLeaf?: "left" | "right";
  /** Level 3 advertising kicker — "Advertisement" at top-left of the spread. */
  advertisement?: boolean;
  advertisementLabel?: string;
  captionsEnabled?: boolean;
  captionSkipped?: boolean;
  captionAlign?: "left" | "right";
  /**
   * Matted landscape spread: left/right pages share one source image split at the fold.
   * Distinct from legacy full-bleed centerfolds (demo / Glasshouse).
   */
  spreadMat?: boolean;
  pricingLine?: string;
  disclaimer?: string;
  /** RM22 template id when this page is a locked magazine layout. */
  templateId?: "rm22";
  /** RM22 interior role — drives which content slots the editor exposes. */
  templateRole?:
    | "product-sheet"
    | "intro"
    | "photo-caption"
    | "intrinsic"
    | "outro";
  /** Template sign-off (Intrinsic Value right leaf). */
  signoff?: string;
  /**
   * Designed cover: brokerage name and logo sit in the fixed leaf.
   * A photo, when present, is cover-fitted behind them and does not set the page size.
   */
  composedCover?: boolean;
  /** How a photo sits inside the fixed page frame. */
  imageFit?: "cover" | "contain";
  /** Cover logo plate. Dark keeps a white or transparent logo readable. */
  logoPlate?: "light" | "dark" | "none";
  /** Quarter Page and Classifieds layouts: the listings shown on this page. */
  tiles?: TalisBooksViewerListingTile[];
  /** Photo gallery layout: three or four photos of one listing. */
  galleryImages?: string[];
}

export interface TalisBooksViewerBook {
  id: string;
  slug: string;
  /** Source Mapsite FAST Code when this book is tied to an account. */
  fastCode?: string;
  /** Source Mapsite id for Claim Your Market™ on demonstration books. */
  mapsiteId?: string | null;
  /** Account type that owns this book (root / derivative / adpro / fsbo, etc.). */
  accountType?: string;
  /**
   * Catalogue isolated shelf book (metadata.isolatedBookshelf).
   * Back to Mapsite must use ALLPINS, not the creator admin FAST Code.
   */
  isolatedBookshelf?: boolean;
  title: string;
  subtitle?: string;
  /** Book meta / SEO description for share cards and <meta name="description">. */
  description?: string;
  /**
   * Demonstration / listing profile.
   * - fsbo (sample default): owner-seller story, no brokerage pages
   * - brokerage: future agent/broker compliance pages (see brokerage-scaffold)
   */
  listingProfile?: "fsbo" | "brokerage";
  /**
   * Binding presentation.
   * - magazine (default for sample): Issuu-style soft cover, no hardcover spine
   * - hardcover: closed hard-cover case with spine
   */
  viewerStyle?: "magazine" | "hardcover";
  /** Closed hard-cover art (front). Falls back to first cover page hero. */
  frontCoverImageUrl?: string;
  /** Closed hard-cover art (back). Falls back to last property hero or front. */
  backCoverImageUrl?: string;
  /**
   * When true, spread 0 opens as a wrap: back cover (left) | front cover (right).
   * Legacy wrap opening for older books that stored a split cover spread.
   * New books use explicit portrait frontCoverImageUrl / backCoverImageUrl.
   */
  coverSpreadOpening?: boolean;
  /** When true, visitors must sign the TEB NDA before interior pages are sent. */
  requireNda?: boolean;
  /** When true, only a signed-in Tsplits™ admin session may open the book. */
  requireAdmin?: boolean;
  /** Public URL for a downloadable PDF of this book, when one exists. */
  pdfDownloadUrl?: string;
  /** Suggested filename for the PDF download. */
  pdfDownloadFileName?: string;
  /**
   * Keep the open book at the standard 16:9 frame. Photos are fitted inside
   * the leaves and never change the page width.
   */
  fixedPageFrame?: boolean;
  pages: TalisBooksViewerPage[];
}

export interface TalisBooksViewerPlaybackState {
  pageIndex: number;
  autoPlaying: boolean;
  pausedByHover: boolean;
  intervalMs: number;
}

/**
 * Future-ready narration types — not wired into playback yet.
 * Audio sync can later pace flips via onPageEnter / syncWithAutoTurn.
 */
export interface TalisBooksNarrationCue {
  pageNumber: number;
  startMs?: number;
  durationMs?: number;
  text?: string;
  audioUrl?: string;
}

export interface TalisBooksNarrationTrack {
  id: string;
  label: string;
  locale: string;
  cues: TalisBooksNarrationCue[];
}

export interface TalisBooksNarrationController {
  enabled: boolean;
  track: TalisBooksNarrationTrack | null;
  /** Called when a page becomes active — reserved for future TTS / audio sync. */
  onPageEnter?: (pageNumber: number) => void;
  onPageLeave?: (pageNumber: number) => void;
  /** When true (future), auto-turn waits for cue duration instead of fixed interval. */
  syncWithAutoTurn?: boolean;
}

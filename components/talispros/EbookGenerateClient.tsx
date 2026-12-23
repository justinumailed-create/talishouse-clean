"use client";

import { useRouter } from "next/navigation";
import {
  FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  assignBookAssetsFromUploads,
  BlockedListingSourcePdfError,
  classifyUploadFile,
  convertPdfFileToImageFiles,
  COVER_WRAP_PDF_NOT_LANDSCAPE_MESSAGE,
  EbookPdfTooLargeError,
} from "@/lib/talisbooks/pdf-pages-to-images";
import {
  EBOOK_UPLOAD_MAX_PDF_MB,
  ebookFileSizeMb,
} from "@/lib/talisbooks/ebook-upload-limits";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import {
  BACK_COVER_REQUIRED_MESSAGE,
  FRONT_COVER_REQUIRED_MESSAGE,
  SELF_SERVICE_MAX_UPLOAD_IMAGES,
  type SelfServiceBookOptions,
  type SelfServicePageCaption,
} from "@/lib/talisbooks/self-service-page-plan";
import {
  EBOOK_GENERATION_STAGES,
  EBOOK_GENERATION_STAGE_LABELS,
  type EbookGenerationProgressEvent,
  type EbookGenerationStage,
} from "@/lib/talispros/ebook-generation-stages";
import {
  ONBOARDING_JOB_TIMEOUT_MS,
  formatOnboardingDuration,
  onboardingOptimizeTimeoutMs,
} from "@/lib/onboarding-timing";
import {
  isAbortError,
  postEbookGenerateOptimizedImage,
} from "@/lib/media/client-upload-ebook-image";
import type { ClientOptimizePass } from "@/lib/media/client-optimize-plan";
import {
  captionsFromTemplatePages,
  EBOOK_GENERATE_COVER_PDF_HELP,
  EBOOK_GENERATE_HELP_EXPLANATION,
  EBOOK_GENERATE_HELP_INSTRUCTION,
  EBOOK_GENERATE_TEMPLATE_ACTION,
  EBOOK_GENERATE_TEMPLATE_ACTION_ON,
  EBOOK_GENERATE_TEMPLATE_HELP,
} from "@/lib/talispros/ebook-generate-copy";
import {
  EBOOK_IMAGE_ACCEPT,
  EBOOK_UPLOAD_ACCEPT,
  EBOOK_UPLOAD_UNSUPPORTED_MESSAGE,
  isAllowedEbookImageUpload,
} from "@/lib/talisbooks/ebook-upload-formats";
import {
  MAPSITE_FLAG_IDENTITY_DEFAULT,
  allowsMapsiteFlagIdentityChoice,
  resolveMapsiteFlagIdentity,
  type MapsiteFlagIdentity,
} from "@/lib/talispros/flag-identity";
import Rm22TemplateFields from "@/components/talispros/Rm22TemplateFields";
import { composeRm22TemplateCovers } from "@/lib/talisbooks/compose-rm22-template";
import {
  applyRm22SlotHydration,
  createRm22SlotState,
  createRm22TemplatePayload,
  RM22_COVER_HEIGHT,
  RM22_COVER_WIDTH,
  RM22_PROTECTED_ENDING_SPREADS,
  rm22CoverCopyChanged,
  rm22HydrationFromExistingMedia,
  rm22HydrationFromSlots,
  rm22ProductById,
  type Rm22SlotHydration,
  type Rm22SlotState,
} from "@/lib/talisbooks/rm22-template";
import { resolvePersistedBookTitle } from "@/lib/talisbooks/book-title";

type EbookOptimizedUploadResponse = {
  ok: true;
  url: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
  mimeType: string;
  kind: "property" | "agent" | "logo";
  compressionRatio: number;
};

type CoverPick = {
  id: string;
  file: File;
  previewUrl: string;
};

const BOOK_UPLOAD_ACCEPT = EBOOK_UPLOAD_ACCEPT;
const INTERIOR_REPLACE_ACCEPT = EBOOK_UPLOAD_ACCEPT;

function revokePreviewUrl(url: string | null | undefined) {
  if (url) URL.revokeObjectURL(url);
}

function rm22SlotUploadItems(slots: Rm22SlotState): SelectedUpload[] {
  const items: SelectedUpload[] = [];
  const add = (id: string, file: File | null, label: string) => {
    if (!file) return;
    items.push({
      id,
      file,
      source: "image",
      label,
      previewUrl: "",
    });
  };
  add("rm22-intro", slots.introImage, "Intro image");
  slots.photoImages.forEach((file, index) => {
    add(`rm22-photo-${index}`, file, `Photo ${index + 1}`);
  });
  add("rm22-intrinsic", slots.intrinsicImage, "Intrinsic Value image");
  add("rm22-outro", slots.outroImage, "Parting Shot image");
  return items;
}

interface EbookGenerateClientProps {
  /** Server-resolved FAST Code (display / titles only — never trusted on submit). */
  fastCode: string | null;
  mapsiteId: string | null;
  accountType: string | null;
  requestId: string | null;
  initialAgentName: string;
  initialAgentEmail: string;
  initialAgentPhone?: string;
  pinLatitude?: number | null;
  pinLongitude?: number | null;
  initialPropertyAddress?: string | null;
  initialListingTitle?: string | null;
  initialPinWriteup?: string | null;
  initialPriceLine?: string | null;
  initialAgencyLogoUrl?: string | null;
  bootstrapError?: string | null;
  bootstrapMeta?: {
    requestId: string | null;
    fastCode: string | null;
    mapsiteId: string | null;
    stage: string;
  } | null;
  /** Mapsite admin embed: same builder, without the standalone generate-page chrome. */
  embedded?: boolean;
  /** Replace this book in place instead of creating another Talisbook™. */
  replaceBookId?: string | null;
  /** Extra PIN the new eBook belongs to: it becomes that PIN's own TEB™. */
  pinId?: string | null;
  /**
   * Mapsite "Upload a new eBook as PDF" (Arun, Dec 16): PDF upload only.
   * Hides the Talisbook™ template builder, the Name/Email/Logo/Portrait row and
   * the Generate Talisbook™ button; the eBook is created as soon as the PDF is read.
   */
  uploadOnly?: boolean;
  /** Upload mode: Mapsite path to open after the eBook is created. */
  returnHref?: string | null;
  /** Viewer "Replace this eBook" (replace) or "Add a new eBook" (add). */
  tebIntent?: "replace" | "add" | null;
  initialRm22Hydration?: Rm22SlotHydration | null;
  existingFrontCoverUrl?: string | null;
  existingBackCoverUrl?: string | null;
  existingInteriorUrls?: string[];
  onCompleted?: () => void;
  /** Tag the created book for the catalogue isolated bookshelf (admin-only). */
  isolatedBookshelf?: boolean;
  /** Destination token — when isolated-bookshelf, post-generate returns to that shelf. */
  destination?: string | null;
  /**
   * Unclaimed system FAST Code. Realtor.ca PDFs are not rasterized; photos
   * come from the brokerage website instead.
   */
  systemListingBuild?: boolean;
}

type SelectedUpload = {
  id: string;
  file: File;
  source: "image" | "pdf-page";
  label: string;
  previewUrl: string;
};

type OptimizedAsset = {
  url: string;
  width: number;
  height: number;
  bytes: number;
  originalBytes: number;
};

type UploadFailure = {
  id: string;
  label: string;
  kind: "property" | "agent" | "logo";
  file: File;
  error: string;
};

const STAGE_ORDER = EBOOK_GENERATION_STAGES;

function stageIndex(stage: EbookGenerationStage | null): number {
  if (!stage || stage === "failed") return -1;
  return STAGE_ORDER.indexOf(stage);
}

/** Parallel page uploads (was 2); long PDF books upload ~1.5x faster. */
const UPLOAD_CONCURRENCY = 3;

async function uploadOptimizedImage(options: {
  requestId?: string | null;
  mapsiteId?: string | null;
  fastCode?: string | null;
  isolatedBookshelf?: boolean;
  kind: "property" | "agent" | "logo";
  file: File;
  label: string;
  signal?: AbortSignal;
  minPass?: ClientOptimizePass;
}): Promise<EbookOptimizedUploadResponse> {
  return postEbookGenerateOptimizedImage({
    ...options,
    requestId: options.requestId || undefined,
    mapsiteId: options.mapsiteId || undefined,
    fastCode: options.fastCode || undefined,
    isolatedBookshelf: options.isolatedBookshelf || undefined,
  });
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index]!, index);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

/**
 * Self-service first Talisbook™ generator — images / PDF pages, title, description, location.
 * Business identity comes from requestId (Build Request) resolved on the server.
 */
export default function EbookGenerateClient({
  fastCode,
  mapsiteId,
  requestId,
  accountType,
  initialAgentName,
  initialAgentEmail,
  initialAgentPhone = "",
  initialPropertyAddress = null,
  initialListingTitle = null,
  initialPinWriteup = null,
  initialPriceLine = null,
  initialAgencyLogoUrl = null,
  bootstrapError = null,
  bootstrapMeta = null,
  embedded = false,
  replaceBookId = null,
  pinId = null,
  uploadOnly = false,
  returnHref = null,
  tebIntent = null,
  initialRm22Hydration = null,
  existingFrontCoverUrl = null,
  existingBackCoverUrl = null,
  existingInteriorUrls = [],
  onCompleted,
  isolatedBookshelf = false,
  destination = null,
  systemListingBuild = false,
}: EbookGenerateClientProps) {
  const router = useRouter();
  const uploadCopy = useT().ebookUpload;
  const [uploadNotice, setUploadNotice] = useState("");
  const inputId = useId();
  const logoInputId = useId();
  const agentPhotoInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInteriorInputRef = useRef<HTMLInputElement>(null);
  const slotFileInputRef = useRef<HTMLInputElement>(null);
  const slotFileHandlerRef = useRef<((file: File) => void) | null>(null);
  const replaceInteriorIdRef = useRef<string | null>(null);
  const [title, setTitle] = useState(embedded ? initialListingTitle?.trim() || "" : "");
  const [description, setDescription] = useState(
    embedded ? initialPinWriteup?.trim() || "" : "",
  );
  const [location, setLocation] = useState(
    embedded ? initialPropertyAddress?.trim() || "" : "",
  );
  const [agentName, setAgentName] = useState(initialAgentName);
  const [agentEmail, setAgentEmail] = useState(initialAgentEmail);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [agentPhotoFile, setAgentPhotoFile] = useState<File | null>(null);
  const [flagIdentity, setFlagIdentity] = useState<MapsiteFlagIdentity>(
    MAPSITE_FLAG_IDENTITY_DEFAULT,
  );
  const [uploads, setUploads] = useState<SelectedUpload[]>([]);
  const [frontCover, setFrontCover] = useState<CoverPick | null>(null);
  const [backCover, setBackCover] = useState<CoverPick | null>(null);
  const [converting, setConverting] = useState(false);
  const [brokeragePhotosOnly, setBrokeragePhotosOnly] = useState(false);
  const [convertProgress, setConvertProgress] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeStage, setActiveStage] = useState<EbookGenerationStage | null>(
    null
  );
  const [stageDetail, setStageDetail] = useState("");
  const [uploadFailures, setUploadFailures] = useState<UploadFailure[]>([]);
  const [error, setError] = useState(bootstrapError || "");
  const [errorMeta, setErrorMeta] = useState(bootstrapMeta);
  const [facingPages, setFacingPages] = useState(true);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [templateMode, setTemplateMode] = useState(false);
  const [rm22Slots, setRm22Slots] = useState<Rm22SlotState>(() =>
    createRm22SlotState({
      agentName: initialAgentName,
      agentPhone: initialAgentPhone,
      address: initialPropertyAddress || undefined,
      lotTitle: initialListingTitle || undefined,
      lotWriteup: initialPinWriteup || undefined,
      priceLine: initialPriceLine || undefined,
      agencyLogoUrl: initialAgencyLogoUrl || undefined,
    }),
  );
  const [advertising, setAdvertising] = useState(false);
  const [globalContent, setGlobalContent] = useState(false);
  const [customContent, setCustomContent] = useState(false);
  const [captionStep, setCaptionStep] = useState(false);
  const [captionIndex, setCaptionIndex] = useState(0);
  const [captionDraft, setCaptionDraft] = useState("");
  const [pageCaptions, setPageCaptions] = useState<SelfServicePageCaption[]>([]);
  const pendingGenerateRef = useRef<{
    optimizedImages: OptimizedAsset[];
    frontCover: OptimizedAsset;
    backCover: OptimizedAsset;
    agentPhotoUrl: string | null;
    brokerageLogoUrl: string | null;
    fromPdf: boolean;
  } | null>(null);
  const skipOptimizeRef = useRef(false);
  const previewUrlsRef = useRef<string[]>([]);
  previewUrlsRef.current = [
    frontCover?.previewUrl,
    backCover?.previewUrl,
    ...uploads.map((item) => item.previewUrl),
  ].filter((url): url is string => Boolean(url));

  const showFlagIdentityChoice = allowsMapsiteFlagIdentityChoice(accountType);
  const resolvedFlagIdentity = resolveMapsiteFlagIdentity({
    preference: flagIdentity,
    accountType,
  });

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
    };
  }, []);

  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  useEffect(() => {
    setRm22Slots((current) => ({
      ...current,
      agencyLogo: logoFile,
      agencyLogoUrl: logoFile ? current.agencyLogoUrl : initialAgencyLogoUrl,
    }));
  }, [logoFile, initialAgencyLogoUrl]);

  useEffect(() => {
    if (!agentPhotoFile) {
      setPhotoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(agentPhotoFile);
    setPhotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [agentPhotoFile]);

  const sessionKey = (
    requestId ||
    (embedded ? mapsiteId : null) ||
    (isolatedBookshelf && fastCode ? `isolated:${fastCode}` : null) ||
    ""
  ).trim();
  const canGenerate = Boolean(sessionKey && fastCode && !bootstrapError);
  const uploadScope = {
    requestId: requestId || undefined,
    mapsiteId: requestId ? undefined : mapsiteId || undefined,
    // Isolated create may have no Mapsite — always send FAST Code + flag so
    // /upload-image can scope storage without a Build Request ID.
    fastCode:
      isolatedBookshelf && !requestId && fastCode
        ? fastCode
        : undefined,
    isolatedBookshelf: isolatedBookshelf || undefined,
  };

  /** Keep template UI off until after hydration so SSR markup matches the client. */
  const showTemplateUi = useSyncExternalStore(
    () => () => {},
    () => templateMode,
    () => false,
  );

  async function applyCoverPicks(frontFile: File, backFile: File) {
    const frontPreview = URL.createObjectURL(frontFile);
    const backPreview = URL.createObjectURL(backFile);
    const frontPick: CoverPick = {
      id: `front-${frontFile.name}-${frontFile.size}-${frontFile.lastModified}-${Date.now()}`,
      file: frontFile,
      previewUrl: frontPreview,
    };
    const backPick: CoverPick = {
      id: `back-${backFile.name}-${backFile.size}-${backFile.lastModified}-${Date.now()}`,
      file: backFile,
      previewUrl: backPreview,
    };
    setFrontCover((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return frontPick;
    });
    setBackCover((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return backPick;
    });
  }

  function pdfTooLargeMessage(caught: EbookPdfTooLargeError): string {
    return fmt(uploadCopy.pdfTooLarge, {
      size: ebookFileSizeMb(caught.bytes),
      max: EBOOK_UPLOAD_MAX_PDF_MB,
    });
  }

  async function handleBookFilesSelected(files: File[]) {
    setError("");
    setErrorMeta(null);
    setUploadFailures([]);
    setUploadNotice("");
    uploadSubmitRef.current = false;
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (files.length === 0) return;
    if (uploadOnly && (files.length !== 1 || classifyUploadFile(files[0]!) !== "pdf")) {
      setError(uploadCopy.uploadModePdfOnly);
      return;
    }

    setBrokeragePhotosOnly(false);
    setConverting(true);
    setConvertProgress("Reading upload…");
    try {
      const { front, back, interiors, source } = await assignBookAssetsFromUploads(
        files,
        {
          maxInteriorPages: SELF_SERVICE_MAX_UPLOAD_IMAGES,
          systemBuild: systemListingBuild,
          onProgress: (done, total) => {
            setConvertProgress(`Reading upload… ${done}/${total}`);
          },
          onPageCount: (sourcePages, readPages) => {
            setUploadNotice(
              sourcePages > readPages
                ? fmt(uploadCopy.pagesTrimmed, { count: sourcePages, max: readPages })
                : "",
            );
          },
        },
      );
      setTemplateMode(false);
      await applyCoverPicks(front, back);
      setUploads((current) => {
        for (const item of current) revokePreviewUrl(item.previewUrl);
        return interiors.map((pageFile) => ({
          id: crypto.randomUUID(),
          file: pageFile,
          source: source === "pdf" ? ("pdf-page" as const) : ("image" as const),
          label: pageFile.name,
          previewUrl: URL.createObjectURL(pageFile),
        }));
      });
      setPageCaptions(
        interiors.map(() => ({
          text: "",
          skipped: true,
        })),
      );
    } catch (caught) {
      if (systemListingBuild && caught instanceof BlockedListingSourcePdfError) {
        setUploads((current) => {
          for (const item of current) revokePreviewUrl(item.previewUrl);
          return [];
        });
        setFrontCover((current) => {
          if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
          return null;
        });
        setBackCover((current) => {
          if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
          return null;
        });
        setBrokeragePhotosOnly(true);
        setError("");
      } else if (caught instanceof EbookPdfTooLargeError) {
        setError(pdfTooLargeMessage(caught));
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : COVER_WRAP_PDF_NOT_LANDSCAPE_MESSAGE,
        );
      }
    } finally {
      setConverting(false);
      setConvertProgress("");
    }
  }

  // Upload mode: create the eBook as soon as the PDF pages are ready.
  const uploadSubmitRef = useRef(false);
  useEffect(() => {
    if (!uploadOnly || converting || saving) return;
    if (uploads.length === 0 || !frontCover || !backCover) return;
    if (uploadSubmitRef.current) return;
    uploadSubmitRef.current = true;
    void handleSubmit({ preventDefault() {} } as FormEvent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadOnly, converting, saving, uploads, frontCover, backCover]);

  async function handleReplaceInterior(files: File[]) {
    const id = replaceInteriorIdRef.current;
    replaceInteriorIdRef.current = null;
    if (replaceInteriorInputRef.current) replaceInteriorInputRef.current.value = "";
    const file = files[0];
    if (!id || !file) return;

    setError("");
    const kind = classifyUploadFile(file);
    if (kind === "other") {
      setError(EBOOK_UPLOAD_UNSUPPORTED_MESSAGE);
      return;
    }

    setConverting(true);
    setConvertProgress("Replacing page…");
    try {
      let nextFile = file;
      let source: SelectedUpload["source"] = "image";
      if (kind === "pdf") {
        const pages = await convertPdfFileToImageFiles(file, {
          maxPages: 1,
          systemBuild: systemListingBuild,
        });
        const page = pages[0];
        if (!page) throw new Error("Could not read that PDF page.");
        nextFile = page;
        source = "pdf-page";
      }
      const previewUrl = URL.createObjectURL(nextFile);
      setUploads((current) =>
        current.map((item) => {
          if (item.id !== id) return item;
          revokePreviewUrl(item.previewUrl);
          return {
            id: item.id,
            file: nextFile,
            source,
            label: nextFile.name,
            previewUrl,
          };
        }),
      );
    } catch (caught) {
      setError(
        caught instanceof EbookPdfTooLargeError
          ? pdfTooLargeMessage(caught)
          : caught instanceof Error
            ? caught.message
            : "Could not replace that page.",
      );
    } finally {
      setConverting(false);
      setConvertProgress("");
    }
  }

  async function fileFromHref(href: string, fileName: string): Promise<File> {
    const response = await fetch(href);
    if (!response.ok) {
      throw new Error("Could not load the Talisbook™ template.");
    }
    const blob = await response.blob();
    return new File([blob], fileName, { type: blob.type || "image/jpeg" });
  }

  async function applyInteriorFiles(interiors: File[]) {
    setUploads((current) => {
      for (const item of current) revokePreviewUrl(item.previewUrl);
      return interiors.map((pageFile, index) => ({
        id: crypto.randomUUID(),
        file: pageFile,
        source: "image" as const,
        label: `Page ${index + 1}`,
        previewUrl: URL.createObjectURL(pageFile),
      }));
    });
    setPageCaptions(
      interiors.map(() => ({
        text: "",
        skipped: true,
      })),
    );
  }

  async function loadRm22Template(hydration?: Rm22SlotHydration | null) {
    setError("");
    setTemplateMode(true);
    const base = createRm22SlotState({
      agentName: agentName || initialAgentName,
      agentPhone: initialAgentPhone,
      address: initialPropertyAddress || undefined,
      lotTitle: initialListingTitle || undefined,
      lotWriteup: initialPinWriteup || undefined,
      priceLine: initialPriceLine || undefined,
      agencyLogoUrl: initialAgencyLogoUrl || undefined,
    });
    const next = hydration ? applyRm22SlotHydration(base, hydration) : base;
    setRm22Slots({
      ...next,
      agencyLogo: logoFile,
      agencyLogoUrl: next.agencyLogoUrl || initialAgencyLogoUrl || null,
    });
    setFrontCover((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    setBackCover((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    setUploads((current) => {
      for (const item of current) revokePreviewUrl(item.previewUrl);
      return [];
    });
  }

  useEffect(() => {
    if (!embedded || uploadOnly) return;
    if (replaceBookId) {
      const hydration = rm22HydrationFromExistingMedia({
        frontImageUrl: existingFrontCoverUrl,
        backImageUrl: existingBackCoverUrl,
        interiors: existingInteriorUrls,
        base: initialRm22Hydration,
      });
      void loadRm22Template(hydration);
      return;
    }
    void loadRm22Template();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedded, replaceBookId, uploadOnly]);

  async function refreshProductPreview(next: Rm22SlotState) {
    const product = rm22ProductById(next.productId);
    try {
      const file = await fileFromHref(product.href, "interior-product.jpg");
      const previewUrl = URL.createObjectURL(file);
      setUploads((current) => {
        if (current.length === 0) return current;
        const [first, ...rest] = current;
        if (first) revokePreviewUrl(first.previewUrl);
        return [
          {
            id: first?.id ?? crypto.randomUUID(),
            file,
            source: "image" as const,
            label: product.label,
            previewUrl,
          },
          ...rest,
        ];
      });
    } catch {
      /* preview refresh is best-effort; compose on submit uses the picker. */
    }
  }

  type UploadStash = {
    byId: Record<string, OptimizedAsset>;
    agentPhotoUrl: string | null;
    brokerageLogoUrl: string | null;
  };

  function stashKeyFor(id: string) {
    return `ebook-opt-${id}`;
  }

  function readStash(id: string): UploadStash {
    try {
      const raw = sessionStorage.getItem(stashKeyFor(id));
      if (!raw) return { byId: {}, agentPhotoUrl: null, brokerageLogoUrl: null };
      const parsed = JSON.parse(raw) as UploadStash & {
        images?: OptimizedAsset[];
      };
      // Migrate older stash shape if present.
      if (parsed.byId) return parsed;
      const byId: Record<string, OptimizedAsset> = {};
      for (const [index, image] of (parsed.images || []).entries()) {
        byId[`legacy-${index}`] = image;
      }
      return {
        byId,
        agentPhotoUrl: parsed.agentPhotoUrl || null,
        brokerageLogoUrl: parsed.brokerageLogoUrl || null,
      };
    } catch {
      return { byId: {}, agentPhotoUrl: null, brokerageLogoUrl: null };
    }
  }

  function writeStash(id: string, stash: UploadStash) {
    sessionStorage.setItem(stashKeyFor(id), JSON.stringify(stash));
  }

  async function optimizeAndStoreUploads(options: {
    requestId?: string | null;
    mapsiteId?: string | null;
    fastCode?: string | null;
    isolatedBookshelf?: boolean;
    propertyItems: SelectedUpload[];
    frontCover: CoverPick | null;
    backCover: CoverPick | null;
    logo: File | null;
    agentPhoto: File | null;
    signal: AbortSignal;
    prior: UploadStash;
  }): Promise<{
    optimizedImages: OptimizedAsset[];
    frontCover: OptimizedAsset | null;
    backCover: OptimizedAsset | null;
    agentPhotoUrl: string | null;
    brokerageLogoUrl: string | null;
    failures: UploadFailure[];
    originalBytes: number;
    optimizedBytes: number;
    stash: UploadStash;
  }> {
    const failures: UploadFailure[] = [];
    const stash: UploadStash = {
      byId: { ...options.prior.byId },
      agentPhotoUrl: options.prior.agentPhotoUrl,
      brokerageLogoUrl: options.prior.brokerageLogoUrl,
    };
    let originalBytes = 0;
    let optimizedBytes = 0;

    const coverItems = [
      options.frontCover
        ? { id: options.frontCover.id, file: options.frontCover.file, label: "Front cover" }
        : null,
      options.backCover
        ? { id: options.backCover.id, file: options.backCover.file, label: "Back cover" }
        : null,
    ].filter((item): item is { id: string; file: File; label: string } => Boolean(item));
    const pendingCovers = coverItems.filter((item) => !stash.byId[item.id]);
    const pendingProperty = options.propertyItems.filter(
      (item) => !stash.byId[item.id],
    );
    const needLogo = Boolean(options.logo) && !stash.brokerageLogoUrl;
    const needAgent = Boolean(options.agentPhoto) && !stash.agentPhotoUrl;
    const total =
      pendingProperty.length +
      pendingCovers.length +
      (needLogo ? 1 : 0) +
      (needAgent ? 1 : 0);
    let completed = 0;

    const bump = () => {
      completed += 1;
      setActiveStage(
        completed < total ? "optimizing_images" : "uploading_images",
      );
      setStageDetail(total > 0 ? `${completed}/${total}` : "");
    };

    setActiveStage("optimizing_images");
    setStageDetail(total > 0 ? `0/${total}` : "cached");

    await mapPool(pendingCovers, UPLOAD_CONCURRENCY, async (item) => {
      setActiveStage("optimizing_images");
      try {
        const result = await uploadOptimizedImage({
          requestId: options.requestId,
          mapsiteId: options.mapsiteId,
          fastCode: options.fastCode,
          isolatedBookshelf: options.isolatedBookshelf,
          kind: "property",
          file: item.file,
          label: item.label,
          signal: options.signal,
        });
        stash.byId[item.id] = {
          url: result.url,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          originalBytes: result.originalBytes,
        };
        originalBytes += result.originalBytes;
        optimizedBytes += result.bytes;
      } catch (err) {
        const aborted = isAbortError(err);
        failures.push({
          id: item.id,
          label: item.label,
          kind: "property",
          file: item.file,
          error: aborted
            ? "Upload timed out — tap Retry on this image."
            : err instanceof Error
              ? err.message
              : "Upload failed.",
        });
      } finally {
        bump();
      }
    });

    await mapPool(pendingProperty, UPLOAD_CONCURRENCY, async (item) => {
      setActiveStage("optimizing_images");
      try {
        const result = await uploadOptimizedImage({
          requestId: options.requestId,
          mapsiteId: options.mapsiteId,
          fastCode: options.fastCode,
          isolatedBookshelf: options.isolatedBookshelf,
          kind: "property",
          file: item.file,
          label: item.label,
          signal: options.signal,
        });
        stash.byId[item.id] = {
          url: result.url,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          originalBytes: result.originalBytes,
        };
        originalBytes += result.originalBytes;
        optimizedBytes += result.bytes;
      } catch (err) {
        const aborted = isAbortError(err);
        failures.push({
          id: item.id,
          label: item.label,
          kind: "property",
          file: item.file,
          error: aborted
            ? "Upload timed out — tap Retry on this image."
            : err instanceof Error
              ? err.message
              : "Upload failed.",
        });
      } finally {
        bump();
      }
    });

    setActiveStage("uploading_images");

    if (needLogo && options.logo) {
      try {
        const result = await uploadOptimizedImage({
          requestId: options.requestId,
          mapsiteId: options.mapsiteId,
          fastCode: options.fastCode,
          isolatedBookshelf: options.isolatedBookshelf,
          kind: "logo",
          file: options.logo,
          label: options.logo.name || "Brokerage logo",
          signal: options.signal,
        });
        stash.brokerageLogoUrl = result.url;
        originalBytes += result.originalBytes;
        optimizedBytes += result.bytes;
      } catch (err) {
        failures.push({
          id: "logo",
          label: options.logo.name || "Brokerage logo",
          kind: "logo",
          file: options.logo,
          error: err instanceof Error ? err.message : "Logo upload failed.",
        });
      } finally {
        bump();
      }
    }

    if (needAgent && options.agentPhoto) {
      try {
        const result = await uploadOptimizedImage({
          requestId: options.requestId,
          mapsiteId: options.mapsiteId,
          fastCode: options.fastCode,
          isolatedBookshelf: options.isolatedBookshelf,
          kind: "agent",
          file: options.agentPhoto,
          label: options.agentPhoto.name || "Agent photo",
          signal: options.signal,
        });
        stash.agentPhotoUrl = result.url;
        originalBytes += result.originalBytes;
        optimizedBytes += result.bytes;
      } catch (err) {
        failures.push({
          id: "agent-photo",
          label: options.agentPhoto.name || "Agent photo",
          kind: "agent",
          file: options.agentPhoto,
          error:
            err instanceof Error ? err.message : "Agent photo upload failed.",
        });
      } finally {
        bump();
      }
    }

    const optimizedImages = options.propertyItems
      .map((item) => stash.byId[item.id])
      .filter((item): item is OptimizedAsset => Boolean(item));

    // Account for previously cached assets in the compression report.
    const pendingIds = new Set(pendingProperty.map((item) => item.id));
    for (const item of options.propertyItems) {
      if (pendingIds.has(item.id)) continue;
      const asset = stash.byId[item.id];
      if (!asset) continue;
      originalBytes += asset.originalBytes;
      optimizedBytes += asset.bytes;
    }

    return {
      optimizedImages,
      frontCover: options.frontCover ? stash.byId[options.frontCover.id] || null : null,
      backCover: options.backCover ? stash.byId[options.backCover.id] || null : null,
      agentPhotoUrl: stash.agentPhotoUrl,
      brokerageLogoUrl: stash.brokerageLogoUrl,
      failures,
      originalBytes,
      optimizedBytes,
      stash,
    };
  }

  async function retryFailedUpload(failure: UploadFailure) {
    if (!sessionKey || saving) return;
    setError("");
    setSaving(true);
    setActiveStage("optimizing_images");
    setStageDetail(`Retrying ${failure.label}`);

    try {
      const result = await uploadOptimizedImage({
        ...uploadScope,
        kind: failure.kind,
        file: failure.file,
        label: failure.label,
        minPass: "retry",
      });
      const stash = readStash(sessionKey);
      if (failure.kind === "property") {
        stash.byId[failure.id] = {
          url: result.url,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          originalBytes: result.originalBytes,
        };
      } else if (failure.kind === "agent") {
        stash.agentPhotoUrl = result.url;
      } else {
        stash.brokerageLogoUrl = result.url;
      }
      writeStash(sessionKey, stash);
      setUploadFailures((current) =>
        current.filter((item) => item.id !== failure.id),
      );
      setActiveStage(null);
      setStageDetail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed.");
      setActiveStage("failed");
    } finally {
      setSaving(false);
    }
  }

  function commitCaption(skipped: boolean) {
    const interiors = Math.max(
      0,
      pendingGenerateRef.current?.optimizedImages.length ?? 0,
    );
    const next = [...pageCaptions];
    next[captionIndex] = {
      text: skipped ? "" : captionDraft.trim(),
      skipped,
    };
    setPageCaptions(next);
    if (captionIndex + 1 >= interiors) {
      skipOptimizeRef.current = true;
      setCaptionStep(false);
      void handleSubmit(
        {
          preventDefault() {},
        } as FormEvent,
        next,
      );
      return;
    }
    setCaptionIndex(captionIndex + 1);
    setCaptionDraft(next[captionIndex + 1]?.text ?? "");
  }

  async function handleSubmit(
    event: FormEvent,
    captionsOverride?: SelfServicePageCaption[],
  ) {
    event.preventDefault();
    setError("");
    setErrorMeta(null);
    setUploadFailures([]);

    if (!sessionKey) {
      setError(
        isolatedBookshelf
          ? "Admin FAST Code is required to generate for the isolated bookshelf."
          : embedded
            ? "This Mapsite cannot generate a Talisbook™ until it has a FAST Code."
            : "Build Request ID is required. Return to the Build Form and complete onboarding again.",
      );
      return;
    }
    if (!fastCode) {
      setError(
        "A FAST Code was not issued for this Build Request. Return to the Build Form and try again."
      );
      return;
    }
    if (
      !templateMode &&
      !brokeragePhotosOnly &&
      (uploads.length === 0 || !frontCover || !backCover)
    ) {
      setError(
        "Upload a PDF or images. Page 1 is the wrap cover; remaining pages are interiors.",
      );
      return;
    }

    const fromPdf =
      !templateMode && uploads.every((item) => item.source === "pdf-page");
    const applyCaptions = !templateMode && captionsEnabled;
    setSaving(true);
    setActiveStage("optimizing_images");
    const generateStarted =
      typeof performance !== "undefined" ? performance.now() : Date.now();

    // Separate budgets: optimize/upload must not starve the generate job.
    // The upload budget grows with page count (long PDF books, slow uplinks).
    const optimizeTimeoutMs = onboardingOptimizeTimeoutMs(
      uploads.length + 4,
    );
    const optimizeController = new AbortController();
    const optimizeTimeoutId = window.setTimeout(() => {
      optimizeController.abort();
    }, optimizeTimeoutMs);

    let generateController: AbortController | null = null;
    let generateTimeoutId: number | undefined;

    try {
      let optimizedImages: OptimizedAsset[] = [];
      let frontCoverAsset: OptimizedAsset | null = null;
      let backCoverAsset: OptimizedAsset | null = null;
      let agentPhotoUrl: string | null = null;
      let brokerageLogoUrl: string | null = null;
      let rm22TemplatePayload: ReturnType<typeof createRm22TemplatePayload> | null =
        null;

      if (skipOptimizeRef.current && pendingGenerateRef.current) {
        skipOptimizeRef.current = false;
        optimizedImages = pendingGenerateRef.current.optimizedImages;
        frontCoverAsset = pendingGenerateRef.current.frontCover;
        backCoverAsset = pendingGenerateRef.current.backCover;
        agentPhotoUrl = pendingGenerateRef.current.agentPhotoUrl;
        brokerageLogoUrl = pendingGenerateRef.current.brokerageLogoUrl;
        setActiveStage("generating_pages");
        window.clearTimeout(optimizeTimeoutId);
      } else {
      let propertyItems = uploads;
      let frontPick = frontCover;
      let backPick = backCover;
      const reuseExistingCovers =
        templateMode &&
        !rm22Slots.frontImage &&
        !rm22Slots.backAgentImage &&
        Boolean(existingFrontCoverUrl) &&
        Boolean(existingBackCoverUrl) &&
        !rm22CoverCopyChanged(rm22Slots, initialRm22Hydration);
      if (templateMode) {
        propertyItems = rm22SlotUploadItems(rm22Slots);
        if (!reuseExistingCovers) {
          setStageDetail("Composing covers…");
          const composed = await composeRm22TemplateCovers(rm22Slots);
          const frontPreview = URL.createObjectURL(composed.front);
          const backPreview = URL.createObjectURL(composed.back);
          frontPick = {
            id: `front-rm22-${Date.now()}`,
            file: composed.front,
            previewUrl: frontPreview,
          };
          backPick = {
            id: `back-rm22-${Date.now()}`,
            file: composed.back,
            previewUrl: backPreview,
          };
        } else {
          frontPick = null;
          backPick = null;
        }
      }
      if (
        (!templateMode && (!frontPick || !backPick || propertyItems.length === 0)) ||
        (templateMode && !reuseExistingCovers && (!frontPick || !backPick))
      ) {
        setError(
          "Upload a PDF or images, or use the Talisbook™ template.",
        );
        setActiveStage("failed");
        return;
      }
      const prior = readStash(sessionKey);
      const stored = await optimizeAndStoreUploads({
        ...uploadScope,
        propertyItems,
        frontCover: frontPick,
        backCover: backPick,
        logo: logoFile,
        agentPhoto: rm22Slots.backAgentImage || agentPhotoFile,
        signal: optimizeController.signal,
        prior,
      });
      writeStash(sessionKey, stored.stash);
      window.clearTimeout(optimizeTimeoutId);

      if (stored.failures.length > 0) {
        setUploadFailures(stored.failures);
        setActiveStage("failed");
        setError(
          `${stored.failures.length} image${stored.failures.length === 1 ? "" : "s"} failed. Retry the failed image(s) below — you do not need to restart the whole upload.`,
        );
        return;
      }

      if (!templateMode && !brokeragePhotosOnly && stored.optimizedImages.length === 0) {
        setError("Upload at least one property image or PDF.");
        setActiveStage("failed");
        return;
      }
      const reusedFront = reuseExistingCovers
        ? {
            url: existingFrontCoverUrl!,
            width: RM22_COVER_WIDTH,
            height: RM22_COVER_HEIGHT,
            bytes: 0,
            originalBytes: 0,
          }
        : stored.frontCover;
      const reusedBack = reuseExistingCovers
        ? {
            url: existingBackCoverUrl!,
            width: RM22_COVER_WIDTH,
            height: RM22_COVER_HEIGHT,
            bytes: 0,
            originalBytes: 0,
          }
        : stored.backCover;
      if (!brokeragePhotosOnly && !reusedFront) {
        setError(FRONT_COVER_REQUIRED_MESSAGE);
        setActiveStage("failed");
        return;
      }
      if (!brokeragePhotosOnly && !reusedBack) {
        setError(BACK_COVER_REQUIRED_MESSAGE);
        setActiveStage("failed");
        return;
      }

      optimizedImages = stored.optimizedImages;
      frontCoverAsset = reusedFront;
      backCoverAsset = reusedBack;
      agentPhotoUrl = stored.agentPhotoUrl;
      brokerageLogoUrl = stored.brokerageLogoUrl;
      if (templateMode) {
        const photoCount = Math.max(
          rm22Slots.photoImages.length,
          rm22Slots.photoImageUrls.length,
          rm22Slots.photoCaptions.length,
        );
        const uploadedUrls = {
          intro: stored.stash.byId["rm22-intro"]?.url ?? rm22Slots.introImageUrl,
          photos: Array.from(
            { length: photoCount },
            (_, index) =>
              stored.stash.byId[`rm22-photo-${index}`]?.url ??
              rm22Slots.photoImageUrls[index] ??
              null,
          ),
          intrinsic:
            stored.stash.byId["rm22-intrinsic"]?.url ?? rm22Slots.intrinsicImageUrl,
          outro: stored.stash.byId["rm22-outro"]?.url ?? rm22Slots.outroImageUrl,
        };
        rm22TemplatePayload = createRm22TemplatePayload(rm22Slots, uploadedUrls);
      }

      console.info(
        `[onboarding] Image optimize+upload ...... original=${stored.originalBytes} optimized=${stored.optimizedBytes} ratio=${
          stored.originalBytes
            ? (stored.optimizedBytes / stored.originalBytes).toFixed(3)
            : "n/a"
        }`,
      );

      // Captions apply to interior uploads only — never to covers.
      const interiorCount = optimizedImages.length;
      if (
        applyCaptions &&
        !templateMode &&
        !fromPdf &&
        interiorCount > 0 &&
        !captionStep &&
        frontCoverAsset &&
        backCoverAsset
      ) {
        pendingGenerateRef.current = {
          optimizedImages,
          frontCover: frontCoverAsset,
          backCover: backCoverAsset,
          agentPhotoUrl,
          brokerageLogoUrl,
          fromPdf,
        };
        setPageCaptions(
          Array.from({ length: interiorCount }, () => ({
            text: "",
            skipped: false,
          })),
        );
        setCaptionIndex(0);
        setCaptionDraft("");
        setCaptionStep(true);
        setActiveStage(null);
        setSaving(false);
        return;
      }
      }

      setActiveStage("generating_pages");
      setStageDetail("");

      if (!brokeragePhotosOnly && (!frontCoverAsset || !backCoverAsset)) {
        setError(
          !frontCoverAsset
            ? FRONT_COVER_REQUIRED_MESSAGE
            : BACK_COVER_REQUIRED_MESSAGE,
        );
        setActiveStage("failed");
        return;
      }

      generateController = new AbortController();
      generateTimeoutId = window.setTimeout(() => {
        generateController?.abort();
      }, ONBOARDING_JOB_TIMEOUT_MS);

      const fd = new FormData();
      if (requestId) fd.set("requestId", requestId);
      if (!requestId && embedded && fastCode) fd.set("fastCode", fastCode);
      if (isolatedBookshelf || destination === "isolated-bookshelf") {
        fd.set("isolatedBookshelf", "1");
        fd.set("destination", "isolated-bookshelf");
      }
      fd.set(
        "title",
        resolvePersistedBookTitle(title),
      );
      fd.set("description", fromPdf ? description.trim() : description.trim());
      fd.set("location", fromPdf ? location.trim() : location.trim());
      fd.set(
        "agentName",
        (templateMode ? rm22Slots.agentName : agentName).trim(),
      );
      fd.set("agentEmail", agentEmail.trim());
      if (templateMode && rm22Slots.agentPhone.trim()) {
        fd.set("agentPhone", rm22Slots.agentPhone.trim());
      }
      fd.set(
        "optimizedImages",
        JSON.stringify(
          optimizedImages.map(({ url, width, height }) => ({
            url,
            width,
            height,
          })),
        ),
      );
      if (frontCoverAsset) {
        fd.set(
          "frontCover",
          JSON.stringify({
            url: frontCoverAsset.url,
            width: frontCoverAsset.width,
            height: frontCoverAsset.height,
          }),
        );
      }
      if (backCoverAsset) {
        fd.set(
          "backCover",
          JSON.stringify({
            url: backCoverAsset.url,
            width: backCoverAsset.width,
            height: backCoverAsset.height,
          }),
        );
      }
      if (brokeragePhotosOnly) fd.set("brokerageSitePhotos", "1");
      if (agentPhotoUrl) fd.set("agentPhotoUrl", agentPhotoUrl);
      if (brokerageLogoUrl) fd.set("brokerageLogoUrl", brokerageLogoUrl);
      if (rm22TemplatePayload) {
        fd.set("rm22Template", JSON.stringify(rm22TemplatePayload));
        const uploadedHydration = rm22HydrationFromSlots({
          ...rm22Slots,
          introImageUrl:
            rm22TemplatePayload.interiors.find((item) => item.role === "intro")
              ?.imageUrl || rm22Slots.introImageUrl,
          photoImageUrls: rm22TemplatePayload.interiors
            .filter((item) => item.role === "photo-caption")
            .map((item) => item.imageUrl || null),
          intrinsicImageUrl:
            rm22TemplatePayload.interiors.find((item) => item.role === "intrinsic")
              ?.imageUrl || rm22Slots.intrinsicImageUrl,
          outroImageUrl:
            rm22TemplatePayload.interiors.find((item) => item.role === "outro")
              ?.imageUrl || rm22Slots.outroImageUrl,
        });
        fd.set("rm22SlotHydration", JSON.stringify(uploadedHydration));
      }
      if (replaceBookId) fd.set("replaceBookId", replaceBookId);
      if (pinId) fd.set("pinId", pinId);
      if (tebIntent) fd.set("tebIntent", tebIntent);
      fd.set("uploadMode", fromPdf ? "pdf" : "images");
      fd.set("flagIdentity", resolvedFlagIdentity);
      fd.set(
        "bookOptions",
        JSON.stringify({
          facingPages,
          captions: applyCaptions,
          advertising,
          globalContent,
          customContent,
          protectEndingSpreads: templateMode ? RM22_PROTECTED_ENDING_SPREADS : 0,
        } satisfies SelfServiceBookOptions),
      );
      const captionsToSend = captionsFromTemplatePages(
        uploads.map(
          (_, index) =>
            (captionsOverride ?? pageCaptions)[index]?.text ?? "",
        ),
      );
      if (applyCaptions && captionsToSend.length > 0) {
        fd.set("captions", JSON.stringify(captionsToSend));
      }

      const response = await fetch("/api/talispros/ebook-generate", {
        method: "POST",
        body: fd,
        signal: generateController.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(
          response.status === 413
            ? "Generate request was rejected as too large (HTTP 413). Images should already be stored as URLs — please retry."
            : `Generation request failed (${response.status}). Please try again.`,
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalEvent: EbookGenerationProgressEvent | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          let event: EbookGenerationProgressEvent;
          try {
            event = JSON.parse(trimmed) as EbookGenerationProgressEvent;
          } catch {
            continue;
          }
          setActiveStage(event.stage);
          if ("detail" in event && event.detail) {
            setStageDetail(event.detail);
          }
          finalEvent = event;
          if (event.stage === "failed") {
            setError(event.error);
            setErrorMeta({
              requestId: event.requestId,
              fastCode: event.fastCode,
              mapsiteId: event.mapsiteId,
              stage: event.failedStage,
            });
          }
        }
      }

      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        generateStarted;
      console.info(
        `[onboarding] Ebook client wait ...... ${formatOnboardingDuration(elapsed)}${elapsed >= 5000 ? " ⚠ SLOW" : ""}`
      );

      if (!finalEvent) {
        setError("Generation ended without a result. Please try again.");
        setActiveStage("failed");
        return;
      }

      if (finalEvent.stage === "failed") {
        setActiveStage("failed");
        return;
      }

      if (finalEvent.stage === "completed") {
        setActiveStage("completed");
        try {
          sessionStorage.removeItem(stashKeyFor(sessionKey));
        } catch {
          /* ignore */
        }
        if (embedded) {
          if (uploadOnly && returnHref) {
            window.location.assign(returnHref);
            return;
          }
          onCompleted?.();
          return;
        }
        if (finalEvent.mapsiteHref) {
          window.location.assign(finalEvent.mapsiteHref);
          return;
        }
        if (finalEvent.viewerUrl) {
          router.push(finalEvent.viewerUrl);
        }
      }
    } catch (generateError) {
      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        generateStarted;
      const aborted =
        generateError instanceof DOMException &&
        generateError.name === "AbortError";
      const optimizeAborted = aborted && !generateController;
      const message = aborted
        ? optimizeAborted
          ? fmt(uploadCopy.uploadTimeout, {
              time: formatOnboardingDuration(optimizeTimeoutMs),
            })
          : `Ebook generation timed out after ${formatOnboardingDuration(ONBOARDING_JOB_TIMEOUT_MS)}. Please try again.`
        : generateError instanceof Error
          ? generateError.message
          : "Could not generate your E-Book. Please try again.";
      console.error(
        `[onboarding] Ebook client wait ...... failed after ${formatOnboardingDuration(elapsed)}`,
        generateError
      );
      setActiveStage("failed");
      setError(message);
      setErrorMeta({
        requestId,
        fastCode,
        mapsiteId: null,
        stage: aborted ? "timeout" : "ebook_client",
      });
    } finally {
      window.clearTimeout(optimizeTimeoutId);
      if (generateTimeoutId !== undefined) {
        window.clearTimeout(generateTimeoutId);
      }
      setSaving(false);
      setStageDetail("");
    }
  }

  const activeIndex = stageIndex(activeStage);
  const fieldClass =
    "w-full bg-transparent py-1 text-[17px] leading-snug tracking-tight text-neutral-950 outline-none placeholder:text-neutral-400 disabled:opacity-40";
  const cardClass =
    "overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_40px_rgba(0,0,0,0.06)]";
  const tileClass = `${cardClass} flex min-w-0 flex-col items-stretch rounded-[18px] px-2 pb-2.5 pt-2`;
  const tileFieldClass =
    "w-full min-w-0 truncate bg-transparent py-0.5 text-center text-[12px] leading-snug tracking-tight text-neutral-950 outline-none placeholder:text-neutral-400 disabled:opacity-40";
  const rowClass =
    "flex min-h-[52px] items-center justify-between gap-4 px-5";

  return (
    <div
      className={
        embedded
          ? "flex flex-col items-center bg-transparent px-0 py-0 text-neutral-950 antialiased"
          : "mx-auto w-full max-w-4xl px-4 py-6 text-neutral-950 antialiased sm:px-6"
      }
    >
      <div className="w-full">
        {embedded && uploadOnly ? null : embedded ? (
          <div className="text-center">
            <p className="text-[12px] font-medium tracking-[0.22em] text-neutral-400">
              TALISBOOKS
            </p>
            <h2 className="mt-3 text-[22px] font-semibold leading-[1.08] tracking-[-0.035em]">
              Talisbook™ template
            </h2>
            <p className="mx-auto mt-4 max-w-[26rem] text-[22px] font-semibold leading-snug tracking-[-0.03em] text-neutral-950">
              {EBOOK_GENERATE_HELP_INSTRUCTION}
            </p>
            <p className="mx-auto mt-2 max-w-[26rem] text-[13px] leading-relaxed text-neutral-500">
              {EBOOK_GENERATE_HELP_EXPLANATION}
            </p>
            {fastCode ? (
              <p className="mt-3 text-[12px] tracking-tight text-neutral-400">
                {fastCode.toUpperCase()}
                {requestId ? (
                  <span className="text-neutral-300">
                    {" "}
                    · {requestId.slice(0, 8)}
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
        ) : (
          /* Same header pattern as the Ebook Editor and bookshelf pages. */
          <header>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              {fastCode
                ? fmt(uploadCopy.eyebrow, { code: fastCode.toUpperCase() })
                : uploadCopy.eyebrowNoCode}
            </p>
            <h1 className="text-xl font-semibold text-neutral-900">
              {uploadCopy.title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500">
              {uploadCopy.intro}
            </p>
          </header>
        )}
        {fastCode ? null : (
          <p className="mx-auto mt-5 max-w-[26rem] text-center text-[15px] leading-relaxed text-red-600">
            {bootstrapError ||
              "A FAST Code is required. Return to the Build Form and complete onboarding again. This page cannot create or discover a FAST Code on its own."}
          </p>
        )}

        {captionStep ? (
          <div className={`mt-12 ${cardClass} p-6`}>
            <p className="text-[13px] text-neutral-500">
              Caption {captionIndex + 1} of{" "}
              {pendingGenerateRef.current?.optimizedImages.length ?? 0}
            </p>
            <textarea
              value={captionDraft}
              onChange={(event) => setCaptionDraft(event.target.value)}
              rows={4}
              className="mt-4 w-full resize-none rounded-2xl bg-[#f5f5f7] px-4 py-3 text-[17px] tracking-tight outline-none"
              placeholder="Write a caption, or skip."
            />
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => commitCaption(true)}
                className="h-12 flex-1 rounded-md bg-[#e8e8ed] text-[15px] font-medium text-neutral-900 tsplits-btn tsplits-btn-grey"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => commitCaption(false)}
                className="h-12 flex-1 rounded-md bg-neutral-950 text-[15px] font-medium text-white tsplits-btn tsplits-btn-black"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
        <form
          onSubmit={handleSubmit}
          className={embedded && !uploadOnly ? "mt-12 space-y-5" : "mt-6 space-y-5"}
        >
          {!canGenerate ? null : (
            <>
              <div className={`${cardClass} px-6 py-7`}>
                <p className="text-center text-[13px] text-neutral-500">
                  {EBOOK_GENERATE_COVER_PDF_HELP}
                </p>
                <button
                  type="button"
                  disabled={converting || saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 flex h-[168px] w-full flex-col items-center justify-center rounded-[22px] bg-[#f5f5f7] text-[15px] font-medium text-neutral-950 transition hover:bg-[#ececef] disabled:opacity-40"
                >
                  <span>
                    {!showTemplateUi && frontCover && backCover
                      ? "Replace files"
                      : uploadOnly
                        ? uploadCopy.uploadModeChoosePdf
                        : "Upload PDF or images"}
                  </span>
                  <span className="mt-2 max-w-[16rem] text-center text-[12px] font-normal leading-relaxed text-neutral-400">
                    {uploadOnly
                      ? fmt(uploadCopy.uploadModeHint, { mb: EBOOK_UPLOAD_MAX_PDF_MB })
                      : fmt(uploadCopy.hint, {
                          mb: EBOOK_UPLOAD_MAX_PDF_MB,
                          pages: SELF_SERVICE_MAX_UPLOAD_IMAGES,
                        })}
                  </span>
                </button>
                {converting ? (
                  <p className="mt-4 text-center text-[13px] text-neutral-400">
                    {convertProgress || "Reading upload…"}
                  </p>
                ) : null}
                {!converting && uploadNotice ? (
                  <p
                    role="status"
                    className="mt-4 text-center text-[13px] text-neutral-500"
                  >
                    {uploadNotice}
                  </p>
                ) : null}
                <input
                  id={inputId}
                  ref={fileInputRef}
                  type="file"
                  accept={uploadOnly ? "application/pdf,.pdf" : BOOK_UPLOAD_ACCEPT}
                  multiple={!uploadOnly}
                  disabled={converting || saving}
                  className="sr-only"
                  onChange={(event) => {
                    const files = event.target.files
                      ? Array.from(event.target.files)
                      : [];
                    void handleBookFilesSelected(files);
                  }}
                />
                {!showTemplateUi && frontCover && backCover ? (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {(
                      [
                        { title: "Front", pick: frontCover },
                        { title: "Back", pick: backCover },
                      ] as const
                    ).map((slot) => (
                      <figure key={slot.title} className="text-center">
                        <div className="overflow-hidden rounded-[18px] bg-[#f5f5f7]">
                          <img
                            src={slot.pick.previewUrl}
                            alt={`${slot.title} cover preview`}
                            className="mx-auto h-44 w-auto max-w-full object-contain"
                          />
                        </div>
                        <figcaption className="mt-2 text-[12px] text-neutral-400">
                          {slot.title}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : null}
                {!showTemplateUi && uploads.length > 0 ? (
                  <div className="mt-6">
                    <p className="text-center text-[12px] text-neutral-400">
                      Interior
                    </p>
                    <ul className="mt-3 grid grid-cols-3 gap-2.5">
                      {uploads.map((item, index) => (
                        <li key={item.id} className="text-center">
                          <div className="overflow-hidden rounded-[14px] bg-[#f5f5f7]">
                            <img
                              src={item.previewUrl}
                              alt={`Interior page ${index + 1}`}
                              className="h-24 w-full object-contain"
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-neutral-400">
                            {index + 1}
                          </p>
                          <button
                            type="button"
                            disabled={converting || saving}
                            onClick={() => {
                              replaceInteriorIdRef.current = item.id;
                              replaceInteriorInputRef.current?.click();
                            }}
                            className="mt-1 inline-flex rounded-md bg-[#e8e8ed] px-2.5 py-1 text-[11px] font-medium text-neutral-950 transition hover:bg-[#dcdce2] disabled:opacity-40 tsplits-btn tsplits-btn-grey"
                          >
                            Replace
                          </button>
                        </li>
                      ))}
                    </ul>
                    <input
                      ref={replaceInteriorInputRef}
                      type="file"
                      accept={INTERIOR_REPLACE_ACCEPT}
                      disabled={converting || saving}
                      className="sr-only"
                      onChange={(event) => {
                        const files = event.target.files
                          ? Array.from(event.target.files)
                          : [];
                        void handleReplaceInterior(files);
                      }}
                    />
                  </div>
                ) : null}
                {uploadOnly ? null : (
                <div className="mt-6 border-t border-black/[0.06] pt-6">
                  <button
                    type="button"
                    aria-pressed={showTemplateUi}
                    disabled={converting || saving}
                    onClick={() => {
                      if (templateMode) return;
                      void loadRm22Template();
                    }}
                    className={`flex h-12 w-full items-center justify-center rounded-md text-[15px] font-medium transition disabled:opacity-40 ${
                      showTemplateUi
                        ? "bg-[#e8e8ed] text-neutral-500"
                        : "bg-white text-black ring-1 ring-black/[0.08] hover:bg-[#fafafa]"
                    }`}
                  >
                    {showTemplateUi
                      ? EBOOK_GENERATE_TEMPLATE_ACTION_ON
                      : EBOOK_GENERATE_TEMPLATE_ACTION}
                  </button>
                  <p className="mt-3 text-center text-[12px] leading-relaxed text-neutral-400">
                    {EBOOK_GENERATE_TEMPLATE_HELP}
                  </p>
                  {showTemplateUi ? (
                    <>
                      <Rm22TemplateFields
                        slots={rm22Slots}
                        disabled={converting || saving}
                        onChange={(next) => {
                          const productChanged = next.productId !== rm22Slots.productId;
                          setRm22Slots(next);
                          if (productChanged) void refreshProductPreview(next);
                        }}
                        onPickFile={(onFile) => {
                          slotFileHandlerRef.current = onFile;
                          slotFileInputRef.current?.click();
                        }}
                      />
                      <input
                        ref={slotFileInputRef}
                        type="file"
                        accept={INTERIOR_REPLACE_ACCEPT}
                        disabled={converting || saving}
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          const handler = slotFileHandlerRef.current;
                          slotFileHandlerRef.current = null;
                          if (!file || !handler) return;
                          if (!isAllowedEbookImageUpload(file)) {
                            setError(EBOOK_UPLOAD_UNSUPPORTED_MESSAGE);
                            return;
                          }
                          handler(file);
                        }}
                      />
                    </>
                  ) : null}
                </div>
                )}
              </div>

              {uploadOnly ? null : (
              <div className="grid grid-cols-4 gap-2">
                <label className={tileClass}>
                  <IdentityClipart kind="name" />
                  <span className="mt-1.5 text-center text-[11px] font-medium text-neutral-500">
                    Name
                  </span>
                  <input
                    value={agentName}
                    onChange={(event) => setAgentName(event.target.value)}
                    disabled={saving || converting}
                    className={tileFieldClass}
                    autoComplete="name"
                    placeholder="Name"
                  />
                </label>
                <label className={tileClass}>
                  <IdentityClipart kind="email" />
                  <span className="mt-1.5 text-center text-[11px] font-medium text-neutral-500">
                    Email
                  </span>
                  <input
                    type="email"
                    value={agentEmail}
                    onChange={(event) => setAgentEmail(event.target.value)}
                    disabled={saving || converting}
                    className={tileFieldClass}
                    autoComplete="email"
                    placeholder="Email"
                  />
                </label>
                <label
                  htmlFor={logoInputId}
                  className={`${tileClass} cursor-pointer transition hover:bg-[#fafafa] ${
                    converting || saving ? "pointer-events-none opacity-40" : ""
                  }`}
                >
                  {logoPreviewUrl ? (
                    <img
                      src={logoPreviewUrl}
                      alt="Brokerage logo preview"
                      className="h-11 w-full rounded-[12px] bg-[#f5f5f7] object-contain p-1.5"
                    />
                  ) : (
                    <IdentityClipart kind="logo" />
                  )}
                  <span className="mt-1.5 text-center text-[11px] font-medium text-neutral-500">
                    Logo
                  </span>
                  <span className="mt-0.5 truncate text-center text-[12px] tracking-tight text-neutral-950">
                    {logoFile ? logoFile.name : "Add"}
                  </span>
                  <input
                    id={logoInputId}
                    type="file"
                    accept={EBOOK_IMAGE_ACCEPT}
                    disabled={converting || saving}
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (file && !isAllowedEbookImageUpload(file)) {
                        setError(EBOOK_UPLOAD_UNSUPPORTED_MESSAGE);
                        event.target.value = "";
                        return;
                      }
                      setLogoFile(file);
                    }}
                    className="sr-only"
                  />
                </label>
                <label
                  htmlFor={agentPhotoInputId}
                  className={`${tileClass} cursor-pointer transition hover:bg-[#fafafa] ${
                    converting || saving ? "pointer-events-none opacity-40" : ""
                  }`}
                >
                  {photoPreviewUrl ? (
                    <img
                      src={photoPreviewUrl}
                      alt="Agent portrait preview"
                      className="h-11 w-full rounded-[12px] object-cover"
                    />
                  ) : (
                    <IdentityClipart kind="photo" />
                  )}
                  <span className="mt-1.5 text-center text-[11px] font-medium text-neutral-500">
                    Portrait
                  </span>
                  <span className="mt-0.5 truncate text-center text-[12px] tracking-tight text-neutral-950">
                    {agentPhotoFile ? agentPhotoFile.name : "Add"}
                  </span>
                  <input
                    id={agentPhotoInputId}
                    type="file"
                    accept={EBOOK_IMAGE_ACCEPT}
                    disabled={converting || saving}
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (file && !isAllowedEbookImageUpload(file)) {
                        setError(EBOOK_UPLOAD_UNSUPPORTED_MESSAGE);
                        event.target.value = "";
                        return;
                      }
                      setAgentPhotoFile(file);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              )}

              {showFlagIdentityChoice && !uploadOnly ? (
                <div className={`${cardClass} px-5 py-4`}>
                  <p className="text-[13px] font-medium text-neutral-950">
                    Choose for Flag
                  </p>
                  <div
                    className="mt-3 grid grid-cols-2 gap-2"
                    role="radiogroup"
                    aria-label="Choose for Flag"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={resolvedFlagIdentity === "address"}
                      disabled={saving || converting}
                      onClick={() => setFlagIdentity("address")}
                      className={`h-11 rounded-md text-[14px] font-medium transition disabled:opacity-40 ${
                        resolvedFlagIdentity === "address"
                          ? "bg-neutral-950 text-white"
                          : "bg-[#e8e8ed] text-neutral-950 hover:bg-[#dcdce2]"
                      }`}
                    >
                      Address
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={resolvedFlagIdentity === "name"}
                      disabled={saving || converting}
                      onClick={() => setFlagIdentity("name")}
                      className={`h-11 rounded-md text-[14px] font-medium transition disabled:opacity-40 ${
                        resolvedFlagIdentity === "name"
                          ? "bg-neutral-950 text-white"
                          : "bg-[#e8e8ed] text-neutral-950 hover:bg-[#dcdce2]"
                      }`}
                    >
                      Name
                    </button>
                  </div>
                </div>
              ) : null}

              {brokeragePhotosOnly && !error ? (
                <p className="px-1 text-center text-[13px] leading-relaxed text-neutral-500">
                  Photos will be taken from the brokerage website.
                </p>
              ) : null}

              {error ? (
                <p className="px-1 text-center text-[13px] leading-relaxed text-red-600">
                  {error}
                </p>
              ) : null}

              {uploadFailures.length > 0 ? (
                <ul className={`${cardClass} divide-y divide-black/[0.06]`}>
                  {uploadFailures.map((failure) => (
                    <li key={failure.id} className={`${rowClass} py-3`}>
                      <div className="min-w-0">
                        <p className="truncate text-[15px]">{failure.label}</p>
                        <p className="text-[12px] text-neutral-400">{failure.error}</p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void retryFailedUpload(failure)}
                        className="shrink-0 text-[15px] font-medium text-sky-600 disabled:opacity-40"
                      >
                        Retry
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {(saving || activeStage) && (
                <ol className={`${cardClass} space-y-0 px-5 py-4 text-[15px]`}>
                  {STAGE_ORDER.map((stage, index) => {
                    const done =
                      activeStage === "completed" ||
                      (activeIndex >= 0 && index < activeIndex);
                    const current = activeStage === stage;
                    return (
                      <li
                        key={stage}
                        className={`flex items-center justify-between py-1.5 ${
                          done
                            ? "text-neutral-950"
                            : current
                              ? "text-neutral-950"
                              : "text-neutral-300"
                        }`}
                      >
                        <span>
                          {EBOOK_GENERATION_STAGE_LABELS[stage]}
                          {current && stageDetail ? (
                            <span className="ml-2 text-[12px] font-normal text-neutral-400">
                              {stageDetail}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-[12px] text-neutral-400">
                          {done ? "Done" : current ? "Now" : ""}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              {uploadOnly && !error && uploadFailures.length === 0 ? (
                saving ? (
                  <p
                    role="status"
                    data-testid="ebook-upload-mode-progress"
                    className="px-1 text-center text-[15px] font-medium text-neutral-700"
                  >
                    {uploadCopy.uploadModeCreating}
                  </p>
                ) : null
              ) : (
              <button
                type="submit"
                disabled={!canGenerate || saving || converting}
                className="h-14 w-full rounded-md bg-neutral-950 text-[17px] font-medium tracking-tight text-white transition hover:bg-neutral-800 disabled:opacity-30 tsplits-btn tsplits-btn-black"
              >
                {saving
                  ? activeStage && activeStage !== "failed"
                    ? `${EBOOK_GENERATION_STAGE_LABELS[
                        activeStage === "completed"
                          ? "completed"
                          : activeStage
                      ]}${stageDetail ? ` (${stageDetail})` : ""}…`
                    : "Working…"
                  : converting
                    ? "Reading upload…"
                    : uploadFailures.length > 0
                      ? "Continue after retries"
                      : replaceBookId
                        ? "Update Talisbook™"
                        : uploadOnly
                          ? uploadCopy.uploadModeRetry
                          : "Generate Talisbook™"}
              </button>
              )}
            </>
          )}
        </form>
        )}
      </div>
    </div>
  );
}

function IdentityClipart({
  kind,
}: {
  kind: "name" | "email" | "logo" | "photo";
}) {
  return (
    <div
      className="flex h-11 items-center justify-center rounded-[12px] bg-[#f5f5f7]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 88 72"
        className="h-8 w-10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {kind === "name" ? (
          <>
            <rect x="14" y="10" width="60" height="52" rx="12" fill="#E8E8ED" />
            <circle cx="44" cy="30" r="10" fill="#C7C7CC" />
            <path
              d="M24 52c3.5-9 12-14 20-14s16.5 5 20 14"
              fill="#AEAEB2"
            />
          </>
        ) : null}
        {kind === "email" ? (
          <>
            <rect x="12" y="18" width="64" height="40" rx="10" fill="#E8E8ED" />
            <path
              d="M16 24l28 18 28-18"
              stroke="#AEAEB2"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M16 52l20-16"
              stroke="#C7C7CC"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M72 52L52 36"
              stroke="#C7C7CC"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        ) : null}
        {kind === "logo" ? (
          <>
            <rect x="18" y="14" width="52" height="46" rx="10" fill="#E8E8ED" />
            <path d="M28 48V32l16-10 16 10v16H28z" fill="#C7C7CC" />
            <rect x="40" y="36" width="8" height="12" rx="1.5" fill="#8E8E93" />
          </>
        ) : null}
        {kind === "photo" ? (
          <>
            <rect x="16" y="16" width="56" height="42" rx="10" fill="#E8E8ED" />
            <circle cx="44" cy="37" r="11" fill="#D1D1D6" />
            <circle cx="44" cy="37" r="6.5" fill="#8E8E93" />
            <rect x="22" y="22" width="10" height="6" rx="2" fill="#C7C7CC" />
          </>
        ) : null}
      </svg>
    </div>
  );
}

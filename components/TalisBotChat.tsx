"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  TALISU_DISCUSS_PATH,
  talisuHref,
} from "@/lib/talisu/talisu-links";
import { ROUTES } from "@/lib/routes";
import { shouldHidePublicStorefrontChrome } from "@/lib/admin-paths";
import { STOREFRONT_CHROME_CLASS } from "@/lib/storefront-chrome";
import {
  HOME_TALISBOT_SLOT_ID,
  HOME_TALISBOT_TOP_RIGHT_SLOT_ID,
} from "@/components/talispros/TalisprosHomeCornerLinks";
import OwnershipLearnMoreForm from "@/components/talispros/OwnershipLearnMoreForm";
import { getTalisBotSystemRole } from "@/lib/talispros/talisbot-knowledge";
import { useLocale, useT } from "@/lib/i18n/client";
import { TALISU_MKTS_HEADER_BLUE } from "@/lib/talisu/markets-pins";
import {
  OPEN_OWNERSHIP_CONTACT_EVENT,
  OWNERSHIP_CONTACT_TOPICS,
  type OpenOwnershipContactDetail,
} from "@/lib/talispros/ownership-contact";

const OPTION_CLASS =
  "w-full text-left px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm hover:border-black hover:bg-black hover:text-white transition-all duration-200 font-medium";

type TalisBotPosition = "left" | "right" | "top-right";
type BotStep = "greeting" | "knowledge" | "contact";

const DEFAULT_CONTACT_TOPIC = OWNERSHIP_CONTACT_TOPICS[0];

type HomePanelBox = {
  left: number;
  bottom: number;
  width: number;
  maxHeight: number;
};

/** Place the open homepage panel on the launcher slot, growing upward. */
function measureHomeTalisBotPanel(slot: HTMLElement): HomePanelBox {
  const rect = slot.getBoundingClientRect();
  const margin = 12;
  const width = Math.min(340, Math.max(260, window.innerWidth - margin * 2));
  let left = rect.left;
  if (left + width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - margin - width);
  }
  const bottom = Math.max(margin, window.innerHeight - rect.bottom);
  const maxHeight = Math.min(580, Math.max(0, window.innerHeight - bottom - margin));
  return { left, bottom, width, maxHeight };
}

export default function TalisBotChat({
  position = "right",
}: {
  position?: TalisBotPosition;
}) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useT();
  const b = t.bot;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<BotStep>("greeting");
  const [activeKnowledgeId, setActiveKnowledgeId] = useState<string | null>(null);
  const [contactTopic, setContactTopic] = useState<string>(DEFAULT_CONTACT_TOPIC);
  const contentRef = useRef<HTMLDivElement>(null);
  const [homeSlot, setHomeSlot] = useState<HTMLElement | null>(null);
  const [homeSlotReady, setHomeSlotReady] = useState(false);
  const [topRightSlot, setTopRightSlot] = useState<HTMLElement | null>(null);
  const [topRightSlotReady, setTopRightSlotReady] = useState(false);
  const [homePanelBox, setHomePanelBox] = useState<HomePanelBox>({
    left: 24,
    bottom: 24,
    width: 340,
    maxHeight: 580,
  });

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [step, activeKnowledgeId]);

  // Close when the route changes so a panel left open is not still open on return
  // (Ralf, Dec 22: TEB Options /mapsites).
  useEffect(() => {
    setOpen(false);
    setStep("greeting");
    setActiveKnowledgeId(null);
  }, [pathname]);

  // Programmatic opener for the Discuss a Project form (no homepage caller today:
  // Level 2 Learn More buttons go to the TalisU FAQ, not back to the bot;
  // the panel's first button is "Compare TEB Options" -> /mapsites).
  useEffect(() => {
    function onOpenContact(event: Event) {
      const detail = (event as CustomEvent<OpenOwnershipContactDetail>).detail;
      setContactTopic(detail?.topic || DEFAULT_CONTACT_TOPIC);
      setActiveKnowledgeId(null);
      setStep("contact");
      setOpen(true);
    }
    window.addEventListener(OPEN_OWNERSHIP_CONTACT_EVENT, onOpenContact);
    return () => window.removeEventListener(OPEN_OWNERSHIP_CONTACT_EVENT, onOpenContact);
  }, []);

  useEffect(() => {
    if (step === "contact" && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [step, contactTopic]);

  // Homepage launcher is portaled into the left-column slot. The open panel
  // stays fixed so the scrolling column cannot clip it.
  useLayoutEffect(() => {
    if (position !== "left") return;
    const slot = document.getElementById(HOME_TALISBOT_SLOT_ID);
    setHomeSlot(slot);
    setHomeSlotReady(true);
    if (!open || !slot) return;

    const apply = () => {
      const el = document.getElementById(HOME_TALISBOT_SLOT_ID);
      if (el) setHomePanelBox(measureHomeTalisBotPanel(el));
    };
    apply();
    window.addEventListener("resize", apply);
    document.addEventListener("scroll", apply, true);
    return () => {
      window.removeEventListener("resize", apply);
      document.removeEventListener("scroll", apply, true);
    };
  }, [position, open, pathname]);

  // Homepage top right: the launcher sits in the slot at the top right of the
  // mountain hero, so it stays on the photo on phones (where the hero is below
  // the fold) instead of covering the header area. The open panel is fixed.
  useLayoutEffect(() => {
    if (position !== "top-right") return;
    const find = () => {
      const el = document.getElementById(HOME_TALISBOT_TOP_RIGHT_SLOT_ID);
      setTopRightSlot(el);
      setTopRightSlotReady(true);
    };
    find();
    // The hero can mount after this shell (Suspense); keep watching for it.
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [position, pathname]);

  const reset = () => {
    setStep("greeting");
    setActiveKnowledgeId(null);
  };

  const openContactForm = () => {
    setContactTopic(DEFAULT_CONTACT_TOPIC);
    setStep("contact");
  };

  const activeKnowledge = b.knowledge.find((k) => k.id === activeKnowledgeId);

  const renderContent = () => {
    switch (step) {
      case "contact":
        return <OwnershipLearnMoreForm topic={contactTopic} onClose={reset} />;

      case "greeting":
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-4 py-8">
            <div className="w-16 h-16 bg-black rounded-3xl flex items-center justify-center mb-6 shadow-lg shadow-black/10">
              <Image src="/logo.png" alt="TalisBOT" width={40} height={40} className="invert" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-8">TalisBOT</h3>
            <div className="flex w-full flex-col gap-2">
              <Link
                href="/mapsites"
                className="w-full bg-black text-white py-4 rounded-2xl text-sm font-semibold hover:bg-gray-800 transition shadow-lg shadow-black/5"
              >
                {b.exploreTsplits}
              </Link>
              {/* Ralf (Oct 18): "Share a Project Vision" goes straight to the
                  TalisU page — no second in-bot form, no extra note/link. */}
              <Link
                href={talisuHref(TALISU_DISCUSS_PATH)}
                data-testid="talisbot-discuss"
                className="w-full border border-gray-200 bg-white text-gray-900 py-3.5 rounded-2xl text-sm font-semibold hover:bg-gray-50 transition"
              >
                {b.getHelp}
              </Link>
            </div>
            {/* Global Admin → Tsplits™ admin sign-in, in a new tab. */}
            <Link
              href={ROUTES.ADMIN_LOGIN}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 text-[11px] font-medium tracking-[0.04em] text-gray-400 no-underline hover:text-gray-600 hover:underline"
              data-testid="talisbot-global-admin-link"
            >
              {b.globalAdmin}
            </Link>
          </div>
        );

      case "knowledge":
        return (
          <div className="space-y-4 p-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <h4 className="text-[15px] font-semibold text-gray-900 px-1">{b.processesHeading}</h4>
            {activeKnowledge ? (
              <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-left">
                <h5 className="text-sm font-semibold text-gray-900">{activeKnowledge.title}</h5>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{activeKnowledge.body}</p>
                <button
                  type="button"
                  className="mt-3 text-sm font-medium text-[#046BD9]"
                  onClick={() => setActiveKnowledgeId(null)}
                >
                  {b.allTopics}
                </button>
                <button type="button" className={`${OPTION_CLASS} mt-3`} onClick={openContactForm}>
                  {b.contactAbout}
                </button>
              </div>
            ) : (
              <div className="grid gap-2">
                {b.knowledge.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveKnowledgeId(item.id)}
                    className={OPTION_CLASS}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
    }
  };

  if (shouldHidePublicStorefrontChrome(pathname)) {
    return null;
  }

  // Homepage only: top right. The open panel is fixed just below the blue
  // Tsplits™ header, under the header and its menus.
  const cornerClass =
    position === "left"
      ? "bottom-6 left-6"
      : position === "top-right"
        ? "top-[4.75rem] right-4 sm:right-6 lg:top-[5.5rem]"
        : "bottom-6 right-6";
  const cornerZClass = position === "top-right" ? "z-30" : "z-[1000]";
  const panelOriginClass =
    position === "left"
      ? "origin-bottom-left"
      : position === "top-right"
        ? "origin-top-right"
        : "origin-bottom-right";

  const launcher = (
    <div className={`bg-white/80 backdrop-blur-md p-1.5 rounded-[22px] shadow-2xl border border-white/50 font-sans ${STOREFRONT_CHROME_CLASS}`}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={b.openAria}
        className="bg-black text-white rounded-2xl w-14 h-14 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all duration-300 group"
      >
        <Image
          src="/logo.png"
          alt="Bot"
          width={28}
          height={28}
          className="invert group-hover:rotate-12 transition-transform"
        />
      </button>
    </div>
  );

  const panel = (
    <div
      className={`bg-white rounded-[32px] shadow-[0_24px_60px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden border border-gray-100 animate-in fade-in zoom-in duration-300 font-sans ${panelOriginClass} ${
        position === "left"
          ? ""
          : position === "top-right"
            ? "w-[340px] max-w-[calc(100vw-2rem)] max-h-[min(580px,calc(100dvh-6.5rem))]"
            : "w-[340px] max-w-[calc(100vw-3rem)] max-h-[min(580px,calc(100dvh-3rem))]"
      }`}
      style={
        position === "left"
          ? { width: homePanelBox.width, maxHeight: homePanelBox.maxHeight }
          : undefined
      }
    >
      {/* Sticky panel header: Back is always visible here (never scrolled away). */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-50 bg-white px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-black rounded-xl flex items-center justify-center">
            <Image src="/logo.png" alt="Bot" width={16} height={16} className="invert" />
          </div>
          <div className="flex flex-col">
            <span className="text-[13px] font-bold text-gray-900 leading-none">TalisBOT</span>
            <span
              className="text-[10px] font-medium mt-1"
              style={{ color: TALISU_MKTS_HEADER_BLUE }}
            >
              {b.subtitle}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {step !== "greeting" ? (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg px-2 py-1.5 text-[12px] font-semibold text-gray-500 transition hover:bg-gray-50 hover:text-black"
              data-testid="talisbot-back"
            >
              {b.back}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={b.closeAria}
            className="p-2 text-gray-400 hover:bg-gray-50 rounded-xl transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <div
        ref={contentRef}
        className={`min-h-0 flex-1 overflow-y-auto ${
          step === "contact" ? "px-5 pt-3 pb-4" : "px-6 pb-8"
        }`}
      >
        {renderContent()}
      </div>
    </div>
  );

  if (position === "left") {
    return (
      <>
        <span className="sr-only">{getTalisBotSystemRole(locale)}</span>
        {homeSlotReady && homeSlot && !open ? createPortal(launcher, homeSlot) : null}
        {homeSlotReady && !homeSlot && !open ? (
          <div className={`fixed ${cornerClass} z-[1000] font-sans ${STOREFRONT_CHROME_CLASS}`}>
            {launcher}
          </div>
        ) : null}
        {open ? (
          <div
            className={`fixed z-[1000] font-sans ${STOREFRONT_CHROME_CLASS}`}
            style={{ left: homePanelBox.left, bottom: homePanelBox.bottom }}
          >
            {panel}
          </div>
        ) : null}
      </>
    );
  }

  if (position === "top-right" && topRightSlotReady && topRightSlot) {
    return (
      <>
        <span className="sr-only">{getTalisBotSystemRole(locale)}</span>
        {!open ? createPortal(launcher, topRightSlot) : null}
        {open ? (
          <div
            className={`fixed ${cornerClass} ${cornerZClass} font-sans ${STOREFRONT_CHROME_CLASS}`}
            data-talisbot-position={position}
          >
            {panel}
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div
      className={`fixed ${cornerClass} ${cornerZClass} font-sans ${STOREFRONT_CHROME_CLASS}`}
      data-talisbot-position={position}
    >
      <span className="sr-only">{getTalisBotSystemRole(locale)}</span>
      {!open ? launcher : panel}
    </div>
  );
}

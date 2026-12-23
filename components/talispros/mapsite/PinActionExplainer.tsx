"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n/client";
import {
  FLAG_MESSAGE_POPOVER_WIDTH_CLASS,
  FLAG_MESSAGE_TEXT_CLASS,
} from "@/lib/talispros/mapsite-flag-messages";

export type PinActionExplainerId = "url" | "teb" | "tva" | "ttv" | "vital" | "interest";

const NAV_CLEAR_PX = 72;

function coarsePointer(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(hover: none), (pointer: coarse)").matches;
}

/**
 * Short explainer for a PIN card action. Portaled and fixed so the map
 * overflow and the sticky navbar cannot clip it. Hover and keyboard focus
 * open it; a tap on a coarse pointer opens it first and follows the control
 * on the next tap.
 */
export default function PinActionExplainer({
  action,
  children,
  links = null,
  copyOverride,
  uniform = false,
}: {
  action: PinActionExplainerId;
  children: ReactElement;
  /** Open links and owner actions shown under the write-up (PIN card buttons are display only). */
  links?: ReactNode;
  /** Claim preview uses its own explainer copy (Ralf, Dec 21). */
  copyOverride?: string;
  /** Same fixed width and height for URL, TEB, TVA and TTV. */
  uniform?: boolean;
}) {
  const copy = useT().mapsite.pinActions;
  const reactId = useId();
  const popoverId = `pin-action-${reactId.replace(/:/g, "")}`;
  const rootRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const bridgeRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  /** Invisible strip joining the PIN card and the write-up, so the pointer can cross to its links. */
  const [bridge, setBridge] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const text = copyOverride ?? copy[action];

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  function cancelHide() {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = null;
  }

  function scheduleHide() {
    cancelHide();
    hideTimer.current = window.setTimeout(() => setOpen(false), 260);
  }

  useEffect(() => {
    if (!open) return;
    function place() {
      const trigger = rootRef.current?.getBoundingClientRect();
      const pop = popRef.current?.getBoundingClientRect();
      if (!trigger) return;
      const margin = 8;
      const width = pop?.width || (uniform ? 352 : 320);
      const height = pop?.height || (uniform ? 168 : 120);
      // Sit above the whole PIN card (the flag) when the control lives in one,
      // so the explainer never covers the card's other buttons.
      const flag = rootRef.current
        ?.closest("[data-pin-flag]")
        ?.getBoundingClientRect();
      const above = flag ?? trigger;
      let top = above.top - height - margin;
      if (top < NAV_CLEAR_PX) top = (flag ?? trigger).bottom + margin;
      if (top + height > window.innerHeight - margin) {
        top = Math.max(NAV_CLEAR_PX, window.innerHeight - height - margin);
      }
      let left = trigger.left + trigger.width / 2 - width / 2;
      left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
      setPos({ top, left });
      const flagRect = flag ?? trigger;
      const popTop = top;
      const popBottom = top + height;
      if (popBottom <= flagRect.top + 1) {
        setBridge({
          top: popBottom - 2,
          left: Math.min(flagRect.left, left),
          width: Math.max(flagRect.right, left + width) - Math.min(flagRect.left, left),
          height: Math.max(0, flagRect.top - popBottom + 4),
        });
      } else if (popTop >= flagRect.bottom - 1) {
        setBridge({
          top: flagRect.bottom - 2,
          left: Math.min(flagRect.left, left),
          width: Math.max(flagRect.right, left + width) - Math.min(flagRect.left, left),
          height: Math.max(0, popTop - flagRect.bottom + 4),
        });
      } else {
        setBridge(null);
      }
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, text, links, uniform]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target) || popRef.current?.contains(target)) return;
      if (bridgeRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function show() {
    cancelHide();
    setOpen(true);
  }

  function onBlurCapture(event: FocusEvent<HTMLSpanElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && (rootRef.current?.contains(next) || popRef.current?.contains(next))) return;
    scheduleHide();
  }

  function onClickCapture(event: MouseEvent<HTMLSpanElement>) {
    if (!coarsePointer() || open) return;
    event.preventDefault();
    event.stopPropagation();
    show();
  }

  const popover = open ? (
    <>
    <div
      ref={popRef}
      id={popoverId}
      role="tooltip"
      data-testid={`pin-action-explainer-${action}`}
      className={`pointer-events-auto ${
        uniform
          ? "max-h-[min(18rem,calc(100vh-5rem))] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto px-3 py-2.5 text-[13px] leading-snug"
          : `${FLAG_MESSAGE_POPOVER_WIDTH_CLASS} px-4 py-3 text-[16px] leading-relaxed`
      } rounded-xl bg-white text-neutral-950 shadow-[0_12px_40px_rgba(0,0,0,0.28)] ring-1 ring-neutral-900/15`}
      style={{
        position: "fixed",
        top: pos?.top ?? -9999,
        left: pos?.left ?? 8,
        zIndex: 80,
      }}
      onMouseEnter={show}
      onMouseLeave={scheduleHide}
    >
      <p className={uniform ? "m-0 text-[13px] leading-snug" : FLAG_MESSAGE_TEXT_CLASS}>{text}</p>
      {links ? (
        <div className="mt-3 flex flex-wrap gap-2" data-testid={`pin-action-links-${action}`}>
          {links}
        </div>
      ) : null}
    </div>
    {bridge && bridge.height > 0 ? (
      <div
        ref={bridgeRef}
        aria-hidden
        data-testid={`pin-action-bridge-${action}`}
        style={{
          position: "fixed",
          top: bridge.top,
          left: bridge.left,
          width: bridge.width,
          height: bridge.height,
          zIndex: 79,
        }}
        onMouseEnter={show}
        onMouseLeave={scheduleHide}
      />
    ) : null}
    </>
  ) : null;

  return (
    <span
      ref={rootRef}
      className="pin-action-explainer block min-w-0 [&>*]:w-full"
      onMouseEnter={() => {
        if (!coarsePointer()) show();
      }}
      onMouseLeave={scheduleHide}
      onFocusCapture={show}
      onBlurCapture={onBlurCapture}
      onClickCapture={onClickCapture}
    >
      {children}
      {mounted && popover ? createPortal(popover, document.body) : null}
    </span>
  );
}

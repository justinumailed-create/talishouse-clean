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

export type PinActionExplainerId = "url" | "teb" | "tva" | "ttv" | "vital" | "interest" | "banner";

const NAV_CLEAR_PX = 72;
/** Button labels stay narrower than the PIN card so each one can sit on its own button. */
const ABOVE_MAX_PX = 184;
const BANNER_MAX_PX = 256;
/** Keep a button label inside the PIN card, with a small inset from each edge. */
const CARD_INSET_PX = 4;

/** Same black hover label as the PIN form account levels under /register. */
export const PIN_ACTION_EXPLAINER_CLASS =
  "pin-action-explainer-pop w-max max-w-[16rem] rounded-md bg-neutral-950 px-2 py-1 text-center text-[12px] font-semibold tracking-wide text-white shadow-lg";

/** Pure white. The global `p { color }` rule paints paragraphs grey on this black label. */
const PIN_ACTION_EXPLAINER_TEXT_STYLE = { color: "#ffffff" } as const;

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
  placement = "above",
}: {
  action: PinActionExplainerId;
  children: ReactElement;
  /** Open links and owner actions shown under the write-up (PIN card buttons are display only). */
  links?: ReactNode;
  /** Claim preview uses its own explainer copy (Ralf, Dec 21). */
  copyOverride?: string;
  /** Same fixed width and height for URL, TEB, TVA and TTV. */
  uniform?: boolean;
  /** Buttons sit the label just above; the cover picture opens it to the right. */
  placement?: "above" | "right";
}) {
  const copy = useT().mapsite.pinActions;
  const reactId = useId();
  const popoverId = `pin-action-${reactId.replace(/:/g, "")}`;
  const rootRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const bridgeRef = useRef<HTMLDivElement>(null);
  /** First coarse tap opens the label. The next tap follows the control. */
  const coarseTapArmed = useRef(false);
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  /** Inline: globals.css sets `* { max-width: 100% }`, which beats the Tailwind max-width utility. */
  const [maxWidthPx, setMaxWidthPx] = useState(placement === "right" ? BANNER_MAX_PX : ABOVE_MAX_PX);
  /** Invisible strip joining the PIN card and the write-up, so the pointer can cross to its links. */
  const [bridge, setBridge] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const text = copyOverride ?? copy[action];

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) coarseTapArmed.current = false;
  }, [open]);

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
      const root = rootRef.current;
      const control = (root?.firstElementChild as HTMLElement | null) ?? root;
      const trigger = control?.getBoundingClientRect();
      const popEl = popRef.current;
      const pop = popEl?.getBoundingClientRect();
      if (!trigger) return;
      const margin = 8;
      const gap = 4;
      const card = root?.closest("[data-pin-flag]");
      const cardRect = card?.getBoundingClientRect();
      let nextMax = placement === "right" ? BANNER_MAX_PX : ABOVE_MAX_PX;
      if (placement === "right") {
        const spaceRight = window.innerWidth - trigger.right - gap - margin;
        const spaceLeft = trigger.left - gap - margin;
        nextMax = Math.max(144, Math.min(BANNER_MAX_PX, spaceRight >= 144 ? spaceRight : spaceLeft));
      } else {
        nextMax = Math.min(ABOVE_MAX_PX, window.innerWidth - margin * 2);
        if (cardRect && cardRect.width > CARD_INSET_PX * 2) {
          nextMax = Math.min(nextMax, cardRect.width - CARD_INSET_PX * 2);
        }
      }
      if (nextMax !== maxWidthPx) setMaxWidthPx(nextMax);
      // Use the laid-out box. A first pass can run before the label text wraps.
      const width = Math.min(popEl?.offsetWidth || pop?.width || nextMax, nextMax);
      const height = popEl?.offsetHeight || pop?.height || (uniform ? 72 : 56);
      const maxLeft = Math.max(margin, window.innerWidth - width - margin);
      const maxTop = Math.max(NAV_CLEAR_PX, window.innerHeight - height - margin);
      let top: number;
      let left: number;
      if (placement === "right") {
        const spaceRight = window.innerWidth - trigger.right - gap - margin;
        if (spaceRight >= 144) {
          left = trigger.right + gap;
        } else {
          left = trigger.left - width - gap;
        }
        left = Math.max(margin, Math.min(left, maxLeft));
        top = trigger.top + trigger.height / 2 - height / 2;
        top = Math.max(NAV_CLEAR_PX, Math.min(top, maxTop));
      } else {
        // Just above the hovered button, like the PIN form labels under /register.
        top = trigger.top - height - gap;
        if (top < NAV_CLEAR_PX) top = trigger.bottom + gap;
        top = Math.max(NAV_CLEAR_PX, Math.min(top, maxTop));
        left = trigger.left + trigger.width / 2 - width / 2;
        left = Math.max(margin, Math.min(left, maxLeft));
        if (cardRect) {
          const minCardLeft = cardRect.left + CARD_INSET_PX;
          const maxCardLeft = cardRect.right - CARD_INSET_PX - width;
          left = Math.max(minCardLeft, Math.min(left, Math.max(minCardLeft, maxCardLeft)));
        }
      }
      setPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }));
      const popTop = top;
      const popBottom = top + height;
      const popRight = left + width;
      if (placement === "right") {
        if (left >= trigger.right - 1) {
          setBridge({
            top: Math.min(trigger.top, top),
            left: trigger.right - 2,
            width: Math.max(0, left - trigger.right + 4),
            height: Math.max(trigger.bottom, popBottom) - Math.min(trigger.top, top),
          });
        } else if (popRight <= trigger.left + 1) {
          setBridge({
            top: Math.min(trigger.top, top),
            left: popRight - 2,
            width: Math.max(0, trigger.left - popRight + 4),
            height: Math.max(trigger.bottom, popBottom) - Math.min(trigger.top, top),
          });
        } else {
          setBridge(null);
        }
      } else if (popBottom <= trigger.top + 1) {
        setBridge({
          top: popBottom - 2,
          left: Math.min(trigger.left, left),
          width: Math.max(trigger.right, left + width) - Math.min(trigger.left, left),
          height: Math.max(0, trigger.top - popBottom + 4),
        });
      } else if (popTop >= trigger.bottom - 1) {
        setBridge({
          top: trigger.bottom - 2,
          left: Math.min(trigger.left, left),
          width: Math.max(trigger.right, left + width) - Math.min(trigger.left, left),
          height: Math.max(0, popTop - trigger.bottom + 4),
        });
      } else {
        setBridge(null);
      }
    }
    place();
    let frame2 = 0;
    const frame = window.requestAnimationFrame(() => {
      place();
      frame2 = window.requestAnimationFrame(place);
    });
    const settle = window.setTimeout(place, 40);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => place());
    if (popRef.current) observer?.observe(popRef.current);
    if (rootRef.current?.firstElementChild) observer?.observe(rootRef.current.firstElementChild);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(frame2);
      window.clearTimeout(settle);
      observer?.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, text, links, uniform, placement, maxWidthPx]);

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
    if (!coarsePointer()) return;
    if (coarseTapArmed.current && open) {
      coarseTapArmed.current = false;
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    show();
    coarseTapArmed.current = true;
  }

  const popover = open ? (
    <>
    <div
      ref={popRef}
      id={popoverId}
      role="tooltip"
      data-testid={`pin-action-explainer-${action}`}
      data-placement={placement}
      className={`pointer-events-auto ${PIN_ACTION_EXPLAINER_CLASS}`}
      style={{
        position: "fixed",
        top: pos?.top ?? -9999,
        left: pos?.left ?? 8,
        zIndex: 80,
        maxWidth: maxWidthPx,
        color: "#ffffff",
      }}
      onMouseEnter={show}
      onMouseLeave={scheduleHide}
    >
      <span
        className="block text-[12px] font-semibold leading-snug tracking-wide text-white"
        style={PIN_ACTION_EXPLAINER_TEXT_STYLE}
      >
        {text}
      </span>
      {links ? (
        <div
          className="mt-2 flex flex-wrap justify-center gap-2 text-white"
          data-testid={`pin-action-links-${action}`}
          style={PIN_ACTION_EXPLAINER_TEXT_STYLE}
        >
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

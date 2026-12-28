"use client";

import Link from "next/link";
import { Fragment } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { TALISU_MKTS_HEADER_MARKETS_DROPDOWN } from "@/lib/talisu/markets-pins";
import { SPACE_CAPSULES_PATH } from "@/lib/talisu/space-capsules-path";
import { useT } from "@/lib/i18n/client";

function itemActive(href: string, pathname: string): boolean {
  const path = href.split("?")[0] || href;
  // The map pages only. Other destinations, including Adminland, match their path.
  if (path === "/markets") return pathname === "/markets" || pathname === "/markets/usa";
  if (path === "/talisu/mkts") return pathname === "/talisu/mkts";
  return pathname === path || pathname.startsWith(`${path}/`);
}

const MARKETS_SUBMENU = [
  { href: "/markets/usa", key: "usa" },
  { href: "/markets", key: "canada" },
] as const;

function marketsSubActive(href: string, pathname: string): boolean {
  return pathname === href;
}

const HOVER_CLOSE_MS = 320;

/**
 * Markets item (Ralf, Dec 13): hover (or click/tap) opens USA and Canada, each
 * opening its own market map. On wide screens the choices fly out to the left;
 * on phones they open right under Markets. After Markets is clicked, the
 * choices stay open until one is chosen or the visitor clicks elsewhere.
 * Hover close is delayed so the pointer can reach the fly-out.
 */
function MarketsSubmenu({ onNavigate, mobile = false }: { onNavigate: () => void; mobile?: boolean }) {
  const pathname = usePathname() || "";
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const subId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const onMarkets = pathname === "/markets" || pathname === "/markets/usa";
  const rowClass = mobile
    ? "flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left text-[15px] font-medium text-white transition"
    : "flex w-full items-center justify-between gap-3 whitespace-nowrap px-3.5 py-2 text-left text-[13px] font-medium transition sm:text-[14px]";

  function clearCloseTimer() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function closeMenu() {
    clearCloseTimer();
    setPinned(false);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        if (closeTimer.current !== null) {
          window.clearTimeout(closeTimer.current);
          closeTimer.current = null;
        }
        setPinned(false);
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (closeTimer.current !== null) {
          window.clearTimeout(closeTimer.current);
          closeTimer.current = null;
        }
        setPinned(false);
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <div
      ref={rootRef}
      className="relative"
      data-testid={mobile ? "mobile-markets-submenu" : "nav-markets-submenu"}
      onMouseEnter={
        mobile
          ? undefined
          : () => {
              clearCloseTimer();
              setOpen(true);
            }
      }
      onMouseLeave={
        mobile
          ? undefined
          : () => {
              if (pinned) return;
              clearCloseTimer();
              closeTimer.current = window.setTimeout(() => {
                setOpen(false);
                closeTimer.current = null;
              }, HOVER_CLOSE_MS);
            }
      }
    >
      <button
        type="button"
        role={mobile ? undefined : "menuitem"}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={subId}
        data-testid={mobile ? "mobile-markets-toggle" : "nav-markets-map"}
        onClick={() => {
          if (mobile) {
            setOpen((value) => !value);
            return;
          }
          setPinned(true);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            setPinned(true);
            setOpen(true);
          }
        }}
        className={`${rowClass} ${onMarkets || open ? "bg-white/20 text-white" : mobile ? "hover:bg-white/15" : "text-white/95 hover:bg-white/15"}`}
      >
        <span>{t.nav.marketsMenu.markets}</span>
        <svg aria-hidden viewBox="0 0 8 12" className={`h-2.5 w-2 shrink-0 transition ${mobile && open ? "rotate-90" : ""}`} fill="none">
          <path d="M1.5 1 6.5 6 1.5 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          id={subId}
          role="menu"
          className={
            mobile
              ? "mt-0.5"
              : "absolute right-full top-0 z-50 pr-1.5"
          }
        >
          <div
            className={
              mobile
                ? undefined
                : "min-w-[9.5rem] overflow-hidden rounded-lg border border-white/20 bg-[#035bb8] py-1 shadow-lg"
            }
          >
          {MARKETS_SUBMENU.map((entry) => (
            <Link
              key={entry.key}
              href={entry.href}
              role="menuitem"
              data-testid={`nav-markets-${entry.key}`}
              onClick={() => {
                closeMenu();
                onNavigate();
              }}
              className={`block whitespace-nowrap ${mobile ? "flex min-h-11 items-center rounded-md pl-6 pr-3 text-[15px]" : "px-3.5 py-2 text-[13px] sm:text-[14px]"} font-medium transition ${
                marketsSubActive(entry.href, pathname) ? "bg-white/20 text-white" : "text-white/95 hover:bg-white/15"
              }`}
            >
              {t.nav.marketsMenu[entry.key === "usa" ? "usa" : "canada"]}
            </Link>
          ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Locked Do More item: greyed, with a lock, no link (Space Capsules before Dec 14; Service Agreement, Arun Dec 14). */
export function LockedMenuItem({
  label,
  mobile = false,
  testId,
}: {
  label: string;
  mobile?: boolean;
  testId: string;
}) {
  return (
    <div
      role="menuitem"
      aria-disabled="true"
      data-testid={testId}
      className={`flex cursor-not-allowed select-none items-center justify-between gap-3 whitespace-nowrap font-medium text-white/50 ${
        mobile ? "min-h-11 rounded-md pl-6 pr-3 text-[15px]" : "px-3.5 py-2 text-[13px] sm:text-[14px]"
      }`}
    >
      <span>{label}</span>
      <Lock aria-hidden className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
    </div>
  );
}

/** Phone menu (hamburger panel): Markets row that opens USA and Canada. */
export function MobileMarketsSubmenu({ onNavigate }: { onNavigate: () => void }) {
  return <MarketsSubmenu mobile onNavigate={onNavigate} />;
}

function menuLabel(menuKey: string, t: ReturnType<typeof useT>): string {
  if (menuKey === "markets") return t.nav.marketsMenu.markets;
  if (menuKey === "agreement") return t.pmc.contract.title;
  if (menuKey === "built") return t.nav.marketsMenu.built;
  return t.nav.marketsMenu.marketing;
}

/** Blue-navbar Do More menu. Visible before anyone is signed in. */
export default function MarketsNavDropdown() {
  const pathname = usePathname() || "";
  const t = useT();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const onDoMore =
    pathname === "/markets" || pathname.startsWith("/markets/") || itemActive(SPACE_CAPSULES_PATH, pathname);
  const active =
    onDoMore || TALISU_MKTS_HEADER_MARKETS_DROPDOWN.some((item) => itemActive(item.href, pathname));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        data-testid="nav-markets-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
          active || open ? "bg-white/20 text-white" : "text-white hover:bg-white/15"
        }`}
      >
        {t.nav.markets}
        <svg aria-hidden viewBox="0 0 12 8" className={`h-2.5 w-2.5 transition ${open ? "rotate-180" : ""}`} fill="none">
          <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-50 mt-1.5 min-w-[13rem] rounded-lg border border-white/20 bg-[#035bb8] py-1 shadow-lg"
        >
          {TALISU_MKTS_HEADER_MARKETS_DROPDOWN.map((item) => {
            const label = menuLabel(item.menuKey, t);
            const admin = item.menuKey === "built";
            if (item.menuKey === "markets") {
              return <MarketsSubmenu key="markets" onNavigate={() => setOpen(false)} />;
            }
            // Space Capsules sits between TEB Samples and Service Agreement (unlocked, Arun Dec 14).
            if (item.menuKey === "agreement") {
              return (
                <Fragment key="capsules-agreement">
                  <Link
                    href={SPACE_CAPSULES_PATH}
                    role="menuitem"
                    data-testid="nav-markets-capsules"
                    onClick={() => setOpen(false)}
                    className={`block whitespace-nowrap px-3.5 py-2 text-[13px] font-medium transition sm:text-[14px] ${
                      itemActive(SPACE_CAPSULES_PATH, pathname) ? "bg-white/20 text-white" : "text-white/95 hover:bg-white/15"
                    }`}
                  >
                    {t.nav.marketsMenu.capsules}
                  </Link>
                  {/* Service Agreement is locked for now (Arun, Dec 14): greyed, with a lock, not clickable. */}
                  <LockedMenuItem label={label} testId="nav-markets-agreement-locked" />
                </Fragment>
              );
            }
            return (
              <Fragment key={item.menuKey}>
              {/* Adminland sits apart as its own admin section. */}
              {admin ? (
                <div
                  role="separator"
                  data-testid="nav-markets-admin-divider"
                  className="my-1 border-t border-white/25"
                />
              ) : null}
              <Link
                href={item.href}
                role="menuitem"
                data-testid={item.menuKey === "built" ? "nav-markets-built" : "nav-markets-marketing"}
                onClick={() => setOpen(false)}
                className={`block whitespace-nowrap px-3.5 py-2 text-[13px] font-medium transition sm:text-[14px] ${
                  itemActive(item.href, pathname) ? "bg-white/20 text-white" : "text-white/95 hover:bg-white/15"
                }`}
              >
                {admin ? (
                  <span className="flex items-center justify-between gap-3">
                    <span>{label}</span>
                    <ShieldCheck
                      aria-hidden
                      data-testid="nav-markets-admin-icon"
                      className="h-4 w-4 shrink-0 text-white/90"
                      strokeWidth={2}
                    />
                  </span>
                ) : (
                  label
                )}
              </Link>
              </Fragment>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

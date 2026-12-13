"use client";

import Link from "next/link";
import { Fragment } from "react";
import { ShieldCheck } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { TALISU_MKTS_HEADER_MARKETS_DROPDOWN } from "@/lib/talisu/markets-pins";
import { useT } from "@/lib/i18n/client";

function itemActive(href: string, pathname: string): boolean {
  const path = href.split("?")[0] || href;
  // The map pages only. Other destinations, including Adminland, match their path.
  if (path === "/markets") return pathname === "/markets" || pathname === "/markets/usa";
  if (path === "/talisu/mkts") return pathname === "/talisu/mkts";
  return pathname === path || pathname.startsWith(`${path}/`);
}

function menuLabel(menuKey: string, t: ReturnType<typeof useT>): string {
  if (menuKey === "markets") return t.nav.marketsMenu.markets;
  if (menuKey === "mediaDirectory") return t.nav.talisuMenu.mediaDirectory;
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
  const onDoMore = pathname === "/markets" || pathname.startsWith("/markets/");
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
          className="absolute right-0 z-50 mt-1.5 min-w-[13rem] overflow-hidden rounded-lg border border-white/20 bg-[#035bb8] py-1 shadow-lg"
        >
          {TALISU_MKTS_HEADER_MARKETS_DROPDOWN.map((item) => {
            const label = menuLabel(item.menuKey, t);
            const admin = item.menuKey === "built";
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
                data-testid={
                  item.menuKey === "markets"
                    ? "nav-markets-map"
                    : item.menuKey === "mediaDirectory"
                      ? "nav-markets-media-directory"
                    : item.menuKey === "agreement"
                      ? "nav-markets-agreement"
                      : item.menuKey === "built"
                        ? "nav-markets-built"
                        : "nav-markets-marketing"
                }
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

"use client";

import Link from "next/link";
import Image from "next/image";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  TALISU_MKTS_HEADER_BLUE,
  TALISU_MKTS_HEADER_LOGO_HREF,
  TALISU_MKTS_HEADER_MARKETS_DROPDOWN,
  TALISU_MKTS_HEADER_NAV,
} from "@/lib/talisu/markets-pins";
import { ROUTES } from "@/lib/routes";
import {
  readTalisUKbUnlocked,
  TALISU_KB_LOCKED_EVENT,
  TALISU_KB_OPEN_UNLOCK_EVENT,
  TALISU_KB_UNLOCKED_EVENT,
} from "@/lib/talisu/kb-gate";
import { TALISU_KB_PATH } from "@/lib/talisu/kb-content";
import TalisBrandMark from "@/components/talisu/TalisBrandMark";
import TalisUKbUnlockForm from "@/components/talisu/TalisUKbUnlockForm";
import { HOME_MARKET_PATH } from "@/lib/talisu/home-market-path";
import MarketsNavDropdown, { LockedMenuItem, MobileMarketsSubmenu } from "@/components/talisu/MarketsNavDropdown";
import { SPACE_CAPSULES_PATH } from "@/lib/talisu/space-capsules-path";
import LanguageSwitch from "@/components/i18n/LanguageSwitch";
import { useT } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** English nav label (stable id in TALISU_MKTS_HEADER_NAV) → localized text. */
function navLabel(t: Dictionary, label: string): string {
  switch (label) {
    case "Home":
      return t.nav.home;
    case "Markets":
      return t.nav.markets;
    case "Catalogue":
      return t.nav.catalogue;
    case "Register":
      return t.nav.register;
    default:
      return label;
  }
}

/** Simple public Contact Us page (Ralf, Dec 13). Sits between Register and Do More. */
const CONTACT_PATH = "/contact";

const MOBILE_LINK_CLASS =
  "flex min-h-11 items-center rounded-md px-3 text-[15px] font-medium text-white transition";
// Rendered as a div (not <p>) so the global unlayered `p { color }` rule in
// globals.css cannot override the light label colour on the blue panel.
const MOBILE_GROUP_CLASS =
  "mt-2 border-t border-white/25 px-3 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-white";

export type TalisUMktsHeaderVariant = "default" | "claimed-mapsite";

export type TalisUMktsHeaderProps = {
  /**
   * `claimed-mapsite`: replace Register with Dashboard (lock until real payment).
   * `default`: Home + Claim + Register | Do More. TalisU is not in the navbar.
   */
  variant?: TalisUMktsHeaderVariant;
  /**
   * Real activation payment success (not demo-only). Unlocks Dashboard.
   */
  dashboardUnlocked?: boolean;
  /** Destination when locked Dashboard → Register. Always Aisha's /talisu/reg, same tab. */
  registerHref?: string;
  /** Registered Mapsites offer Webster TWO here instead of Register. */
  projectHref?: string | null;
  projectLabel?: string;
  /** When Dashboard is unlocked, open the Mapsite pin dashboard. */
  onOpenDashboard?: () => void;
  /**
   * Paid owner (or admin) Dashboard dropdown. When set with `dashboardUnlocked`,
   * Dashboard opens a menu (same chrome as TalisU) instead of a single action.
   */
  dashboardMenuItems?: ReadonlyArray<{ id: string; label: string }>;
  /** Called with the chosen dashboard menu item id. */
  onSelectDashboardItem?: (id: string) => void;
};

function LockIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none">
      <path
        d="M4.5 7V5.5a3.5 3.5 0 0 1 7 0V7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect
        x="3"
        y="7"
        width="10"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="8" cy="10.25" r="1" fill="currentColor" />
    </svg>
  );
}

type DropdownPanel = "menu" | "kb-unlock";

export default function TalisUMktsHeader({
  variant = "default",
  dashboardUnlocked = false,
  registerHref = ROUTES.TALISU_REGISTER,
  projectHref = null,
  projectLabel = "",
  onOpenDashboard,
  dashboardMenuItems,
  onSelectDashboardItem,
}: TalisUMktsHeaderProps = {}) {
  const pathname = usePathname() || "/markets";
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<DropdownPanel>("menu");
  const [kbNext, setKbNext] = useState(TALISU_KB_PATH);
  const [registerPromptOpen, setRegisterPromptOpen] = useState(false);
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(false);
  const dashboardMenuId = useId();
  const dashboardMenuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const promptTitleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  // Mobile (< lg): one compact bar; every nav link + EN/DE lives in this menu.
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobilePath, setMobilePath] = useState(pathname);
  if (mobilePath !== pathname) {
    setMobilePath(pathname);
    setMobileOpen(false);
  }
  const mobileMenuId = useId();
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);

  const claimedMapsite = variant === "claimed-mapsite";
  const contactActive = pathname === CONTACT_PATH || pathname.startsWith(CONTACT_PATH + "/");
  const dashboardHasMenu =
    claimedMapsite &&
    dashboardUnlocked &&
    Boolean(dashboardMenuItems?.length) &&
    Boolean(onSelectDashboardItem);

  const mapsitesActive =
    pathname === HOME_MARKET_PATH ||
    pathname.startsWith(`${HOME_MARKET_PATH}/`) ||
    pathname.startsWith("/talispros/mapsite") ||
    pathname === "/mapsite" ||
    pathname.startsWith("/mapsite/");

  useEffect(() => {
    function closeKbPanel() {
      setOpen(false);
      setPanel("menu");
    }
    window.addEventListener(TALISU_KB_UNLOCKED_EVENT, closeKbPanel);
    window.addEventListener(TALISU_KB_LOCKED_EVENT, closeKbPanel);
    return () => {
      window.removeEventListener(TALISU_KB_UNLOCKED_EVENT, closeKbPanel);
      window.removeEventListener(TALISU_KB_LOCKED_EVENT, closeKbPanel);
    };
  }, []);

  // Locked /talisu/kb (or manage) asks the header to open unlock in-place — never /talisu?kbUnlock=
  useEffect(() => {
    function onOpenUnlock() {
      if (readTalisUKbUnlocked()) return;
      const next =
        pathname === TALISU_KB_PATH || pathname.startsWith(`${TALISU_KB_PATH}/`)
          ? pathname
          : TALISU_KB_PATH;
      setKbNext(next);
      setPanel("kb-unlock");
      setOpen(true);
      // Desktop nav is hidden on phones: show the unlock form in the menu.
      setMobileOpen(true);
    }
    window.addEventListener(TALISU_KB_OPEN_UNLOCK_EVENT, onOpenUnlock);
    return () => {
      window.removeEventListener(TALISU_KB_OPEN_UNLOCK_EVENT, onOpenUnlock);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !mobilePanelRef.current?.contains(target)
      ) {
        setOpen(false);
        setPanel("menu");
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setPanel("menu");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node;
      if (
        !mobilePanelRef.current?.contains(target) &&
        !mobileButtonRef.current?.contains(target)
      ) {
        setMobileOpen(false);
        setOpen(false);
        setPanel("menu");
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setOpen(false);
        setPanel("menu");
        mobileButtonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!registerPromptOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!promptRef.current?.contains(event.target as Node)) {
        setRegisterPromptOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setRegisterPromptOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [registerPromptOpen]);

  useEffect(() => {
    if (!dashboardMenuOpen) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!dashboardMenuRef.current?.contains(event.target as Node)) {
        setDashboardMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDashboardMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dashboardMenuOpen]);

  function handleDashboardClick() {
    if (dashboardHasMenu) {
      setDashboardMenuOpen((value) => !value);
      return;
    }
    if (dashboardUnlocked) {
      onOpenDashboard?.();
      return;
    }
    setRegisterPromptOpen(true);
  }

  function handleKbUnlockSuccess() {
    setMobileOpen(false);
    setOpen(false);
    setPanel("menu");
    const destination = kbNext || TALISU_KB_PATH;
    // Already on the KB page (inline gate) — stay put; gate listens for unlock event.
    if (
      pathname === destination ||
      pathname.startsWith(`${destination}/`) ||
      pathname === TALISU_KB_PATH ||
      pathname.startsWith(`${TALISU_KB_PATH}/`)
    ) {
      return;
    }
    router.push(destination);
  }

  function isNavActive(item: (typeof TALISU_MKTS_HEADER_NAV)[number]) {
    return item.label === "Home"
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  function renderMobileLink(
    href: string,
    label: string,
    active: boolean,
    indent = false,
  ) {
    return (
      <Link
        key={`m-${href}`}
        href={href}
        aria-current={active ? "page" : undefined}
        onClick={() => setMobileOpen(false)}
        className={`${MOBILE_LINK_CLASS} ${indent ? "pl-6" : ""} ${
          active ? "bg-white/20" : "hover:bg-white/15"
        }`}
      >
        {label}
      </Link>
    );
  }

  function renderNavLink(item: (typeof TALISU_MKTS_HEADER_NAV)[number]) {
    if (claimedMapsite && item.label === "Register" && dashboardHasMenu) {
      return (
        <div key="dashboard" ref={dashboardMenuRef} className="relative">
          <button
            type="button"
            onClick={handleDashboardClick}
            aria-haspopup="menu"
            aria-expanded={dashboardMenuOpen}
            aria-controls={dashboardMenuId}
            className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
              dashboardMenuOpen
                ? "bg-white/20 text-white"
                : "text-white hover:bg-white/15"
            }`}
          >
            {t.nav.dashboard}
            <svg
              aria-hidden
              viewBox="0 0 12 8"
              className={`h-2.5 w-2.5 transition ${dashboardMenuOpen ? "rotate-180" : ""}`}
              fill="none"
            >
              <path
                d="M1 1.5 6 6.5 11 1.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {dashboardMenuOpen ? (
            <div
              id={dashboardMenuId}
              role="menu"
              aria-label={t.nav.dashboard}
              className="absolute right-0 z-50 mt-1.5 min-w-[11.5rem] overflow-hidden rounded-lg border border-white/20 bg-[#035bb8] py-1 shadow-lg"
            >
              {dashboardMenuItems!.map((menuItem) => (
                <button
                  key={menuItem.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDashboardMenuOpen(false);
                    onSelectDashboardItem!(menuItem.id);
                  }}
                  className="block w-full whitespace-nowrap px-3.5 py-2 text-left text-[13px] font-medium text-white/95 transition hover:bg-white/15 sm:text-[14px]"
                >
                  {(t.mapsite.dashboardMenu as Record<string, string>)[
                    menuItem.id
                  ] ?? menuItem.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      );
    }

    if (claimedMapsite && item.label === "Register") {
      return (
        <div key="dashboard" className="relative">
          <button
            type="button"
            onClick={handleDashboardClick}
            aria-haspopup={dashboardUnlocked ? undefined : "dialog"}
            aria-expanded={dashboardUnlocked ? undefined : registerPromptOpen}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
              registerPromptOpen
                ? "bg-white/20 text-white"
                : "text-white hover:bg-white/15"
            }`}
          >
            {!dashboardUnlocked ? (
              <LockIcon className="h-3.5 w-3.5 shrink-0 opacity-95" />
            ) : null}
            {t.nav.dashboard}
          </button>
          {registerPromptOpen && !dashboardUnlocked ? (
            <div
              ref={promptRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={promptTitleId}
              className="absolute right-0 z-50 mt-1.5 w-[16.5rem]! min-w-[16.5rem] max-w-none! overflow-hidden rounded-lg border border-white/20 bg-[#035bb8] p-3 shadow-lg"
            >
              <p
                id={promptTitleId}
                className="text-[13px] font-semibold text-white"
              >
                {t.nav.dashboardLocked.title}
              </p>
              <p className="mt-1.5 text-[12px] leading-snug text-white/90">
                {t.nav.dashboardLocked.body}
              </p>
              {projectHref ? (
                <a
                  href={projectHref}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-md bg-white px-3 py-2 text-[13px] font-semibold text-[#035bb8] transition hover:bg-white/95"
                  onClick={() => setRegisterPromptOpen(false)}
                >
                  {projectLabel}
                </a>
              ) : (
                <a
                  href={registerHref}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-md bg-white px-3 py-2 text-[13px] font-semibold text-[#035bb8] transition hover:bg-white/95"
                  onClick={() => setRegisterPromptOpen(false)}
                >
                  {t.nav.dashboardLocked.cta}
                </a>
              )}
            </div>
          ) : null}
        </div>
      );
    }

    // Home (/) is exact-match so sub-routes don't light it.
    const active =
      item.label === "Home"
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={`${item.label}-${item.href}`}
        href={item.href}
        className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
          active ? "bg-white/20 text-white" : "text-white hover:bg-white/15"
        }`}
      >
        {navLabel(t, item.label)}
      </Link>
    );
  }

  return (
    <header
      data-testid="site-header"
      className="talisu-no-print sticky top-0 z-40 shrink-0 font-sans text-white shadow-sm print:hidden"
      style={{ backgroundColor: TALISU_MKTS_HEADER_BLUE }}
    >
      <div className="mx-auto flex max-w-[1920px] flex-nowrap items-center justify-between gap-3 px-3 py-2 sm:px-5 lg:flex-wrap lg:py-2.5 lg:pb-3.5">
        {/* One logo link: tree icon + Tsplits™ + tagline → Home "/". */}
        <Link
          href={TALISU_MKTS_HEADER_LOGO_HREF}
          data-testid="header-logo-link"
          className="flex min-w-0 cursor-pointer select-none items-center gap-2.5 rounded-md text-white no-underline hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Image
            src="/talisu/mkts/talisu-mark.png"
            alt=""
            width={40}
            height={43}
            draggable={false}
            className="pointer-events-none h-10 w-auto shrink-0 self-start rounded-sm object-contain object-top sm:h-11"
            priority
          />
          <TalisBrandMark tagline={t.nav.tagline} />
        </Link>

        <nav className="hidden flex-wrap items-center justify-end gap-1.5 sm:gap-2 lg:flex">
          {TALISU_MKTS_HEADER_NAV.filter((item) => item.label === "Home").map(
            (item) => renderNavLink(item),
          )}
          {/* Claim: public Home Market / Build Mapsite page (Ralf, Dec 5: Home, Claim, Register). */}
          <Link
            href={HOME_MARKET_PATH}
            data-testid="nav-mapsites-link"
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
              mapsitesActive
                ? "bg-white/20 text-white"
                : "text-white hover:bg-white/15"
            }`}
          >
            {t.nav.mapsites}
          </Link>
          {/* Claimed Mapsites: the Dashboard lives on the left Marketing card;
              the PMC sequence (Media Directory → Contract) lives in TalisU;
              the Tsplits™ page is the header logo link. */}
          {/* Paid Mapsite (real activation payment): never show Register. */}
          {claimedMapsite && dashboardHasMenu ? (
            TALISU_MKTS_HEADER_NAV.filter(
              (item) => item.label === "Register",
            ).map((item) => renderNavLink(item))
          ) : claimedMapsite ? null : (
            <Link
              href={ROUTES.TALISU_REGISTER}
              data-testid="nav-register-link"
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] ${
                pathname === ROUTES.TALISU_REGISTER ||
                pathname.startsWith(`${ROUTES.TALISU_REGISTER}/`)
                  ? "bg-white/20 text-white"
                  : "text-white hover:bg-white/15"
              }`}
            >
              {t.nav.register}
            </Link>
          )}

          <Link
            href={CONTACT_PATH}
            data-testid="nav-contact-link"
            className={"rounded-md px-3 py-1.5 text-[13px] font-medium transition sm:text-[15px] " + (contactActive ? "bg-white/20 text-white" : "text-white hover:bg-white/15")}
          >
            {t.nav.contact}
          </Link>

          <span
            aria-hidden
            data-testid="nav-register-divider"
            className="mx-0.5 hidden h-5 w-px shrink-0 bg-white/45 sm:inline-block"
          />
          <div ref={rootRef} className="relative">
            <MarketsNavDropdown />
            {panel === "kb-unlock" ? (
              <div
                id={menuId}
                role="dialog"
                className="absolute right-0 z-50 mt-1.5 w-80! min-w-[280px] max-w-none! overflow-hidden rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_12px_40px_rgba(0,0,0,0.16)]"
              >
                <button
                  type="button"
                  className="mb-3 text-[12px] font-medium text-neutral-500 transition hover:text-neutral-800"
                  onClick={() => setPanel("menu")}
                >
                  {t.nav.menuBack}
                </button>
                <TalisUKbUnlockForm
                  variant="navbar"
                  onSuccess={handleKbUnlockSuccess}
                />
              </div>
            ) : null}
          </div>

          <LanguageSwitch className="ml-0.5" />
        </nav>
        {/* Mobile (< lg): single compact bar — menu button opens every nav link + EN/DE. */}
        <button
          ref={mobileButtonRef}
          type="button"
          data-testid="mobile-menu-button"
          aria-expanded={mobileOpen}
          aria-controls={mobileMenuId}
          aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
          onClick={() => setMobileOpen((value) => !value)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none">
            {mobileOpen ? (
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen ? (
        <div
          ref={mobilePanelRef}
          id={mobileMenuId}
          data-testid="mobile-menu-panel"
          className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-white/20 px-3 pt-2 shadow-lg lg:hidden"
          style={{
            backgroundColor: TALISU_MKTS_HEADER_BLUE,
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          {open && panel === "kb-unlock" ? (
            <div className="rounded-2xl bg-white p-4 text-neutral-900">
              <button
                type="button"
                className="mb-3 inline-flex min-h-11 items-center text-[13px] font-medium text-neutral-500 transition hover:text-neutral-800"
                onClick={() => setPanel("menu")}
              >
                {t.nav.menuBack}
              </button>
              <TalisUKbUnlockForm
                variant="navbar"
                onSuccess={handleKbUnlockSuccess}
              />
            </div>
          ) : (
            <nav aria-label={t.nav.openMenu} className="flex flex-col">
              {TALISU_MKTS_HEADER_NAV.filter(
                (item) => item.label === "Home",
              ).map((item) =>
                renderMobileLink(
                  item.href,
                  navLabel(t, item.label),
                  isNavActive(item),
                ),
              )}
              {renderMobileLink(
                HOME_MARKET_PATH,
                t.nav.mapsites,
                mapsitesActive,
              )}

              {claimedMapsite && dashboardHasMenu ? (
                <>
                  <div
                    role="heading"
                    aria-level={2}
                    className={MOBILE_GROUP_CLASS}
                  >
                    {t.nav.dashboard}
                  </div>
                  {dashboardMenuItems!.map((menuItem) => (
                    <button
                      key={menuItem.id}
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onSelectDashboardItem!(menuItem.id);
                      }}
                      className={`${MOBILE_LINK_CLASS} w-full text-left text-white hover:bg-white/15`}
                    >
                      {(t.mapsite.dashboardMenu as Record<string, string>)[
                        menuItem.id
                      ] ?? menuItem.label}
                    </button>
                  ))}
                </>
              ) : claimedMapsite && !dashboardUnlocked ? (
                <div className="my-1 rounded-lg border border-white/20 p-3">
                  <div className="flex items-center gap-1.5 text-[14px] font-semibold text-white">
                    <LockIcon className="h-3.5 w-3.5 shrink-0" />
                    {t.nav.dashboardLocked.title}
                  </div>
                  <div className="mt-1.5 text-[13px] leading-snug text-white">
                    {t.nav.dashboardLocked.body}
                  </div>
                  {projectHref ? (
                    <a
                      href={projectHref}
                      onClick={() => setMobileOpen(false)}
                      className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-white px-3 text-center text-[14px] font-semibold text-[#035bb8]"
                    >
                      {projectLabel}
                    </a>
                  ) : (
                    <a
                      href={registerHref}
                      onClick={() => setMobileOpen(false)}
                      className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-white px-3 text-[14px] font-semibold text-[#035bb8]"
                    >
                      {t.nav.dashboardLocked.cta}
                    </a>
                  )}
                </div>
              ) : claimedMapsite ? null : (
                renderMobileLink(
                  ROUTES.TALISU_REGISTER,
                  t.nav.register,
                  pathname === ROUTES.TALISU_REGISTER ||
                    pathname.startsWith(`${ROUTES.TALISU_REGISTER}/`),
                )
              )}

              {renderMobileLink(CONTACT_PATH, t.nav.contact, contactActive)}

              <div
                role="separator"
                data-testid="mobile-register-divider"
                className="my-1 border-t border-white/25"
              />
              <div
                role="heading"
                aria-level={2}
                className="px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white"
              >
                {t.nav.markets}
              </div>
              {TALISU_MKTS_HEADER_MARKETS_DROPDOWN.map((item) => {
                if (item.menuKey === "built") {
                  const adminActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Fragment key={`m-${item.menuKey}`}>
                      <div
                        role="separator"
                        data-testid="mobile-markets-admin-divider"
                        className="my-1 border-t border-white/25"
                      />
                      <Link
                        href={item.href}
                        aria-current={adminActive ? "page" : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`${MOBILE_LINK_CLASS} pl-6 ${
                          adminActive ? "bg-white/20" : "hover:bg-white/15"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span>{t.nav.marketsMenu.built}</span>
                          <ShieldCheck
                            aria-hidden
                            data-testid="mobile-markets-admin-icon"
                            className="h-4 w-4 shrink-0 text-white/90"
                            strokeWidth={2}
                          />
                        </span>
                      </Link>
                    </Fragment>
                  );
                }
                if (item.menuKey === "markets") {
                  return <MobileMarketsSubmenu key="m-markets" onNavigate={() => setMobileOpen(false)} />;
                }
                const path = item.href.split("?")[0] || item.href;
                const itemActive = pathname === path || pathname.startsWith(`${path}/`);
                const link = renderMobileLink(
                  item.href,
                  item.menuKey === "agreement" ? t.pmc.contract.title : t.nav.marketsMenu.marketing,
                  itemActive,
                  true,
                );
                // Space Capsules sits between TEB Samples and Service Agreement (unlocked, Arun Dec 14).
                return item.menuKey === "agreement" ? (
                  <Fragment key="m-capsules-agreement">
                    {renderMobileLink(
                      SPACE_CAPSULES_PATH,
                      t.nav.marketsMenu.capsules,
                      pathname === SPACE_CAPSULES_PATH,
                      true,
                    )}
                    {/* Service Agreement is locked for now (Arun, Dec 14). */}
                    <LockedMenuItem mobile label={t.pmc.contract.title} testId="mobile-markets-agreement-locked" />
                  </Fragment>
                ) : (
                  link
                );
              })}

              <div className="mt-2 flex items-center justify-between border-t border-white/25 pt-2">
                <span className="text-[13px] font-medium text-white">
                  {t.langSwitch.groupLabel}
                </span>
                <LanguageSwitch size="touch" />
              </div>
            </nav>
          )}
        </div>
      ) : null}
    </header>
  );
}

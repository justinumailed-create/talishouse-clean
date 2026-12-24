"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_FINISH_MS,
  AUTO_TEB_LISTING_MS,
  AUTO_TEB_PROCESS_STEPS,
  autoTebPlacedTarget,
} from "@/lib/talispros/auto-teb-process";
import {
  AUTO_TEB_REQUEST_PATH,
  AUTO_TEB_REQUEST_PLACEMENTS_PATH,
  AUTO_TEB_REQUEST_STATUS_PATH,
  AUTO_TEB_REQUEST_STORAGE_KEY,
  readAutoTebStoredRequest,
  type AutoTebStoredRequest,
} from "@/lib/talispros/auto-teb-request";
import {
  applyAutoTebPlacements,
  autoTebBuildCollection,
  shuffleAutoTebListings,
  type AutoTebBuildLayout,
  type AutoTebBuildListing,
} from "@/lib/talispros/auto-teb-collection";
import AutoTebBuildBoard from "@/components/talispros/auto-teb/AutoTebBuildBoard";
import {
  AUTO_TEB_MARKETS,
  autoTebMarketByCode,
  localizeAutoTebListings,
} from "@/lib/talispros/auto-teb-markets";
import {
  AUTO_TEB_ASSIGN_FAST_CODE_PATH,
  AUTO_TEB_FAST_CODE_STORAGE_KEY,
  autoTebBookshelfPath,
  readAutoTebStoredFastCode,
} from "@/lib/talispros/auto-teb-fast-code";
import { displayRegisterFastCode } from "@/lib/talisu/register-fast-code";

type Phase = "idle" | "sending" | "running" | "finishing" | "done";

const NAV_BLUE_BUTTON =
  "inline-flex items-center justify-center rounded-md bg-[var(--talis-nav-blue)] font-semibold text-white transition hover:bg-[var(--talis-nav-blue-hover)] disabled:opacity-60 tsplits-btn tsplits-btn-blue";

function CheckMark({ onBlue = false }: { onBlue?: boolean }) {
  return (
    <span
      className={`auto-teb-check inline-flex h-7 w-7 items-center justify-center rounded-full ${
        onBlue ? "bg-white text-[var(--talis-nav-blue)]" : "bg-emerald-600 text-white"
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
        <path
          d="M3.2 8.2 6.4 11.3 12.8 4.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function LockMark({ label }: { label: string }) {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
        <rect x="3.2" y="7.2" width="9.6" height="6.2" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.4 7.2V5.4a2.6 2.6 0 0 1 5.2 0v1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function storeRequest(request: AutoTebStoredRequest) {
  window.localStorage.setItem(AUTO_TEB_REQUEST_STORAGE_KEY, JSON.stringify(request));
}

function subscribeReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function reducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

async function saveAutoTebPlacements(
  request: AutoTebStoredRequest,
  listings: AutoTebBuildListing[],
) {
  if (listings.length === 0) return;
  const placements = Object.fromEntries(listings.map((listing) => [listing.id, listing.layout]));
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(AUTO_TEB_REQUEST_PLACEMENTS_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: request.requestId,
          claimToken: request.claimToken,
          placements,
          listings: listings.map((listing) => ({
            id: listing.id,
            name: listing.name,
            place: listing.place,
            layout: listing.layout,
          })),
        }),
      });
      if (response.ok) return;
    } catch {
      // Retry a failed save so the admin still receives the finished placements.
    }
  }
}

export default function AutoTebProcess() {
  const t = useT().autoTebProcess;
  const [brokerage, setBrokerage] = useState("");
  const [marketCode, setMarketCode] = useState("");
  const [marketOpen, setMarketOpen] = useState(false);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [activeStep, setActiveStep] = useState(-1);
  const [awaitingContinue, setAwaitingContinue] = useState(false);
  const reduceMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => false);
  const [buildOrder, setBuildOrder] = useState<AutoTebBuildListing[]>([]);
  const [placements, setPlacements] = useState<Record<string, AutoTebBuildLayout>>({});
  const [placed, setPlaced] = useState(0);
  const [pendingRequest, setPendingRequest] = useState<AutoTebStoredRequest | null>(null);
  const [ebookHref, setEbookHref] = useState(AUTO_TEB_EXAMPLE_HREF);
  const [assignedFastCode, setAssignedFastCode] = useState("");
  const currentStepRef = useRef<HTMLElement | null>(null);
  const continueRef = useRef<HTMLButtonElement | null>(null);
  const finishRef = useRef<HTMLDivElement | null>(null);
  const pendingRequestRef = useRef<AutoTebStoredRequest | null>(null);
  const placedListingsRef = useRef<AutoTebBuildListing[]>([]);
  const placementsSavedRef = useRef(false);
  const collection = autoTebBuildCollection();
  const placedListings = applyAutoTebPlacements(buildOrder, placements);
  const selectedMarket = autoTebMarketByCode(marketCode);
  const total = AUTO_TEB_PROCESS_STEPS.length;
  const playing = phase === "running" || phase === "finishing" || phase === "done";
  const completedCount =
    phase === "finishing" || phase === "done" ? total : phase === "running" ? activeStep : 0;
  const progressLabel =
    phase === "running"
      ? t.stepOf.replace("{n}", String(activeStep + 1)).replace("{total}", String(total))
      : phase === "finishing" || phase === "done"
        ? t.stepOf.replace("{n}", String(total)).replace("{total}", String(total))
        : t.stepOf.replace("{n}", "0").replace("{total}", String(total));
  const currentCopy = activeStep >= 0 ? t.steps[activeStep] : null;

  useEffect(() => {
    pendingRequestRef.current = pendingRequest;
  }, [pendingRequest]);

  useEffect(() => {
    placedListingsRef.current = placedListings;
  }, [placedListings]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readAutoTebStoredRequest(window.localStorage.getItem(AUTO_TEB_REQUEST_STORAGE_KEY));
      if (!stored) return;
      setPendingRequest(stored);
      setBrokerage(stored.brokerage);
      setMarketCode(stored.marketCode);
      setPhase("done");
      setActiveStep(AUTO_TEB_PROCESS_STEPS.length - 1);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const stored = readAutoTebStoredFastCode(
        window.localStorage.getItem(AUTO_TEB_FAST_CODE_STORAGE_KEY),
      );
      if (stored) setAssignedFastCode(stored);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!pendingRequest) return;
    let cancelled = false;

    async function checkStatus() {
      if (!pendingRequest) return;
      try {
        const response = await fetch(AUTO_TEB_REQUEST_STATUS_PATH, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestId: pendingRequest.requestId,
            claimToken: pendingRequest.claimToken,
          }),
        });
        const payload = (await response.json().catch(() => null)) as {
          ok?: boolean;
          ebookHref?: string | null;
          fastCode?: string | null;
        } | null;
        if (cancelled) return;
        if (response.status === 404) {
          window.localStorage.removeItem(AUTO_TEB_REQUEST_STORAGE_KEY);
          setPendingRequest(null);
          setPhase("idle");
          return;
        }
        if (!response.ok || !payload?.ok) return;
        if (payload.ebookHref) setEbookHref(payload.ebookHref);
        if (payload.fastCode) setAssignedFastCode(payload.fastCode);
      } catch {
        // Keep the finished book visible if the status check fails.
      }
    }

    void checkStatus();
    const id = window.setInterval(() => {
      void checkStatus();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [pendingRequest]);

  useEffect(() => {
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
    if (phase === "running" && activeStep >= 0) {
      currentStepRef.current?.scrollIntoView({ behavior, block: "start" });
    }
    if (phase === "finishing" || phase === "done") {
      finishRef.current?.scrollIntoView({ behavior, block: "center" });
    }
  }, [phase, activeStep, reduceMotion]);

  useEffect(() => {
    if (phase !== "running" || activeStep < 0 || awaitingContinue || reduceMotion || buildOrder.length === 0) return;
    const target = autoTebPlacedTarget(activeStep, total, buildOrder.length);
    const id = window.setInterval(() => {
      setPlaced((count) => {
        if (count >= target) {
          window.clearInterval(id);
          setAwaitingContinue(true);
          return count;
        }
        const next = count + 1;
        if (next >= target) {
          window.clearInterval(id);
          setAwaitingContinue(true);
        }
        return next;
      });
    }, AUTO_TEB_LISTING_MS);
    return () => window.clearInterval(id);
  }, [phase, activeStep, awaitingContinue, buildOrder, reduceMotion, total]);

  useEffect(() => {
    if (!awaitingContinue) return;
    continueRef.current?.focus();
  }, [awaitingContinue]);

  useEffect(() => {
    if (phase !== "finishing") return;
    const id = window.setTimeout(() => {
      setPhase("done");
      const request = pendingRequestRef.current;
      const listings = placedListingsRef.current;
      if (request && listings.length > 0 && !placementsSavedRef.current) {
        placementsSavedRef.current = true;
        void saveAutoTebPlacements(request, listings);
      }
    }, AUTO_TEB_FINISH_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  function startSteps() {
    const market = autoTebMarketByCode(marketCode);
    if (!market) return;
    const order = shuffleAutoTebListings(localizeAutoTebListings(collection, market));
    for (const listing of order) {
      const photo = new window.Image();
      photo.src = listing.photo;
    }
    placementsSavedRef.current = false;
    setBuildOrder(order);
    setPlacements({});
    setPhase("running");
    setActiveStep(0);
    if (reduceMotion || order.length === 0) {
      setPlaced(autoTebPlacedTarget(0, total, order.length));
      setAwaitingContinue(true);
      return;
    }
    setPlaced(0);
    setAwaitingContinue(false);
  }

  function onBack() {
    if (phase !== "running" || !awaitingContinue || activeStep <= 0) return;
    const prevStep = activeStep - 1;
    setActiveStep(prevStep);
    setPlaced(autoTebPlacedTarget(prevStep, total, buildOrder.length));
    setAwaitingContinue(true);
  }

  function onChangePlacement(listingId: string, layout: AutoTebBuildLayout) {
    setPlacements((current) => ({ ...current, [listingId]: layout }));
  }

  function onContinue() {
    if (phase !== "running" || !awaitingContinue) return;
    if (activeStep >= total - 1) {
      setPlaced(buildOrder.length);
      setAwaitingContinue(false);
      setPhase("finishing");
      return;
    }
    const nextStep = activeStep + 1;
    setActiveStep(nextStep);
    if (reduceMotion) {
      setPlaced(autoTebPlacedTarget(nextStep, total, buildOrder.length));
      setAwaitingContinue(true);
      return;
    }
    setAwaitingContinue(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRequest) return;
    if (!assignedFastCode) {
      setError(t.needFastCode);
      return;
    }
    const value = brokerage.trim();
    if (!value) {
      setError(t.needBrokerage);
      return;
    }
    if (!marketCode) {
      setMarketOpen(true);
      setError(t.needMarket);
      return;
    }
    setError("");
    setAwaitingContinue(false);
    setPhase("sending");
    try {
      const response = await fetch(AUTO_TEB_REQUEST_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: value, marketCode, fastCode: assignedFastCode }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        requestId?: string;
        claimToken?: string;
        requestedAt?: string;
      } | null;
      if (!response.ok || !payload?.ok || !payload.requestId || !payload.claimToken) {
        setPhase("idle");
        setError(t.requestFailed);
        return;
      }
      const stored: AutoTebStoredRequest = {
        requestId: payload.requestId,
        claimToken: payload.claimToken,
        brokerage: value,
        marketCode,
        requestedAt: payload.requestedAt || new Date().toISOString(),
      };
      storeRequest(stored);
      setPendingRequest(stored);
    } catch {
      setPhase("idle");
      setError(t.requestFailed);
      return;
    }
    startSteps();
  }

  const busy = phase === "sending" || phase === "running" || phase === "finishing" || Boolean(pendingRequest);
  const showReady = phase === "done";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10" data-testid="auto-teb-process">
      <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {t.eyebrow}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-neutral-950 sm:text-[34px]">
        {t.title}
      </h1>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-neutral-700">{t.intro}</p>

      {!assignedFastCode && !pendingRequest ? (
        <section
          className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
          data-testid="auto-teb-need-fast-code"
          aria-labelledby="auto-teb-need-fast-code-title"
        >
          <h2 id="auto-teb-need-fast-code-title" className="m-0 text-[22px] font-semibold tracking-tight text-neutral-950">
            {t.assignFastCode}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.needFastCode}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.needFastCodeBody}</p>
          <Link
            href={AUTO_TEB_ASSIGN_FAST_CODE_PATH}
            data-testid="auto-teb-assign-fast-code"
            className={`${NAV_BLUE_BUTTON} mt-4 h-11 px-5 text-[14px]`}
          >
            {t.assignFastCode}
          </Link>
        </section>
      ) : (
      <section
        className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
        data-testid="auto-teb-request"
        aria-labelledby="auto-teb-request-title"
      >
        <h2 id="auto-teb-request-title" className="m-0 text-[22px] font-semibold tracking-tight text-neutral-950">
          {t.promptTitle}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.promptBody}</p>
        {assignedFastCode ? (
          <p className="mt-3 text-[15px] font-medium text-neutral-800" data-testid="auto-teb-request-fast-code">
            {t.assignReady.replace("{code}", displayRegisterFastCode(assignedFastCode))}
          </p>
        ) : null}
        <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
          <div className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="auto-teb-brokerage">
            {t.fieldLabel}
          </label>
          <input
            id="auto-teb-brokerage"
            name="brokerage"
            value={brokerage}
            onChange={(event) => {
              setBrokerage(event.target.value);
              if (event.target.value.trim()) setMarketOpen(true);
            }}
            placeholder={t.fieldPlaceholder}
            autoComplete="organization"
            disabled={busy}
            data-testid="auto-teb-brokerage"
            className="h-12 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-4 text-[15px] text-neutral-950 outline-none focus:border-[var(--talis-nav-blue)] tsplits-btn tsplits-btn-blue"
          />
          <button
            type="submit"
            disabled={busy}
            data-testid="auto-teb-request-button"
            className={`${NAV_BLUE_BUTTON} h-12 px-5 text-[15px]`}
          >
            {busy ? t.requesting : t.requestButton}
          </button>
          </div>
          {brokerage.trim() ? (
            <div className="relative" data-testid="auto-teb-market">
              <label className="mb-1 block text-[13px] font-medium text-neutral-700" htmlFor="auto-teb-market-button">
                {t.marketLabel}
              </label>
              <button
                id="auto-teb-market-button"
                type="button"
                disabled={busy}
                aria-haspopup="listbox"
                aria-expanded={marketOpen}
                data-testid="auto-teb-market-button"
                onClick={() => setMarketOpen((open) => !open)}
                className="flex h-12 w-full items-center justify-between rounded-md border border-neutral-300 bg-white px-4 text-left text-[15px] text-neutral-950 tsplits-btn tsplits-btn-white"
              >
                <span>{selectedMarket ? `${selectedMarket.code} ${selectedMarket.name}` : t.marketPlaceholder}</span>
                <span aria-hidden="true">▾</span>
              </button>
              {marketOpen ? (
                <ul
                  role="listbox"
                  data-testid="auto-teb-market-list"
                  className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-2xl border border-neutral-200 bg-white py-2 shadow-[0_12px_30px_rgba(0,0,0,0.12)]"
                >
                  {AUTO_TEB_MARKETS.map((market) => (
                    <li key={market.code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={market.code === marketCode}
                        data-testid={`auto-teb-market-${market.code}`}
                        className="block w-full px-4 py-2 text-left text-[14px] text-neutral-800 hover:bg-neutral-50"
                        onClick={() => {
                          setMarketCode(market.code);
                          setMarketOpen(false);
                          setError("");
                        }}
                      >
                        {market.code} {market.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </form>
        {error ? (
          <p className="mt-3 text-[14px] text-neutral-800" data-testid="auto-teb-error" role="alert">
            {error}
          </p>
        ) : null}
        {phase === "running" && !awaitingContinue ? (
          <p className="mt-3 text-[14px] font-medium text-neutral-700" data-testid="auto-teb-running">
            {t.runningNote}
          </p>
        ) : null}
      </section>
      )}

      {playing ? (
        <div
          className="mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-5"
          data-testid="auto-teb-progress"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 text-[14px] font-semibold text-neutral-950" data-testid="auto-teb-step-counter">
              {progressLabel}
            </p>
            <p className="m-0 text-[13px] font-medium text-neutral-600">
              {completedCount}/{total}
            </p>
          </div>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completedCount}
            aria-label={progressLabel}
          >
            <div
              className="auto-teb-progress-fill h-full rounded-full bg-emerald-600"
              style={{ width: `${(completedCount / total) * 100}%` }}
            />
          </div>
          <ol className="mt-4 flex list-none items-center justify-between gap-2 p-0">
            {AUTO_TEB_PROCESS_STEPS.map((step, index) => {
              const done = index < completedCount || phase === "finishing" || phase === "done";
              const current = phase === "running" && index === activeStep;
              const locked = playing && !done && !current;
              return (
                <li key={step.id} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  {done ? (
                    <CheckMark />
                  ) : current ? (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-[12px] font-semibold text-amber-950">
                      {index + 1}
                    </span>
                  ) : locked ? (
                    <LockMark label={t.stepLocked} />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-neutral-200 text-[12px] font-semibold text-neutral-600">
                      {index + 1}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {phase === "running" && currentCopy ? (
        <article
          ref={currentStepRef}
          data-testid={`auto-teb-step-${activeStep + 1}`}
          data-state={awaitingContinue ? "waiting" : "current"}
          className="auto-teb-step-current mt-6 rounded-2xl border border-amber-400 bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-5"
        >
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
            {t.stepLabel.replace("{n}", String(activeStep + 1))}
          </p>
          <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-neutral-950">{currentCopy.title}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{currentCopy.body}</p>
          {selectedMarket && placedListings.length > 0 ? (
            <AutoTebBuildBoard
              embedded
              listings={placedListings}
              placed={placed}
              market={selectedMarket}
              canEditPlacement={awaitingContinue}
              onChangePlacement={onChangePlacement}
              labels={{
                buildHeading: t.buildHeading,
                listingsPlaced: t.listingsPlaced,
                layoutFull: t.layoutFull,
                layoutQuarter: t.layoutQuarter,
                layoutClassifieds: t.layoutClassifieds,
                marketMapCaption: t.marketMapCaption,
                listingLines: t.listingLines,
                placementLabel: t.placementLabel,
                placementHint: t.placementHint,
                changePlacement: t.changePlacement,
              }}
            />
          ) : null}
          <p className="mt-3 text-[13px] font-medium text-amber-700">
            {awaitingContinue ? t.stepDone : t.stepRunning}
          </p>
          {awaitingContinue ? (
            <div className="mt-5 flex flex-col items-start gap-2" data-testid="auto-teb-continue-cue">
              <p className="m-0 text-[14px] font-medium text-neutral-800">{t.continueHint}</p>
              <div className="flex flex-row items-center gap-3" data-testid="auto-teb-step-nav">
                <button
                  type="button"
                  data-testid="auto-teb-back"
                  onClick={onBack}
                  disabled={activeStep <= 0}
                  className="inline-flex h-12 items-center justify-center rounded-md border border-neutral-300 bg-white px-5 text-[15px] font-semibold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50 tsplits-btn tsplits-btn-white"
                >
                  {t.backButton}
                </button>
                <button
                  ref={continueRef}
                  type="button"
                  data-testid="auto-teb-continue"
                  onClick={onContinue}
                  className={`${NAV_BLUE_BUTTON} auto-teb-continue h-12 px-5 text-[15px]`}
                >
                  {t.continueButton}
                  <span className="auto-teb-continue-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </article>
      ) : null}

      {phase === "finishing" || phase === "done" ? (
        <div
          ref={finishRef}
          className="auto-teb-finish mt-6 rounded-2xl border border-[var(--talis-nav-blue)] bg-[var(--talis-nav-blue)] p-5 text-white sm:p-6"
          data-testid="auto-teb-finish"
        >
          <div className="flex items-start gap-3">
            <CheckMark onBlue />
            <div>
              <p className="m-0 text-[20px] font-semibold tracking-tight !text-white">{t.finishTitle}</p>
              <p className="mt-2 text-[15px] leading-relaxed !text-white/90">{t.finishBody}</p>
            </div>
          </div>
        </div>
      ) : null}

      {showReady ? (
        <div
          className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          data-testid="auto-teb-result"
        >
          <p className="m-0 text-[16px] font-semibold text-neutral-950">{t.readyTitle}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.readyBody}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link
              href={assignedFastCode ? autoTebBookshelfPath(assignedFastCode) : ebookHref}
              data-testid="auto-teb-open-example"
              className={`${NAV_BLUE_BUTTON} h-11 px-5 text-[14px]`}
            >
              {assignedFastCode ? t.assignOpenBookshelf : t.openEbook}
            </Link>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-neutral-700" data-testid="auto-teb-live-copy-note">
            <Link
              href="/contact"
              data-testid="auto-teb-contact-team"
              className="font-semibold text-[var(--talis-nav-blue)] underline-offset-2 hover:underline"
            >
              {t.liveCopyContact}
            </Link>
            {t.liveCopyRest}
          </p>
        </div>
      ) : null}

      <p className="mt-6">
        <Link href="/mapsites" className="text-[14px] font-medium text-neutral-700 underline-offset-2 hover:underline">
          {t.backToOptions}
        </Link>
      </p>
    </div>
  );
}

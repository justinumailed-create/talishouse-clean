"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n/client";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_FINISH_MS,
  AUTO_TEB_PROCESS_STEPS,
  AUTO_TEB_STEP_MS,
} from "@/lib/talispros/auto-teb-process";
import {
  AUTO_TEB_REQUEST_PATH,
  AUTO_TEB_REQUEST_STATUS_PATH,
  AUTO_TEB_REQUEST_STORAGE_KEY,
  readAutoTebStoredRequest,
  type AutoTebStoredRequest,
} from "@/lib/talispros/auto-teb-request";
import {
  autoTebBuildCollection,
  shuffleAutoTebListings,
  type AutoTebBuildListing,
} from "@/lib/talispros/auto-teb-collection";
import AutoTebBuildBoard from "@/components/talispros/auto-teb/AutoTebBuildBoard";
import {
  AUTO_TEB_MARKETS,
  autoTebMarketByCode,
  localizeAutoTebListings,
} from "@/lib/talispros/auto-teb-markets";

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

function LockMark() {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500"
      aria-hidden="true"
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

export default function AutoTebProcess() {
  const t = useT().autoTebProcess;
  const [brokerage, setBrokerage] = useState("");
  const [marketCode, setMarketCode] = useState("");
  const [marketOpen, setMarketOpen] = useState(false);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [activeStep, setActiveStep] = useState(-1);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [buildOrder, setBuildOrder] = useState<AutoTebBuildListing[]>([]);
  const [placed, setPlaced] = useState(0);
  const [pendingRequest, setPendingRequest] = useState<AutoTebStoredRequest | null>(null);
  const [frozen, setFrozen] = useState(false);
  const [ebookReady, setEbookReady] = useState(false);
  const [ebookHref, setEbookHref] = useState(AUTO_TEB_EXAMPLE_HREF);
  const [mounted, setMounted] = useState(false);
  const timers = useRef<number[]>([]);
  const placeTimer = useRef<number | null>(null);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const finishRef = useRef<HTMLDivElement | null>(null);
  const freezeRef = useRef<HTMLDivElement | null>(null);
  const ebookReadyRef = useRef(false);
  const collection = autoTebBuildCollection();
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

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    return () => {
      for (const id of timers.current) window.clearTimeout(id);
      if (placeTimer.current) window.clearInterval(placeTimer.current);
    };
  }, []);

  useEffect(() => {
    const stored = readAutoTebStoredRequest(window.localStorage.getItem(AUTO_TEB_REQUEST_STORAGE_KEY));
    if (!stored) return;
    setPendingRequest(stored);
    setBrokerage(stored.brokerage);
    setMarketCode(stored.marketCode);
    setPhase("done");
    setActiveStep(AUTO_TEB_PROCESS_STEPS.length - 1);
    setFrozen(true);
  }, []);

  useEffect(() => {
    if (!pendingRequest || ebookReady) return;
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
          status?: string;
          ebookHref?: string | null;
        } | null;
        if (cancelled) return;
        if (response.status === 404) {
          window.localStorage.removeItem(AUTO_TEB_REQUEST_STORAGE_KEY);
          setPendingRequest(null);
          setFrozen(false);
          setPhase("idle");
          return;
        }
        if (!response.ok || !payload?.ok) return;
        if (payload.status === "approved") {
          ebookReadyRef.current = true;
          setEbookReady(true);
          setFrozen(false);
          setPhase("done");
          if (payload.ebookHref) setEbookHref(payload.ebookHref);
        }
      } catch {
        // Keep the freeze in place until the status check succeeds.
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
  }, [pendingRequest, ebookReady]);

  useEffect(() => {
    if (!frozen) return;
    const html = document.documentElement;
    const body = document.body;
    const previousHtml = html.style.overflow;
    const previousBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    freezeRef.current?.focus();

    const block = (event: Event) => {
      event.preventDefault();
    };
    const blockKeys = (event: KeyboardEvent) => {
      if (event.key === "Tab" || event.key === "Escape") event.preventDefault();
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", blockKeys);
    return () => {
      html.style.overflow = previousHtml;
      body.style.overflow = previousBody;
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", blockKeys);
    };
  }, [frozen]);

  useEffect(() => {
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
    if (phase === "running" && activeStep >= 0) {
      stepRefs.current[activeStep]?.scrollIntoView({ behavior, block: "start" });
    }
    if (phase === "finishing") {
      finishRef.current?.scrollIntoView({ behavior, block: "center" });
    }
  }, [phase, activeStep, reduceMotion]);

  function clearTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
    if (placeTimer.current) {
      window.clearInterval(placeTimer.current);
      placeTimer.current = null;
    }
  }

  function startSteps() {
    const market = autoTebMarketByCode(marketCode);
    if (!market) return;
    const order = shuffleAutoTebListings(localizeAutoTebListings(collection, market));
    for (const listing of order) {
      const photo = new window.Image();
      photo.src = listing.photo;
    }
    setBuildOrder(order);
    setPlaced(0);
    setPhase("running");
    setActiveStep(0);
    const interval = Math.max(80, Math.floor((AUTO_TEB_STEP_MS * total) / order.length));
    placeTimer.current = window.setInterval(() => {
      setPlaced((count) => {
        if (count >= order.length) {
          if (placeTimer.current) window.clearInterval(placeTimer.current);
          placeTimer.current = null;
          return count;
        }
        return count + 1;
      });
    }, interval);
    AUTO_TEB_PROCESS_STEPS.forEach((_, index) => {
      if (index === 0) return;
      const id = window.setTimeout(() => setActiveStep(index), AUTO_TEB_STEP_MS * index);
      timers.current.push(id);
    });
    const finishId = window.setTimeout(() => {
      setActiveStep(total - 1);
      setPlaced(order.length);
      if (placeTimer.current) {
        window.clearInterval(placeTimer.current);
        placeTimer.current = null;
      }
      setPhase("finishing");
    }, AUTO_TEB_STEP_MS * total);
    timers.current.push(finishId);
    const doneId = window.setTimeout(() => {
      setPhase("done");
      if (!ebookReadyRef.current) setFrozen(true);
    }, AUTO_TEB_STEP_MS * total + AUTO_TEB_FINISH_MS);
    timers.current.push(doneId);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (frozen || (pendingRequest && !ebookReady)) return;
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
    clearTimers();
    setPhase("sending");
    try {
      const response = await fetch(AUTO_TEB_REQUEST_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brokerage: value, marketCode }),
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

  const busy = phase === "sending" || phase === "running" || phase === "finishing" || frozen;
  const showReady = ebookReady && !frozen;

  const freezeOverlay =
    mounted && frozen
      ? createPortal(
          <div
            ref={freezeRef}
            className="auto-teb-freeze"
            data-testid="auto-teb-freeze"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auto-teb-freeze-title"
            tabIndex={-1}
          >
            <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-[0_16px_40px_rgba(0,0,0,0.12)]">
              <p id="auto-teb-freeze-title" className="m-0 text-[22px] font-semibold tracking-tight text-neutral-950">
                {t.resultTitle}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-neutral-700">{t.resultBody}</p>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10" data-testid="auto-teb-process">
      <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {t.eyebrow}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-neutral-950 sm:text-[34px]">
        {t.title}
      </h1>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-neutral-700">{t.intro}</p>

      <section
        className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:p-6"
        data-testid="auto-teb-request"
        aria-labelledby="auto-teb-request-title"
      >
        <h2 id="auto-teb-request-title" className="m-0 text-[22px] font-semibold tracking-tight text-neutral-950">
          {t.promptTitle}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.promptBody}</p>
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
        {phase === "running" || phase === "finishing" ? (
          <p className="mt-3 text-[14px] font-medium text-neutral-700" data-testid="auto-teb-running">
            {t.runningNote}
          </p>
        ) : null}
      </section>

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
                    <LockMark />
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

      <ol className="mt-6 grid list-none gap-4 p-0" data-testid="auto-teb-steps">
        {AUTO_TEB_PROCESS_STEPS.map((step, index) => {
          const copy = t.steps[index]!;
          const done = playing && (index < completedCount || phase === "finishing" || phase === "done");
          const current = phase === "running" && index === activeStep;
          const locked = playing && !done && !current;
          const expanded = !playing || current;
          return (
            <li
              key={step.id}
              ref={(node) => {
                stepRefs.current[index] = node;
              }}
              data-testid={`auto-teb-step-${index + 1}`}
              data-state={current ? "current" : done ? "done" : locked ? "locked" : "waiting"}
              className={`rounded-2xl border bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] ${
                current
                  ? "auto-teb-step-current border-amber-400"
                  : done
                    ? "border-emerald-600"
                    : "border-neutral-200"
              } ${locked ? "opacity-55" : ""} ${expanded ? "p-4 sm:p-5" : "p-3 sm:p-4"}`}
            >
              {expanded ? (
                <div className={playing ? "" : "grid gap-4 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]"}>
                  {playing ? null : (
                    <div className="overflow-hidden rounded-xl bg-neutral-100">
                      <Image
                        src={step.image}
                        alt={t[step.imageAltKey]}
                        width={step.width}
                        height={step.height}
                        className={
                          step.id === "brokerage"
                            ? "mx-auto block h-auto max-h-[420px] w-auto max-w-full"
                            : "block h-auto w-full"
                        }
                        sizes="(min-width: 640px) 520px, 100vw"
                        priority={index === 0}
                      />
                    </div>
                  )}
                  <div className="flex flex-col justify-center">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                      {t.stepLabel.replace("{n}", String(index + 1))}
                    </p>
                    <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-neutral-950">{copy.title}</h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{copy.body}</p>
                    {current && selectedMarket && buildOrder.length > 0 ? (
                      <AutoTebBuildBoard
                        embedded
                        listings={buildOrder}
                        placed={placed}
                        market={selectedMarket}
                        labels={{
                          buildHeading: t.buildHeading,
                          listingsPlaced: t.listingsPlaced,
                          layoutFull: t.layoutFull,
                          layoutQuarter: t.layoutQuarter,
                          layoutClassifieds: t.layoutClassifieds,
                          marketMapCaption: t.marketMapCaption,
                          listingLines: t.listingLines,
                        }}
                      />
                    ) : null}
                    {playing ? (
                      <p
                        className={`mt-3 text-[13px] font-medium ${
                          current ? "text-amber-700" : done ? "text-emerald-700" : "text-neutral-500"
                        }`}
                      >
                        {current ? t.stepRunning : done ? t.stepDone : locked ? t.stepLocked : t.stepWaiting}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {done ? <CheckMark /> : locked ? <LockMark /> : (
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-[12px] font-semibold text-neutral-600">
                      {index + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                      {t.stepLabel.replace("{n}", String(index + 1))}
                    </p>
                    <p className="m-0 truncate text-[15px] font-semibold text-neutral-950">{copy.title}</p>
                  </div>
                  <p
                    className={`ml-auto shrink-0 text-[13px] font-medium ${
                      done ? "text-emerald-700" : "text-neutral-500"
                    }`}
                  >
                    {done ? t.stepDone : locked ? t.stepLocked : t.stepWaiting}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {phase === "finishing" || phase === "done" ? (
        <div
          ref={finishRef}
          className="auto-teb-finish mt-6 rounded-2xl border border-[var(--talis-nav-blue)] bg-[var(--talis-nav-blue)] p-5 text-white sm:p-6"
          data-testid="auto-teb-finish"
        >
          <div className="flex items-start gap-3">
            <CheckMark onBlue />
            <div>
              <p className="m-0 text-[20px] font-semibold tracking-tight">{t.finishTitle}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-white/90">{t.finishBody}</p>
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
          <Link
            href={ebookHref}
            data-testid="auto-teb-open-example"
            className={`${NAV_BLUE_BUTTON} mt-4 h-11 px-5 text-[14px]`}
          >
            {t.openEbook}
          </Link>
        </div>
      ) : null}

      <p className="mt-6">
        <Link href="/mapsites" className="text-[14px] font-medium text-neutral-700 underline-offset-2 hover:underline">
          {t.backToOptions}
        </Link>
      </p>
      {freezeOverlay}
    </div>
  );
}

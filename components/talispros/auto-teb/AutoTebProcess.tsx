"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_FINISH_MS,
  AUTO_TEB_PROCESS_STEPS,
  AUTO_TEB_STEP_MS,
} from "@/lib/talispros/auto-teb-process";
import { AUTO_TEB_REQUEST_PATH } from "@/lib/talispros/auto-teb-request";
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

function CheckMark() {
  return (
    <span
      className="auto-teb-check inline-flex h-7 w-7 items-center justify-center rounded-full bg-neutral-950 text-white"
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
  const timers = useRef<number[]>([]);
  const placeTimer = useRef<number | null>(null);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const buildRef = useRef<HTMLDivElement | null>(null);
  const finishRef = useRef<HTMLDivElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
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
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
    if (phase === "running" && activeStep === 0) {
      buildRef.current?.scrollIntoView({ behavior, block: "start" });
    }
    if (phase === "finishing") {
      finishRef.current?.scrollIntoView({ behavior, block: "center" });
    }
    if (phase === "done") {
      resultRef.current?.scrollIntoView({ behavior: "auto", block: "center" });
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
    }, AUTO_TEB_STEP_MS * total + AUTO_TEB_FINISH_MS);
    timers.current.push(doneId);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      const payload = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      if (!response.ok || !payload?.ok) {
        setPhase("idle");
        setError(t.requestFailed);
        return;
      }
    } catch {
      setPhase("idle");
      setError(t.requestFailed);
      return;
    }
    startSteps();
  }

  const busy = phase === "sending" || phase === "running" || phase === "finishing";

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
            className="h-12 min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-4 text-[15px] text-neutral-950 outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            disabled={busy}
            data-testid="auto-teb-request-button"
            className="inline-flex h-12 items-center justify-center rounded-full bg-neutral-950 px-5 text-[15px] font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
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
                className="flex h-12 w-full items-center justify-between rounded-full border border-neutral-300 bg-white px-4 text-left text-[15px] text-neutral-950"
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
              className="auto-teb-progress-fill h-full rounded-full bg-neutral-950"
              style={{ width: `${(completedCount / total) * 100}%` }}
            />
          </div>
          <ol className="mt-4 flex list-none items-center justify-between gap-2 p-0">
            {AUTO_TEB_PROCESS_STEPS.map((step, index) => {
              const done = index < completedCount || phase === "finishing" || phase === "done";
              const current = phase === "running" && index === activeStep;
              return (
                <li key={step.id} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  {done ? (
                    <CheckMark />
                  ) : (
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold ${
                        current ? "bg-neutral-950 text-white" : "bg-neutral-200 text-neutral-600"
                      }`}
                    >
                      {index + 1}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {playing ? (
        <div ref={buildRef}>
          {selectedMarket ? (
            <AutoTebBuildBoard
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
              }}
            />
          ) : null}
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
                current ? "auto-teb-step-current border-neutral-900" : "border-neutral-200"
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
                    {playing ? (
                      <p className="mt-3 text-[13px] font-medium text-neutral-600">
                        {current ? t.stepRunning : done ? t.stepDone : t.stepWaiting}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  {done ? <CheckMark /> : (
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
                  <p className="ml-auto shrink-0 text-[13px] font-medium text-neutral-600">
                    {done ? t.stepDone : t.stepWaiting}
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
          className="auto-teb-finish mt-6 rounded-2xl border border-neutral-900 bg-neutral-950 p-5 text-white sm:p-6"
          data-testid="auto-teb-finish"
        >
          <div className="flex items-start gap-3">
            <CheckMark />
            <div>
              <p className="m-0 text-[20px] font-semibold tracking-tight">{t.finishTitle}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-white/80">{t.finishBody}</p>
            </div>
          </div>
        </div>
      ) : null}

      {phase === "done" ? (
        <div
          ref={resultRef}
          className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
          data-testid="auto-teb-result"
        >
          <p className="m-0 text-[16px] font-semibold text-neutral-950">{t.resultTitle}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{t.resultBody}</p>
          <Link
            href={AUTO_TEB_EXAMPLE_HREF}
            data-testid="auto-teb-open-example"
            className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-neutral-950 px-5 text-[14px] font-semibold text-white transition hover:bg-neutral-800"
          >
            {t.openExample}
          </Link>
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

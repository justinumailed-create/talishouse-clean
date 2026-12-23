"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import {
  AUTO_TEB_EXAMPLE_HREF,
  AUTO_TEB_PROCESS_STEPS,
  AUTO_TEB_STEP_MS,
} from "@/lib/talispros/auto-teb-process";

type Phase = "idle" | "running" | "done";

export default function AutoTebProcess() {
  const t = useT().autoTebProcess;
  const [brokerage, setBrokerage] = useState("");
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [activeStep, setActiveStep] = useState(-1);
  const timers = useRef<number[]>([]);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      for (const id of timers.current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (phase === "running" && activeStep >= 0) {
      stepRefs.current[activeStep]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (phase === "done") {
      resultRef.current?.scrollIntoView({ behavior: "auto", block: "center" });
    }
  }, [phase, activeStep]);

  function clearTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = brokerage.trim();
    if (!value) {
      setError(t.needBrokerage);
      return;
    }
    setError("");
    clearTimers();
    setPhase("running");
    setActiveStep(0);
    AUTO_TEB_PROCESS_STEPS.forEach((_, index) => {
      if (index === 0) return;
      const id = window.setTimeout(() => setActiveStep(index), AUTO_TEB_STEP_MS * index);
      timers.current.push(id);
    });
    const doneId = window.setTimeout(() => {
      setActiveStep(AUTO_TEB_PROCESS_STEPS.length - 1);
      setPhase("done");
    }, AUTO_TEB_STEP_MS * AUTO_TEB_PROCESS_STEPS.length);
    timers.current.push(doneId);
  }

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
        <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="auto-teb-brokerage">
            {t.fieldLabel}
          </label>
          <input
            id="auto-teb-brokerage"
            name="brokerage"
            value={brokerage}
            onChange={(event) => setBrokerage(event.target.value)}
            placeholder={t.fieldPlaceholder}
            autoComplete="organization"
            disabled={phase === "running"}
            data-testid="auto-teb-brokerage"
            className="h-12 min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-4 text-[15px] text-neutral-950 outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            disabled={phase === "running"}
            data-testid="auto-teb-request-button"
            className="inline-flex h-12 items-center justify-center rounded-full bg-neutral-950 px-5 text-[15px] font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
          >
            {phase === "running" ? t.requesting : t.requestButton}
          </button>
        </form>
        {error ? (
          <p className="mt-3 text-[14px] text-neutral-800" data-testid="auto-teb-error" role="alert">
            {error}
          </p>
        ) : null}
        {phase === "running" ? (
          <p className="mt-3 text-[14px] font-medium text-neutral-700" data-testid="auto-teb-running">
            {t.runningNote}
          </p>
        ) : null}
        {phase === "done" ? (
          <div ref={resultRef} className="mt-4 rounded-xl bg-neutral-50 p-4" data-testid="auto-teb-result">
            <p className="m-0 text-[16px] font-semibold text-neutral-950">{t.resultTitle}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">
              {t.resultBody.replace("{brokerage}", brokerage.trim())}
            </p>
            <Link
              href={AUTO_TEB_EXAMPLE_HREF}
              data-testid="auto-teb-open-example"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-neutral-950 px-5 text-[14px] font-semibold text-white transition hover:bg-neutral-800"
            >
              {t.openExample}
            </Link>
          </div>
        ) : null}
      </section>

      <ol className="mt-8 grid list-none gap-5 p-0" data-testid="auto-teb-steps">
        {AUTO_TEB_PROCESS_STEPS.map((step, index) => {
          const copy = t.steps[index]!;
          const reached = phase !== "idle" && index <= activeStep;
          const current = phase === "running" && index === activeStep;
          return (
            <li
              key={step.id}
              ref={(node) => {
                stepRefs.current[index] = node;
              }}
              data-testid={`auto-teb-step-${index + 1}`}
              data-state={current ? "current" : reached ? "done" : "waiting"}
              className={`grid gap-4 rounded-2xl border bg-white p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] sm:p-5 ${
                current ? "border-neutral-900" : "border-neutral-200"
              }`}
            >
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
              <div className="flex flex-col justify-center">
                <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                  {t.stepLabel.replace("{n}", String(index + 1))}
                </p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-neutral-950">{copy.title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">{copy.body}</p>
                {phase !== "idle" ? (
                  <p className="mt-3 text-[13px] font-medium text-neutral-600">
                    {current ? t.stepRunning : reached ? t.stepDone : t.stepWaiting}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-6">
        <Link href="/mapsites" className="text-[14px] font-medium text-neutral-700 underline-offset-2 hover:underline">
          {t.backToOptions}
        </Link>
      </p>
    </div>
  );
}

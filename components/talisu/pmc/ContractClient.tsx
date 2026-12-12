"use client";

import Link from "next/link";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import {
  clearPmcContractAgentAction,
  signPmcContractAction,
  unlockPmcContractAction,
} from "@/app/talisu/contract/actions";
import { validateContractSignature } from "@/lib/talispros/mapsite-contract";

const field =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20";

/** Step A: agent code → unlock. */
export function ContractUnlockForm({
  fastCode,
  initialCode,
}: {
  fastCode: string | null;
  initialCode: string;
}) {
  const t = useT().pmc.contract;
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      data-testid="pmc-contract-unlock"
      className="mx-auto max-w-md rounded-3xl border border-black/10 bg-white p-7 shadow-xl"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await unlockPmcContractAction({ code, fastCode });
          if (res.ok) router.refresh();
          else setError(res.error === "tooMany" ? t.tooMany : t.badCode);
        });
      }}
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#0069CF]/10 text-2xl">🔒</div>
      <h2 className="mt-4 text-center text-2xl font-black text-[#06182f]">{t.lockedTitle}</h2>
      <p className="mt-2 text-center text-[15px] text-neutral-600">{t.lockedBody}</p>
      <label className="mt-6 block text-[13px] font-semibold text-neutral-700">
        {t.codeLabel}
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder=""
          autoComplete="off"
          spellCheck={false}
          className={`${field} mt-1.5 text-center font-mono text-xl tracking-[0.25em]`}
        />
      </label>
      {error ? <p className="mt-3 text-center text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || code.trim().length < 6}
        className="mt-5 w-full rounded-full bg-[#0069CF] py-3 text-sm font-bold text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:opacity-50"
      >
        {pending ? t.unlocking : t.unlock}
      </button>
    </form>
  );
}

const railField =
  "mt-1 w-full min-w-0 rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-[13px] outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20";

type ContractSignApi = {
  agentName: string;
  fastCode: string | null;
  claimHref?: string;
  business: string;
  setBusiness: (value: string) => void;
  name: string;
  setName: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  fc: string;
  setFc: (value: string) => void;
  mode: "typed" | "drawn";
  setMode: (value: "typed" | "drawn") => void;
  typed: string;
  setTyped: (value: string) => void;
  setImage: (value: string | null) => void;
  notABrokerage: boolean;
  setNotABrokerage: (value: boolean) => void;
  consent: boolean;
  setConsent: (value: boolean) => void;
  error: string | null;
  pending: boolean;
  done: boolean;
  submit: () => void;
  clearAgent: () => void;
};

const ContractSignContext = createContext<ContractSignApi | null>(null);

function useContractSign() {
  const api = useContext(ContractSignContext);
  if (!api) throw new Error("Contract sign controls must render inside ContractSignForm");
  return api;
}

/** Step B: e-signature (typed or drawn) → record → Register (Aisha). */
export function ContractSignForm({
  agentName,
  fastCode,
  claimHref,
  children,
}: {
  agentName: string;
  fastCode: string | null;
  /** Where a visitor without a claimed Mapsite gets their FAST Code. */
  claimHref?: string;
  children: ReactNode;
}) {
  const t = useT().pmc.contract;
  const router = useRouter();
  const [business, setBusiness] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Prefilled from the visitor's own Mapsite when known, otherwise typed in;
  // the server checks it is a claimed Mapsite before recording anything.
  const [fc, setFc] = useState(fastCode?.toUpperCase() ?? "");
  const [mode, setMode] = useState<"typed" | "drawn">("typed");
  const [typed, setTyped] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [notABrokerage, setNotABrokerage] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function submit() {
    setError(null);
    const input = {
      signerName: name,
      signerBusiness: business,
      signerEmail: email,
      fastCode: fc,
      signatureType: mode,
      signatureText: mode === "typed" ? typed : null,
      signatureImage: mode === "drawn" ? image : null,
      notABrokerage,
      consent,
    };
    const invalid = validateContractSignature(input);
    if (invalid) {
      setError(t[invalid]);
      return;
    }
    start(async () => {
      const res = await signPmcContractAction(input);
      if (!res.ok) {
        if (res.error === "locked") router.refresh();
        setError(
          res.error in t ? (t as Record<string, string>)[res.error] ?? res.error : res.error,
        );
        return;
      }
      setDone(true);
      router.push(res.href);
    });
  }

  function clearAgent() {
    start(async () => {
      await clearPmcContractAgentAction();
      router.refresh();
    });
  }

  return (
    <ContractSignContext.Provider
      value={{
        agentName,
        fastCode,
        claimHref,
        business,
        setBusiness,
        name,
        setName,
        email,
        setEmail,
        fc,
        setFc,
        mode,
        setMode,
        typed,
        setTyped,
        setImage,
        notABrokerage,
        setNotABrokerage,
        consent,
        setConsent,
        error,
        pending,
        done,
        submit,
        clearAgent,
      }}
    >
      {children}
    </ContractSignContext.Provider>
  );
}

/** Narrow fill-in rail: names, FAST Code, and signature. */
export function ContractSignFields() {
  const t = useT().pmc.contract;
  const {
    agentName,
    fastCode,
    claimHref,
    business,
    setBusiness,
    name,
    setName,
    email,
    setEmail,
    fc,
    setFc,
    mode,
    setMode,
    typed,
    setTyped,
    setImage,
    clearAgent,
  } = useContractSign();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || mode !== "drawn") return;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#06182f";
  }, [mode]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  return (
    <div data-testid="pmc-contract-sign" className="min-w-0 rounded-2xl border border-black/10 bg-white p-3 shadow-sm">
      <div className="flex flex-col items-start gap-2">
        <span className="inline-flex max-w-full rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold leading-snug text-emerald-700">
          ✓ {t.authorisedBy.replace("{name}", agentName)}
        </span>
        <button
          type="button"
          className="text-left text-[11px] font-medium leading-snug text-neutral-500 underline hover:text-neutral-800"
          onClick={clearAgent}
        >
          {t.changeAgent}
        </button>
      </div>
      <h2 className="mt-3 text-sm font-black text-[#06182f]">{t.customer}</h2>
      <div className="mt-3 flex flex-col gap-3">
        <label className="block text-[11px] font-semibold leading-snug text-neutral-700">
          {t.business}
          <input className={railField} value={business} onChange={(e) => setBusiness(e.target.value)} maxLength={200} />
        </label>
        <label className="block text-[11px] font-semibold leading-snug text-neutral-700">
          {t.representative}
          <input className={railField} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
        </label>
        <label className="block text-[11px] font-semibold leading-snug text-neutral-700">
          {t.email}
          <input className={railField} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="block text-[11px] font-semibold leading-snug text-neutral-700">
          {t.fastCode}
          <input
            data-testid="pmc-contract-fastcode"
            className={`${railField} font-mono uppercase`}
            value={fc}
            onChange={(e) => setFc(e.target.value.toUpperCase().slice(0, 40))}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
      </div>
      {claimHref && !fastCode ? (
        <p className="mt-2 text-[11px] leading-snug text-neutral-500" data-testid="pmc-contract-claim-hint">
          {t.fastCodeHint}{" "}
          <Link href={claimHref} className="font-semibold text-[#0069CF] underline-offset-2 hover:underline">
            {t.fastCodeClaim}
          </Link>
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 text-[11px] font-semibold">
        {(["typed", "drawn"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg px-1 py-1.5 text-center leading-tight ${mode === m ? "bg-white text-[#0069CF] shadow" : "text-neutral-600"}`}
          >
            {m === "typed" ? t.typed : t.drawn}
          </button>
        ))}
      </div>
      {mode === "typed" ? (
        <div className="mt-2">
          <input
            className={`${railField} font-[cursive] text-xl italic`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={name || "Your name"}
            maxLength={120}
          />
          <p className="mt-1 text-[11px] leading-snug text-neutral-500">{t.typedHint}</p>
        </div>
      ) : (
        <div className="mt-2">
          <canvas
            ref={canvasRef}
            className="h-24 w-full touch-none rounded-lg border-2 border-dashed border-black/20 bg-[#fbfdff]"
            onPointerDown={(e) => {
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              const ctx = e.currentTarget.getContext("2d");
              const [x, y] = point(e);
              ctx?.beginPath();
              ctx?.moveTo(x, y);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const ctx = e.currentTarget.getContext("2d");
              const [x, y] = point(e);
              ctx?.lineTo(x, y);
              ctx?.stroke();
            }}
            onPointerUp={(e) => {
              drawing.current = false;
              setImage(e.currentTarget.toDataURL("image/png"));
            }}
          />
          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] leading-snug text-neutral-500">
            <span>{t.drawHint}</span>
            <button
              type="button"
              className="shrink-0 font-semibold text-[#0069CF]"
              onClick={() => {
                const c = canvasRef.current;
                c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
                setImage(null);
              }}
            >
              {t.clear}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Acknowledgements and the sign button, rendered under the agreement. */
export function ContractSignActions() {
  const t = useT().pmc.contract;
  const { notABrokerage, setNotABrokerage, consent, setConsent, error, pending, done, submit } = useContractSign();

  return (
    <div data-testid="pmc-contract-sign-actions">
      <label className="flex items-start gap-3 text-[14px] leading-snug text-neutral-700">
        <input
          type="checkbox"
          checked={notABrokerage}
          onChange={(e) => setNotABrokerage(e.target.checked)}
          data-testid="pmc-contract-brokerage-ack"
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0069CF]"
        />
        <span>{t.notABrokerage}</span>
      </label>
      <label className="mt-3 flex items-start gap-3 text-[14px] leading-snug text-neutral-700">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0069CF]"
        />
        <span>{t.consent}</span>
      </label>
      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="button"
        onClick={submit}
        disabled={pending || done}
        data-testid="pmc-contract-submit"
        className="mt-4 w-full rounded-full bg-[#0069CF] py-3.5 text-base font-bold text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:opacity-60"
      >
        {done ? t.signed : pending ? t.signing : `${t.submit} →`}
      </button>
      <p className="mt-2 text-[12px] leading-snug text-neutral-500">{t.recordNote}</p>
    </div>
  );
}

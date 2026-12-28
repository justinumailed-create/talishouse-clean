"use client";

import { useRef, useState, useTransition, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { TEB_NDA_TEXT } from "@/lib/talisbooks/teb-nda";
import { signTebNdaAction } from "@/app/talisbooks/teb-nda/actions";

const SCRIPT_FONT =
  "'Snell Roundhand','Apple Chancery','Segoe Script','Brush Script MT','Lucida Handwriting',cursive";

export default function TebNdaSigner({
  bookSlug,
  bookTitle,
  returnPath,
}: {
  bookSlug: string;
  bookTitle: string;
  returnPath: string;
}) {
  const t = useT().tebNda;
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"typed" | "drawn">("typed");
  const [typed, setTyped] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  }

  function startDraw(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    drawing.current = true;
    canvas.setPointerCapture(event.pointerId);
    const point = canvasPoint(event);
    ctx.strokeStyle = "#06182f";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
  }

  function moveDraw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const point = canvasPoint(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  function endDraw() {
    drawing.current = false;
  }

  function clearDraw() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const drawn =
        mode === "drawn" ? canvasRef.current?.toDataURL("image/png") ?? null : null;
      const result = await signTebNdaAction({
        bookSlug,
        returnPath,
        signerName: name,
        signerEmail: email,
        signatureType: mode,
        signatureText: mode === "typed" ? typed || name : null,
        signatureImage: drawn,
        consent,
      });
      if (!result.ok) {
        setError(t[result.error as keyof typeof t] || t.saveFailed);
        return;
      }
      router.replace(result.href);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8" data-testid="teb-nda-gate">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
        {t.kicker}
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-neutral-900">{bookTitle}</h1>
      <p className="mt-2 text-sm text-neutral-600">{t.intro}</p>

      <article className="mt-6 rounded-md border border-neutral-200 bg-white p-5">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-neutral-800">
          {TEB_NDA_TEXT}
        </pre>
      </article>

      <form
        className="mt-6 space-y-4 rounded-md border border-neutral-200 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="block text-sm font-medium text-neutral-700">
          {t.name}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            autoComplete="name"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          {t.email}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            autoComplete="email"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "typed"
                ? "bg-[#046BD9] text-white"
                : "border border-neutral-300 text-neutral-800"
            }`}
            onClick={() => setMode("typed")}
          >
            {t.typed}
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "drawn"
                ? "bg-[#046BD9] text-white"
                : "border border-neutral-300 text-neutral-800"
            }`}
            onClick={() => setMode("drawn")}
          >
            {t.drawn}
          </button>
        </div>

        {mode === "typed" ? (
          <label className="block text-sm font-medium text-neutral-700">
            {t.typedHint}
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-2xl"
              style={{ fontFamily: SCRIPT_FONT }}
            />
          </label>
        ) : (
          <div>
            <p className="text-sm font-medium text-neutral-700">{t.drawHint}</p>
            <canvas
              ref={canvasRef}
              width={640}
              height={180}
              className="mt-1 w-full rounded-md border border-neutral-300 bg-white touch-none"
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
            />
            <button
              type="button"
              className="mt-2 rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-semibold"
              onClick={clearDraw}
            >
              {t.clear}
            </button>
          </div>
        )}

        <label className="flex items-start gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1"
          />
          <span>{t.consent}</span>
        </label>

        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-[#046BD9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#035bb8] disabled:opacity-50"
        >
          {pending ? t.signing : t.submit}
        </button>
      </form>
    </div>
  );
}

"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type PointerEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { TEB_NDA_TEXT } from "@/lib/talisbooks/teb-nda";
import { signTebNdaAction } from "@/app/talisbooks/teb-nda/actions";

const SCRIPT_FONT =
  "'Snell Roundhand','Apple Chancery','Segoe Script','Brush Script MT','Lucida Handwriting',cursive";

function canvasHasInk(canvas: HTMLCanvasElement | null): boolean {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return false;
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] !== 0) return true;
  }
  return false;
}

function scrollFieldIntoOverlay(
  scroller: HTMLElement | null,
  field: HTMLElement | null,
) {
  if (!scroller || !field) return;
  const scrollerBox = scroller.getBoundingClientRect();
  const fieldBox = field.getBoundingClientRect();
  const nextTop =
    fieldBox.top - scrollerBox.top + scroller.scrollTop - 16;
  scroller.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
  field.focus({ preventScroll: true });
}

export default function TebNdaSigner({
  bookSlug,
  bookTitle,
  returnPath,
  coverImageUrl,
}: {
  bookSlug: string;
  bookTitle: string;
  returnPath: string;
  coverImageUrl?: string | null;
}) {
  const t = useT().tebNda;
  const router = useRouter();
  const titleId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const typedRef = useRef<HTMLInputElement | null>(null);
  const consentRef = useRef<HTMLInputElement | null>(null);
  const drawing = useRef(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"typed" | "drawn">("typed");
  const [typed, setTyped] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true));
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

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

  function revealMissingField(errorKey: string) {
    setError(t[errorKey as keyof typeof t] || t.saveFailed);
    const field =
      errorKey === "needName"
        ? nameRef.current
        : errorKey === "needEmail"
          ? emailRef.current
          : errorKey === "needSignature"
            ? mode === "drawn"
              ? canvasRef.current
              : typedRef.current
            : errorKey === "needConsent"
              ? consentRef.current
              : formRef.current;
    scrollFieldIntoOverlay(scrollRef.current, field);
  }

  function firstMissingField(): string | null {
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) return "needName";
    const trimmedEmail = email.trim();
    if (
      !trimmedEmail ||
      trimmedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      return "needEmail";
    }
    if (mode === "typed") {
      if ((typed.trim() || trimmedName).length < 2) return "needSignature";
    } else if (!canvasHasInk(canvasRef.current)) {
      return "needSignature";
    }
    if (!consent) return "needConsent";
    return null;
  }

  function submit() {
    const missing = firstMissingField();
    if (missing) {
      revealMissingField(missing);
      return;
    }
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
        if (
          result.error === "needName" ||
          result.error === "needEmail" ||
          result.error === "needSignature" ||
          result.error === "needConsent"
        ) {
          revealMissingField(result.error);
          return;
        }
        setError(t[result.error as keyof typeof t] || t.saveFailed);
        scrollFieldIntoOverlay(scrollRef.current, formRef.current);
        return;
      }
      router.replace(result.href);
      router.refresh();
    });
  }

  return (
    <div className="relative min-h-dvh bg-neutral-900" data-testid="teb-nda-gate">
      <div className="fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
        {coverImageUrl ? (
          // Public front cover only. Interior pages are never passed here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImageUrl}
            alt=""
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-neutral-900" />
        )}
      </div>

      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 md:items-center md:p-6"
        data-testid="teb-nda-overlay"
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-testid="teb-nda-dialog"
          className={`flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-md bg-white shadow-2xl outline-none transition-transform duration-300 ease-out md:max-h-[min(90dvh,52rem)] md:rounded-md md:translate-y-0 ${
            entered ? "translate-y-0" : "translate-y-full"
          }`}
          // Inline max-width: globals.css sets `* { max-width: 100% }`, which beats Tailwind.
          style={{ maxWidth: "48rem" }}
        >
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-md bg-neutral-300 md:hidden" />
          <header className="shrink-0 border-b border-neutral-200 px-4 py-3 md:px-6 md:py-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              {t.kicker}
            </p>
            <h1
              id={titleId}
              className="mt-1 text-xl font-semibold text-neutral-900 md:text-2xl"
            >
              {bookTitle}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{t.intro}</p>
          </header>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 md:px-6"
            data-testid="teb-nda-scroll"
          >
            <article className="rounded-md border border-neutral-200 bg-white p-4 md:p-5">
              <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-neutral-800">
                {TEB_NDA_TEXT}
              </pre>
            </article>

            <form
              ref={formRef}
              id="teb-nda-sign-form"
              className="mt-4 space-y-4 rounded-md border border-neutral-200 bg-white p-4 md:p-5"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <label className="block text-sm font-medium text-neutral-700">
                {t.name}
                <input
                  ref={nameRef}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1 block w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm font-medium text-neutral-700">
                {t.email}
                <input
                  ref={emailRef}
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
                      ? "bg-[#046bd9] text-white"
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
                      ? "bg-[#046bd9] text-white"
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
                    ref={typedRef}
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
                    tabIndex={0}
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
                  ref={consentRef}
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  className="mt-1"
                />
                <span>{t.consent}</span>
              </label>
            </form>
          </div>

          <footer className="shrink-0 border-t border-neutral-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
            {error ? (
              <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              form="teb-nda-sign-form"
              disabled={pending}
              className="w-full rounded-md bg-[#046bd9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#035bb8] disabled:opacity-50 md:w-auto"
            >
              {pending ? t.signing : t.submit}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}

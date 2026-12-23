"use client";

import type React from "react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { importLibrary, setOptions } from "@googlemaps/js-api-loader";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { signPmcContractAction } from "@/app/talisu/contract/actions";
import {
  normalizeEffectiveDate,
  normalizeSignatureDate,
  validateContractSignature,
} from "@/lib/talispros/mapsite-contract";
import LegalDocument, {
  type LegalTextRenderer,
} from "@/components/talisu/pmc/LegalDocument";
import type { LegalSection } from "@/lib/talisu/pmc-legal";

/**
 * DocuSign-style signing view for the Service Agreement.
 *
 * The agreement is the page. The blanks the client fills (date, name, address,
 * property, initials, signature) are yellow tags placed in the text. Clicking
 * the first signature or initials tag opens "Adopt your signature"; after that
 * every later signature or initials tag applies with one click. A top bar walks
 * the signer through the required tags and unlocks Finish. Finish submits with
 * the existing signPmcContractAction.
 */

const SCRIPT_FONT =
  "'Snell Roundhand','Apple Chancery','Segoe Script','Brush Script MT','Lucida Handwriting',cursive";

type Adopted = {
  name: string;
  initials: string;
  mode: "typed" | "drawn";
  sigImg: string | null;
  iniImg: string | null;
};

type TagId =
  | "clientName"
  | "clientAddress"
  | "property"
  | "printedName"
  | "signature"
  | "init3"
  | "init10"
  | "init11"
  | "fee"
  | "optionalServices"
  | "legalRep"
  | "province"
  | "country";

// Every blank the Client fills is required (Arun, Dec 13): no empty blanks
// may be left before Finish is enabled.
const REQUIRED: TagId[] = [
  "clientName",
  "clientAddress",
  "property",
  "fee",
  "optionalServices",
  "init3",
  "legalRep",
  "init10",
  "province",
  "country",
  "init11",
  "printedName",
  "signature",
];
const TEXT_TAGS: TagId[] = [
  "clientName",
  "clientAddress",
  "property",
  "fee",
  "optionalServices",
  "legalRep",
  "province",
  "country",
  "printedName",
];

const TSPLITS_SIGNATORY = "Ralf P. Meyer";
const TSPLITS_INITIALS = "RPM";

/** Read-only value placed by Tsplits (Ralf P. Meyer's signature, initials or date). */
function FixedValue({
  id,
  kind,
  children,
}: {
  id: string;
  kind: "signature" | "initials" | "date" | "name";
  children: ReactNode;
}) {
  return (
    <span
      data-testid={"pmc-fixed-" + id}
      data-fixed="true"
      className={
        "inline-flex items-center border-b border-neutral-500 px-2 align-middle text-[#06182f] " +
        (kind === "signature" ? "min-h-[3.25rem]" : "min-h-[2.25rem]")
      }
    >
      {kind === "signature" || kind === "initials" ? (
        <span
          style={{ fontFamily: SCRIPT_FONT }}
          className={"italic leading-none " + (kind === "signature" ? "text-[2rem]" : "text-[1.5rem]")}
        >
          {children}
        </span>
      ) : (
        <span className="text-[14px]">{children}</span>
      )}
    </span>
  );
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3);
}

const tagFocus = "focus:ring-2 focus:ring-[#0069CF] focus:ring-offset-1";
const tagActive =
  "ring-2 ring-[#0069CF] ring-offset-2 shadow-[0_0_0_6px_rgba(0,105,207,0.15)]";
const tagEmpty = "bg-[#fff2a8] border-b-2 border-[#f2b705]";
const tagFilled = "bg-[#eaf2ff] border-b border-neutral-400";

function TextTag({
  id,
  placeholder,
  value,
  onChange,
  active,
  multiline,
  maxLength,
  autoComplete,
  className = "",
  inputRef,
}: {
  id: TagId;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  active: boolean;
  multiline?: boolean;
  maxLength: number;
  autoComplete?: string;
  className?: string;
  /** Lets the Address field attach Google Places suggestions. */
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const done = value.trim().length >= 2;
  const cls =
    "block w-full max-w-full rounded-sm px-2.5 py-1.5 text-[14px] text-[#06182f] outline-none transition placeholder:font-semibold placeholder:text-amber-900/70 sm:w-[26rem] " +
    (done ? tagFilled : tagEmpty) +
    " " +
    tagFocus +
    " " +
    (active ? tagActive : "") +
    " " +
    className;
  const common = {
    "data-sign-tag": id,
    "data-required": "true",
    "data-done": done ? "true" : "false",
    "data-testid": "pmc-tag-" + id,
    "aria-label": placeholder,
    placeholder,
    value,
    maxLength,
    autoComplete,
    className: cls,
  };
  return multiline ? (
    <textarea
      {...common}
      rows={3}
      onChange={(e) => onChange(e.target.value)}
      className={cls + " resize-y sm:w-full"}
    />
  ) : (
    <input
      {...common}
      ref={inputRef}
      type="text"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/**
 * Initials lines as in the source PDF: set at the right margin, with
 * "Client Initials:" and "Tsplits Inc. Initials:" right-aligned against each
 * other and both initials lines the same length.
 */
function InitialsRow({
  who,
  section,
  children,
}: {
  who: "client" | "tsplits";
  section: number | null;
  children: ReactNode;
}) {
  return (
    <span
      data-testid={`pmc-initials-row-${who}-${section}`}
      className="flex justify-end"
    >
      <span className="grid w-full max-w-[26rem] grid-cols-[1fr_7.5rem] items-center gap-x-2">
        {children}
      </span>
    </span>
  );
}

function StampTag({
  id,
  kind,
  label,
  placed,
  adopted,
  required,
  active,
  onClick,
}: {
  id: TagId;
  kind: "signature" | "initials";
  label: string;
  placed: boolean;
  adopted: Adopted | null;
  required: boolean;
  active: boolean;
  onClick: () => void;
}) {
  const big = kind === "signature";
  const img = big ? adopted?.sigImg : adopted?.iniImg;
  const text = big ? adopted?.name : adopted?.initials;
  return (
    <button
      type="button"
      data-sign-tag={id}
      data-required={required ? "true" : "false"}
      data-done={placed ? "true" : "false"}
      data-testid={"pmc-tag-" + id}
      aria-label={label}
      onClick={onClick}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-sm text-left align-middle outline-none transition " +
        (big
          ? "min-h-[3.25rem] min-w-[11rem] px-3 "
          : "min-h-[2.5rem] min-w-[4.5rem] px-2.5 ") +
        (placed
          ? "bg-transparent border-b border-neutral-500 "
          : tagEmpty + " px-3 text-sm font-bold text-amber-900 ") +
        tagFocus +
        " " +
        (active ? tagActive : "")
      }
    >
      {placed ? (
        img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={label}
            className={big ? "max-h-12 w-auto" : "max-h-9 w-auto"}
          />
        ) : (
          <span
            style={{ fontFamily: SCRIPT_FONT }}
            className={
              "italic leading-none text-[#06182f] " +
              (big ? "text-[2rem]" : "text-[1.5rem]")
            }
          >
            {text}
          </span>
        )
      ) : (
        <>
          <span aria-hidden="true">✎</span>
          {label}
          {required ? (
            <span aria-hidden="true" className="text-red-600">
              *
            </span>
          ) : null}
        </>
      )}
    </button>
  );
}

/** Editable date part, prefilled with today. Yellow while empty, blue when filled, red when not a real date. */
function DateField({
  part,
  label,
  value,
  onChange,
  valid,
  widthClass,
  maxLength,
}: {
  part: "day" | "month" | "year" | "signature";
  label: string;
  value: string;
  onChange: (v: string) => void;
  valid: boolean;
  widthClass: string;
  maxLength: number;
}) {
  const empty = !value.trim();
  return (
    <input
      type="text"
      data-testid={"pmc-date-" + part}
      data-sign-tag={"date-" + part}
      data-required="true"
      data-done={valid && !empty ? "true" : "false"}
      aria-label={label}
      aria-invalid={!empty && !valid}
      placeholder={label}
      value={value}
      maxLength={maxLength}
      autoComplete="off"
      inputMode={part === "month" || part === "signature" ? "text" : "numeric"}
      onChange={(e) => onChange(e.target.value)}
      className={
        "inline-block max-w-full rounded-sm px-2 py-0.5 text-center text-[#06182f] outline-none transition placeholder:font-semibold placeholder:text-amber-900/70 " +
        widthClass +
        " " +
        (empty
          ? tagEmpty
          : valid
            ? tagFilled
            : "border-b-2 border-red-500 bg-red-50") +
        " " +
        tagFocus
      }
    />
  );
}

function DrawPad({
  label,
  heightClass,
  clearLabel,
  onChange,
}: {
  label: string;
  heightClass: string;
  clearLabel: string;
  onChange: (dataUrl: string | null) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [inked, setInked] = useState(false);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ratio = window.devicePixelRatio || 1;
    c.width = Math.max(1, Math.round(c.offsetWidth * ratio));
    c.height = Math.max(1, Math.round(c.offsetHeight * ratio));
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#06182f";
  }, []);

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  return (
    <div>
      <p className="text-[12px] font-semibold text-neutral-700">{label}</p>
      <canvas
        ref={ref}
        data-testid="pmc-draw-pad"
        aria-label={label}
        className={
          "mt-1 w-full touch-none rounded-lg border-2 border-dashed border-black/20 bg-[#fbfdff] " +
          heightClass
        }
        onPointerDown={(e) => {
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const ctx = e.currentTarget.getContext("2d");
          const [x, y] = at(e);
          ctx?.beginPath();
          ctx?.moveTo(x, y);
          ctx?.lineTo(x + 0.01, y + 0.01);
          ctx?.stroke();
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext("2d");
          const [x, y] = at(e);
          ctx?.lineTo(x, y);
          ctx?.stroke();
        }}
        onPointerUp={(e) => {
          if (!drawing.current) return;
          drawing.current = false;
          setInked(true);
          onChange(e.currentTarget.toDataURL("image/png"));
        }}
        onPointerCancel={() => {
          drawing.current = false;
        }}
      />
      <div className="mt-1 text-right">
        <button
          type="button"
          disabled={!inked}
          className="text-[12px] font-semibold text-[#0069CF] disabled:text-neutral-300"
          onClick={() => {
            const c = ref.current;
            const ctx = c?.getContext("2d");
            if (c && ctx) {
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.clearRect(0, 0, c.width, c.height);
              ctx.restore();
            }
            setInked(false);
            onChange(null);
          }}
        >
          {clearLabel}
        </button>
      </div>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
  testId,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  testId: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <h2 className="text-xl font-black text-[#06182f]">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const modalField =
  "mt-1 w-full min-w-0 rounded-lg border border-black/15 bg-white px-3 py-2 text-[15px] outline-none focus:border-[#0069CF] focus:ring-2 focus:ring-[#0069CF]/20";

function AdoptModal({
  initialName,
  onAdopt,
  onClose,
}: {
  initialName: string;
  onAdopt: (a: Adopted) => void;
  onClose: () => void;
}) {
  const t = useT().pmc.contract;
  const s = t.sign;
  const [name, setName] = useState(initialName);
  const [initials, setInitials] = useState(initialsOf(initialName));
  const [iniTouched, setIniTouched] = useState(false);
  const [mode, setMode] = useState<"typed" | "drawn">("typed");
  const [sigImg, setSigImg] = useState<string | null>(null);
  const [iniImg, setIniImg] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => nameRef.current?.focus(), []);

  const can =
    name.trim().length >= 2 &&
    initials.trim().length >= 1 &&
    (mode === "typed" || (!!sigImg && !!iniImg));

  return (
    <Modal title={s.adoptTitle} onClose={onClose} testId="pmc-adopt-modal">
      <p className="mt-1 text-[14px] text-neutral-600">{s.adoptBody}</p>
      <div className="mt-4 grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
        <label className="block text-[12px] font-semibold text-neutral-700">
          {s.fullName}
          <input
            ref={nameRef}
            data-testid="pmc-adopt-name"
            className={modalField}
            value={name}
            maxLength={120}
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value);
              if (!iniTouched) setInitials(initialsOf(e.target.value));
            }}
          />
        </label>
        <label className="block text-[12px] font-semibold text-neutral-700">
          {s.initials}
          <input
            data-testid="pmc-adopt-initials"
            className={modalField + " uppercase"}
            value={initials}
            maxLength={4}
            onChange={(e) => {
              setIniTouched(true);
              setInitials(e.target.value);
            }}
          />
        </label>
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 text-[13px] font-semibold"
        role="tablist"
      >
        {(["typed", "drawn"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            data-testid={"pmc-adopt-tab-" + m}
            onClick={() => {
              if (m !== mode) {
                setSigImg(null);
                setIniImg(null);
              }
              setMode(m);
            }}
            className={
              "rounded-lg px-2 py-2 " +
              (mode === m
                ? "bg-white text-[#0069CF] shadow"
                : "text-neutral-600")
            }
          >
            {m === "typed" ? s.typeTab : s.drawTab}
          </button>
        ))}
      </div>

      {mode === "typed" ? (
        <div
          className="mt-3 rounded-xl border border-black/10 bg-[#fbfdff] p-4"
          data-testid="pmc-adopt-preview"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            {s.preview}
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <span
              style={{ fontFamily: SCRIPT_FONT }}
              className="min-h-[2.75rem] break-words text-[2.25rem] italic leading-tight text-[#06182f]"
            >
              {name.trim() || "\u00a0"}
            </span>
            <span
              style={{ fontFamily: SCRIPT_FONT }}
              className="min-h-[2rem] text-[1.6rem] italic leading-tight text-[#06182f]"
            >
              {initials.trim().toUpperCase() || "\u00a0"}
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <DrawPad
            label={s.drawSignature}
            heightClass="h-28"
            clearLabel={t.clear}
            onChange={setSigImg}
          />
          <DrawPad
            label={s.drawInitials}
            heightClass="h-20"
            clearLabel={t.clear}
            onChange={setIniImg}
          />
        </div>
      )}

      <p className="mt-4 text-[12px] leading-snug text-neutral-500">
        {s.adoptNote}
      </p>
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-black/15 px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:border-neutral-400 tsplits-btn tsplits-btn-white"
        >
          {s.cancel}
        </button>
        <button
          type="button"
          disabled={!can}
          data-testid="pmc-adopt-confirm"
          onClick={() =>
            onAdopt({
              name: name.trim(),
              initials: initials.trim().toUpperCase(),
              mode,
              sigImg: mode === "drawn" ? sigImg : null,
              iniImg: mode === "drawn" ? iniImg : null,
            })
          }
          className="rounded-md bg-[#0069CF] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:opacity-50 tsplits-btn tsplits-btn-blue-deep"
        >
          {s.adoptButton}
        </button>
      </div>
    </Modal>
  );
}

export function ContractSigner({
  sections,
  intro,
  version,
  fastCode,
  unlockToken,
  onExit,
}: {
  sections: LegalSection[];
  intro: string;
  version: string;
  /** The visitor's claimed Mapsite, when known. Derived by the page, never asked for. */
  fastCode: string | null;
  /** In-memory signing session token from the code gate. */
  unlockToken: string;
  /** Ends this signing session and returns to the code gate. */
  onExit: () => void;
}) {
  const t = useT().pmc.contract;
  const s = t.sign;
  const router = useRouter();
  const [today, setToday] = useState<Date | null>(null);
  // Dates are prefilled with today and can be edited in the agreement.
  const [eff, setEff] = useState({ day: "", month: "", year: "" });
  const [sigDate, setSigDate] = useState("");
  const [vals, setVals] = useState({
    clientName: "",
    clientAddress: "",
    property: "",
    printedName: "",
    fee: "",
    optionalServices: "",
    legalRep: "",
    province: "",
    country: "",
  });
  // The Property identification box follows the Address until the client
  // edits the property box by hand; after that it keeps the client's text.
  const propertyEdited = useRef(false);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const [adopted, setAdopted] = useState<Adopted | null>(null);
  const [placed, setPlaced] = useState<Partial<Record<TagId, boolean>>>({});
  const [modal, setModal] = useState<
    null | { kind: "adopt"; target: TagId | null } | { kind: "finish" }
  | { kind: "exit" }
  >(null);
  const [active, setActive] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [stuck, setStuck] = useState(false);
  const [barH, setBarH] = useState(0);
  const [email, setEmail] = useState("");
  const [notABrokerage, setNotABrokerage] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const id = setTimeout(() => {
      const now = new Date();
      setToday(now);
      setEff({
        day: String(now.getDate()),
        month: now.toLocaleDateString("en-US", { month: "long" }),
        year: String(now.getFullYear()).slice(-2),
      });
      setSigDate(
        now.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      );
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // The site's own header does not stay put when scrolling, so a CSS sticky bar
  // would scroll away with it. Pin the bar to the top of the window once its
  // place in the page has scrolled past.
  useEffect(() => {
    const onScroll = () => {
      const slot = slotRef.current;
      const bar = barRef.current;
      if (!slot || !bar) return;
      const isStuck = slot.getBoundingClientRect().top <= 0;
      if (!isStuck) setBarH(bar.offsetHeight);
      setStuck(isStuck);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Freeze the site navbar once Start is clicked, until signing ends.
  const frozen = started && !done;
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('[data-testid="site-header"]');
    if (!header) return;
    if (frozen) {
      header.setAttribute("inert", "");
      header.setAttribute("data-sign-frozen", "true");
      header.setAttribute("aria-disabled", "true");
      header.style.opacity = "0.55";
    } else {
      header.removeAttribute("inert");
      header.removeAttribute("data-sign-frozen");
      header.removeAttribute("aria-disabled");
      header.style.opacity = "";
    }
    return () => {
      header.removeAttribute("inert");
      header.removeAttribute("data-sign-frozen");
      header.removeAttribute("aria-disabled");
      header.style.opacity = "";
    };
  }, [frozen]);

  // Leaving the page mid-signing asks the browser to confirm.
  const inProgress = !done;
  useEffect(() => {
    if (!inProgress) return;
    const onLeave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [inProgress]);

  const setVal = (k: keyof typeof vals) => (v: string) => {
    setActive(null);
    setVals((p) => ({ ...p, [k]: v }));
  };

  /** Address, typed or picked from Google: copied into Property identification while it mirrors. */
  const setAddress = (v: string) => {
    setActive(null);
    setVals((p) => ({
      ...p,
      clientAddress: v,
      property: propertyEdited.current ? p.property : v,
    }));
  };
  const setProperty = (v: string) => {
    propertyEdited.current = true;
    setVal("property")(v);
  };

  // Google Places address suggestions on the client Address field (same key
  // and loader as the Mapsite address fields). If Google is unavailable the
  // field stays a normal text field and keeps whatever the client typed.
  useEffect(() => {
    const apiKey =
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.NEXT_PUBLIC_TALISMAPS_GOOGLE_MAPS_API_KEY?.trim() ||
      "";
    const input = addressInputRef.current;
    if (!apiKey || !input) return;
    let listener: google.maps.MapsEventListener | null = null;
    let autocomplete: google.maps.places.Autocomplete | null = null;
    let cancelled = false;
    // If Google rejects the page (for example a domain the key does not
    // allow), it disables the input and swaps in its own error placeholder.
    // Undo that so the client can still type the address as entered.
    const keepTypable = () => {
      const el = addressInputRef.current;
      if (!el || !el.classList.contains("gm-err-autocomplete")) return;
      el.classList.remove("gm-err-autocomplete");
      el.disabled = false;
      el.placeholder = s.tagAddress;
      el.style.backgroundImage = "";
    };
    const guard = new MutationObserver(keepTypable);
    guard.observe(input, {
      attributes: true,
      attributeFilter: ["disabled", "placeholder", "class", "style"],
    });
    (async () => {
      try {
        setOptions({ key: apiKey, v: "weekly" });
        await importLibrary("places");
        if (cancelled || !addressInputRef.current) return;
        autocomplete = new google.maps.places.Autocomplete(
          addressInputRef.current,
          {
            fields: ["formatted_address", "name"],
            types: ["address"],
          },
        );
        listener = autocomplete.addListener("place_changed", () => {
          const place = autocomplete?.getPlace();
          const picked =
            place?.formatted_address?.trim() ||
            place?.name?.trim() ||
            addressInputRef.current?.value.trim() ||
            "";
          if (picked) setAddress(picked);
        });
      } catch {
        // Lookup unavailable: keep the plain text field.
      }
    })();
    return () => {
      cancelled = true;
      listener?.remove();
      guard.disconnect();
    };
  }, [s.tagAddress]);

  // Initials are entered once (adopt modal or first initials tag) and then
  // fill every Client Initials spot.
  const initialsPlaced = !!adopted && !!(placed.init3 || placed.init10 || placed.init11);
  const textDone = (k: keyof typeof vals) =>
    vals[k].trim().length >= (k === "fee" || k === "optionalServices" ? 1 : 2);
  const status: Record<TagId, boolean> = {
    clientName: textDone("clientName"),
    clientAddress: textDone("clientAddress"),
    property: textDone("property"),
    fee: textDone("fee"),
    optionalServices: textDone("optionalServices"),
    legalRep: textDone("legalRep"),
    province: textDone("province"),
    country: textDone("country"),
    printedName: textDone("printedName"),
    signature: !!placed.signature,
    init3: initialsPlaced,
    init10: initialsPlaced,
    init11: initialsPlaced,
  };
  const doneCount = REQUIRED.filter((k) => status[k]).length;
  const effectiveDate = normalizeEffectiveDate(eff.day, eff.month, eff.year);
  const signatureDate = normalizeSignatureDate(sigDate);
  const effectiveInvalid =
    !!today &&
    !!eff.day.trim() &&
    !!eff.month.trim() &&
    !!eff.year.trim() &&
    !effectiveDate;
  const datesComplete = !!effectiveDate && !!signatureDate;
  const totalRequired = REQUIRED.length + 4 + 2; // fields + date parts + 2 acknowledgements
  const datesDone =
    (eff.day.trim() && effectiveDate ? 1 : 0) +
    (eff.month.trim() && effectiveDate ? 1 : 0) +
    (eff.year.trim() && effectiveDate ? 1 : 0) +
    (signatureDate ? 1 : 0);
  const acksDone = notABrokerage && consent;
  const allDone = doneCount === REQUIRED.length && datesComplete && acksDone;
  const progressDone =
    doneCount + datesDone + (notABrokerage ? 1 : 0) + (consent ? 1 : 0);
  void TEXT_TAGS;

  const setDatePart = (k: "day" | "month" | "year") => (v: string) => {
    setActive(null);
    setEff((p) => ({ ...p, [k]: v }));
  };

  const goNext = useCallback(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-sign-tag][data-required="true"][data-done="false"]',
    );
    if (!el) return;
    setStarted(true);
    setActive(el.dataset.signTag ?? null);
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA")
      el.focus({ preventScroll: true });
  }, []);

  function stamp(id: TagId) {
    setActive(null);
    const isInit = id === "init3" || id === "init10" || id === "init11";
    if (isInit && adopted) {
      // Initials were given once: place them in every Client Initials spot.
      setPlaced((p) => ({ ...p, init3: true, init10: true, init11: true }));
      return;
    }
    if (!adopted || placed[id]) {
      setModal({ kind: "adopt", target: placed[id] ? null : id });
      return;
    }
    setPlaced((p) => ({ ...p, [id]: true }));
  }

  function onAdopt(a: Adopted) {
    const target = modal && modal.kind === "adopt" ? modal.target : null;
    setAdopted(a);
    setPlaced((p) => ({
      ...(target && target !== "init3" && target !== "init10" && target !== "init11"
        ? { ...p, [target]: true }
        : p),
      init3: true,
      init10: true,
      init11: true,
    }));
    setVals((p) => (p.printedName.trim() ? p : { ...p, printedName: a.name }));
    setModal(null);
  }

  function submit() {
    setError(null);
    if (!allDone || !adopted) {
      setError(s.incomplete);
      return;
    }
    const signerName = vals.printedName.trim();
    const clientName = vals.clientName.trim();
    const input = {
      signerName,
      signerBusiness:
        clientName.toLowerCase() === signerName.toLowerCase() ? "" : clientName,
      signerEmail: email,
      fastCode,
      signatureType: adopted.mode,
      signatureText: adopted.mode === "typed" ? adopted.name : null,
      signatureImage: adopted.mode === "drawn" ? adopted.sigImg : null,
      notABrokerage,
      consent,
      fields: {
        effectiveDate: effectiveDate ?? "",
        signatureDate: signatureDate ?? "",
        clientName,
        clientAddress: vals.clientAddress,
        property: vals.property,
        initials: adopted.initials,
        fee: vals.fee,
        optionalServices: vals.optionalServices,
        legalRepresentation: vals.legalRep,
        province: vals.province,
        country: vals.country,
      },
    };
    const invalid = validateContractSignature(input);
    if (invalid) {
      setError(t[invalid]);
      return;
    }
    startTransition(async () => {
      const res = await signPmcContractAction({ ...input, unlockToken });
      if (!res.ok) {
        if (res.error === "locked") router.refresh();
        setError(
          res.error in t
            ? ((t as unknown as Record<string, string>)[res.error] ?? res.error)
            : res.error,
        );
        return;
      }
      setDone(true);
      router.push(res.href);
    });
  }

  const renderText: LegalTextRenderer = (text, { section, index }) => {
    const key = section.id ?? "n" + section.n;
    if (key === "parties") {
      if (text.startsWith("This Agreement is made effective")) {
        return (
          <>
            This Agreement is made effective as of the{" "}
            <DateField
              part="day"
              label={s.tagDay}
              value={eff.day}
              onChange={setDatePart("day")}
              valid={!!effectiveDate}
              widthClass="w-[3.5rem]"
              maxLength={4}
            />{" "}
            day of{" "}
            <DateField
              part="month"
              label={s.tagMonth}
              value={eff.month}
              onChange={setDatePart("month")}
              valid={!!effectiveDate}
              widthClass="w-[8.5rem]"
              maxLength={12}
            />
            , 20
            <DateField
              part="year"
              label={s.tagYear}
              value={eff.year}
              onChange={setDatePart("year")}
              valid={!!effectiveDate}
              widthClass="w-[3.5rem]"
              maxLength={2}
            />
            .
            {effectiveInvalid ? (
              <span
                className="mt-1 block text-[12px] font-medium text-red-600"
                data-testid="pmc-date-effective-error"
              >
                {s.badEffectiveDate}
              </span>
            ) : null}
          </>
        );
      }
      if (/^Name: _+$/.test(text)) {
        return (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            Name:
            <TextTag
              id="clientName"
              placeholder={s.tagName}
              value={vals.clientName}
              onChange={setVal("clientName")}
              active={active === "clientName"}
              maxLength={200}
              autoComplete="organization"
            />
          </span>
        );
      }
      if (/^Address: _+$/.test(text)) {
        return (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            Address:
            <TextTag
              id="clientAddress"
              placeholder={s.tagAddress}
              value={vals.clientAddress}
              onChange={setAddress}
              active={active === "clientAddress"}
              maxLength={400}
              autoComplete="off"
              inputRef={addressInputRef}
            />
          </span>
        );
      }
    }
    if (section.n === 1) {
      if (text.startsWith("Property Identification")) {
        return (
          <>
            Property Identification / Location / Description:
            <span className="mt-1.5 block">
              <TextTag
                id="property"
                placeholder={s.tagProperty}
                value={vals.property}
                onChange={setProperty}
                active={active === "property"}
                maxLength={1000}
                multiline
              />
            </span>
          </>
        );
      }
      if (/^_+$/.test(text)) return null;
    }
    if (section.n === 3 && /^(FEE|OPTIONAL SERVICES): _+$/.test(text)) {
      const fee = text.startsWith("FEE:");
      const id: TagId = fee ? "fee" : "optionalServices";
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {fee ? "FEE:" : "OPTIONAL SERVICES:"}
          <TextTag
            id={id}
            placeholder={fee ? s.tagFee : s.tagOptionalServices}
            value={vals[id]}
            onChange={setVal(id)}
            active={active === id}
            maxLength={300}
          />
        </span>
      );
    }
    if (
      (section.n === 3 || section.n === 10 || section.n === 11) &&
      text.startsWith("Tsplits Inc. Initials:")
    ) {
      return (
        <InitialsRow who="tsplits" section={section.n}>
          <span className="text-right">Tsplits Inc. Initials:</span>
          <FixedValue id={"tsplits-initials-" + section.n} kind="initials">
            {TSPLITS_INITIALS}
          </FixedValue>
        </InitialsRow>
      );
    }
    if (
      (section.n === 3 || section.n === 10 || section.n === 11) &&
      text.startsWith("Client Initials:")
    ) {
      const id = (
        section.n === 3 ? "init3" : section.n === 10 ? "init10" : "init11"
      ) as TagId;
      return (
        <InitialsRow who="client" section={section.n}>
          <span className="text-right">Client Initials:</span>
          <StampTag
            id={id}
            kind="initials"
            label={s.tagInitial}
            placed={initialsPlaced}
            adopted={adopted}
            required
            active={active === id}
            onClick={() => stamp(id)}
          />
        </InitialsRow>
      );
    }
    if (
      section.n === 10 &&
      /^Client legal representation: _+$/.test(text)
    ) {
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          Client legal representation:
          <TextTag
            id="legalRep"
            placeholder={s.tagLegalRep}
            value={vals.legalRep}
            onChange={setVal("legalRep")}
            active={active === "legalRep"}
            maxLength={300}
          />
        </span>
      );
    }
    if (
      section.n === 11 &&
      /^(Province \/ State|Country): _+$/.test(text)
    ) {
      const prov = text.startsWith("Province");
      const id: TagId = prov ? "province" : "country";
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {prov ? "Province / State:" : "Country:"}
          <TextTag
            id={id}
            placeholder={prov ? s.tagProvince : s.tagCountry}
            value={vals[id]}
            onChange={setVal(id)}
            active={active === id}
            maxLength={120}
          />
        </span>
      );
    }
    if (section.n === 12) {
      const afterTsplits = section.blocks
        .slice(0, index)
        .includes("TSPLITS INC.");
      if (
        !afterTsplits &&
        text.startsWith("Name:") &&
        text.includes("Signature:")
      ) {
        return (
          <span className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              Name:
              <TextTag
                id="printedName"
                placeholder={s.tagName}
                value={vals.printedName}
                onChange={setVal("printedName")}
                active={active === "printedName"}
                maxLength={120}
                autoComplete="name"
                className="sm:w-[18rem]"
              />
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              Signature:
              <StampTag
                id="signature"
                kind="signature"
                label={s.tagSign}
                placed={!!placed.signature}
                adopted={adopted}
                required
                active={active === "signature"}
                onClick={() => stamp("signature")}
              />
            </span>
          </span>
        );
      }
      if (!afterTsplits && text.startsWith("Date:")) {
        return (
          <span className="flex flex-wrap items-center gap-x-2">
            Date:{" "}
            <DateField
              part="signature"
              label={s.tagSignDate}
              value={sigDate}
              onChange={(v) => {
                setActive(null);
                setSigDate(v);
              }}
              valid={!!signatureDate}
              widthClass="w-[12rem] text-left"
              maxLength={30}
            />
            {sigDate.trim() && !signatureDate ? (
              <span
                className="block basis-full text-[12px] font-medium text-red-600"
                data-testid="pmc-date-signature-error"
              >
                {s.badSignatureDate}
              </span>
            ) : null}
          </span>
        );
      }
      if (afterTsplits && text.startsWith("Name:") && text.includes("Signature:")) {
        return (
          <span className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              Name:
              <FixedValue id="tsplits-name" kind="name">
                {TSPLITS_SIGNATORY}
              </FixedValue>
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              Signature:
              <FixedValue id="tsplits-signature" kind="signature">
                {TSPLITS_SIGNATORY}
              </FixedValue>
            </span>
          </span>
        );
      }
      if (afterTsplits && text.startsWith("Date:")) {
        return (
          <span className="flex flex-wrap items-center gap-x-2">
            Date:{" "}
            <FixedValue id="tsplits-date" kind="date">
              {effectiveDate ?? "\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0"}
            </FixedValue>
          </span>
        );
      }
    }
    return undefined;
  };

  const barBtn = "rounded-md px-5 py-2 text-sm font-bold transition tsplits-btn";

  return (
    <div data-testid="pmc-contract-sign" className="bg-[#eef1f6] pb-10">
      <div ref={slotRef} style={{ height: stuck ? barH : undefined }}>
        <div
          ref={barRef}
          data-testid="pmc-contract-bar"
          className={
            "z-[55] border-b border-black/10 bg-white/95 shadow-sm backdrop-blur " +
            (stuck ? "fixed inset-x-0 top-0" : "relative")
          }
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <p
                className="text-[13px] font-semibold leading-snug text-[#06182f]"
                data-testid="pmc-contract-hint"
              >
                {allDone ? s.barDone : s.barHint}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-200">
                  <div
                    className="h-full rounded-full bg-[#0069CF] transition-all"
                    style={{
                      width:
                        (progressDone / totalRequired) * 100 + "%",
                    }}
                  />
                </div>
                <span
                  className="text-[12px] text-neutral-500"
                  data-testid="pmc-contract-progress"
                >
                  {s.progress
                    .replace("{done}", String(progressDone))
                    .replace("{total}", String(totalRequired))}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModal({ kind: "exit" })}
                data-testid="pmc-contract-exit"
                className={
                  barBtn +
                  " border border-black/15 bg-white text-neutral-700 hover:border-neutral-400"
                }
              >
                {s.closeExit}
              </button>
              {allDone ? null : (
                <button
                  type="button"
                  onClick={goNext}
                  data-testid="pmc-contract-next"
                  className={
                    barBtn +
                    " bg-[#ffd33d] text-[#3b2b00] shadow hover:bg-[#f5c518]"
                  }
                >
                  {started ? s.next : s.start}
                </button>
              )}
              <button
                type="button"
                disabled={!allDone || done}
                onClick={() => {
                  setError(null);
                  setModal({ kind: "finish" });
                }}
                data-testid="pmc-contract-finish"
                className={
                  barBtn +
                  " bg-[#0069CF] text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
                }
              >
                {s.finish}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-2 pt-5 sm:px-6 sm:pt-8">
        <article
          data-testid="pmc-contract-document"
          className="rounded-md bg-white px-4 py-7 shadow-[0_1px_3px_rgba(0,0,0,0.12),0_12px_40px_rgba(6,24,47,0.08)] sm:px-14 sm:py-12"
        >
          <h1 className="text-2xl font-black text-[#06182f]">
            Service Agreement
          </h1>
          <p className="mt-1 text-[12px] text-neutral-500">Version {version}</p>
          <div className="mt-6" data-testid="pmc-contract-scroll">
            <LegalDocument
              sections={sections}
              intro={intro}
              compact
              renderText={renderText}
            />
          </div>
        </article>

        <div
          data-testid="pmc-contract-acks"
          className="mt-5 rounded-md bg-white px-4 py-5 shadow-[0_1px_3px_rgba(0,0,0,0.12),0_12px_40px_rgba(6,24,47,0.08)] sm:px-8"
        >
          <label className="flex items-start gap-3 text-[14px] leading-snug text-neutral-700">
            <input
              type="checkbox"
              checked={notABrokerage}
              onChange={(e) => setNotABrokerage(e.target.checked)}
              data-testid="pmc-contract-brokerage-ack"
              data-sign-tag="ack-brokerage"
              data-required="true"
              data-done={notABrokerage ? "true" : "false"}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#0069CF]"
            />
            <span>
              {t.notABrokerage}{" "}
              <span aria-hidden="true" className="text-red-600">*</span>
            </span>
          </label>
          <label className="mt-3 flex items-start gap-3 text-[14px] leading-snug text-neutral-700">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              data-testid="pmc-contract-consent"
              data-sign-tag="ack-consent"
              data-required="true"
              data-done={consent ? "true" : "false"}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#0069CF]"
            />
            <span>
              {t.consent}{" "}
              <span aria-hidden="true" className="text-red-600">*</span>
            </span>
          </label>
          {error && !modal ? (
            <p className="mt-3 text-sm font-medium text-red-600">{error}</p>
          ) : null}
        </div>
      </div>

      {modal?.kind === "exit" ? (
        <Modal
          title={s.closeExit}
          onClose={() => setModal(null)}
          testId="pmc-exit-modal"
        >
          <p className="mt-2 text-[15px] text-neutral-700" data-testid="pmc-exit-question">
            {s.exitQuestion}
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setModal(null)}
              data-testid="pmc-exit-keep"
              className="rounded-md border border-black/15 px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:border-neutral-400 tsplits-btn tsplits-btn-white"
            >
              {s.keepSigning}
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                onExit();
              }}
              data-testid="pmc-exit-confirm"
              className="rounded-md bg-red-600 px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-red-700 tsplits-btn tsplits-btn-red"
            >
              {s.exitConfirm}
            </button>
          </div>
        </Modal>
      ) : null}

      {modal?.kind === "adopt" ? (
        <AdoptModal
          initialName={adopted?.name ?? vals.printedName}
          onAdopt={onAdopt}
          onClose={() => setModal(null)}
        />
      ) : null}

      {modal?.kind === "finish" ? (
        <Modal
          title={s.finishTitle}
          onClose={() => (pending ? undefined : setModal(null))}
          testId="pmc-finish-modal"
        >
          <p className="mt-1 text-[14px] text-neutral-600">{s.finishBody}</p>
          <label className="mt-4 block text-[12px] font-semibold text-neutral-700">
            {s.emailLabel}
            <input
              data-testid="pmc-finish-email"
              className={modalField}
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {error ? (
            <p className="mt-3 text-sm font-medium text-red-600">{error}</p>
          ) : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={pending || done}
              onClick={() => setModal(null)}
              className="rounded-md border border-black/15 px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:border-neutral-400 disabled:opacity-50 tsplits-btn tsplits-btn-white"
            >
              {s.backToAgreement}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={pending || done}
              data-testid="pmc-contract-submit"
              className="rounded-md bg-[#0069CF] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#0069CF]/25 hover:bg-[#0058ad] disabled:opacity-60 tsplits-btn tsplits-btn-blue-deep"
            >
              {done ? t.signed : pending ? t.signing : t.submit + " →"}
            </button>
          </div>
          <p className="mt-3 text-[12px] leading-snug text-neutral-500">
            {t.recordNote}
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

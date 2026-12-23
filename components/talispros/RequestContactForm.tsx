"use client";

import { useId, useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n/client";
import { formatNanpPhoneInput, isValidNanpPhone } from "@/lib/talispros/nanp-phone";

export type RequestContactChannel = "webster-callback" | "contact-us";

type RequestContactFormProps = {
  /** Recorded with the submission so the team sees where it came from. */
  channel: RequestContactChannel;
  /** Shown above the fields. */
  title: string;
  submitLabel: string;
  /** Contact Us needs a message; a call-back request does not. */
  messageRequired?: boolean;
  /** Called from the Close button after a successful submit. */
  onClose?: () => void;
  testId: string;
};

const INPUT_CLASS =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-[14px] text-neutral-900 outline-none focus:border-[#046BD9]";
const LABEL_CLASS = "mb-1 block text-[12px] font-medium text-neutral-600";

/**
 * Small request form used by the homepage Webster "Request a call back"
 * button and the /contact page (and the navbar Contact Us link).
 * Posts to the existing /api/ownership-contact route, which saves the lead
 * (Admin → Contact from leads) and emails the team.
 */
export default function RequestContactForm({
  channel,
  title,
  submitLabel,
  messageRequired = false,
  onClose,
  testId,
}: RequestContactFormProps) {
  const c = useT().requestForm;
  const id = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!isValidNanpPhone(phone)) {
      setError(c.phoneError);
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/ownership-contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, name, email, phone, message }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!res.ok || !data.ok) {
        setStatus("idle");
        setError(c.saveError);
        return;
      }
      setStatus("done");
    } catch {
      setStatus("idle");
      setError(c.saveError);
    }
  }

  if (status === "done") {
    return (
      <div data-testid={`${testId}-done`} className="rounded-xl bg-[#f4f6f8] p-4 text-[14px] text-neutral-800">
        <p className="m-0">{channel === "webster-callback" ? c.doneCallback : c.doneContact}</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="mt-3 inline-flex min-h-9 items-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white tsplits-btn tsplits-btn-blue"
          >
            {c.close}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3" data-testid={testId} noValidate>
      <p className="m-0 text-[15px] font-semibold text-neutral-950">{title}</p>
      <div>
        <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
          {c.name}
        </label>
        <input
          id={`${id}-name`}
          className={INPUT_CLASS}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </div>
      <div>
        <label htmlFor={`${id}-email`} className={LABEL_CLASS}>
          {c.email}
        </label>
        <input
          id={`${id}-email`}
          className={INPUT_CLASS}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className={LABEL_CLASS}>
          {c.phone}
        </label>
        <input
          id={`${id}-phone`}
          className={INPUT_CLASS}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(formatNanpPhoneInput(e.target.value))}
          autoComplete="tel"
          placeholder="(555) 555-5555"
          required
        />
      </div>
      <div>
        <label htmlFor={`${id}-message`} className={LABEL_CLASS}>
          {messageRequired ? c.message : c.messageOptional}
        </label>
        <textarea
          id={`${id}-message`}
          className={`${INPUT_CLASS} min-h-[5rem] resize-y`}
          value={message}
          maxLength={280}
          onChange={(e) => setMessage(e.target.value)}
          required={messageRequired}
        />
      </div>
      {error ? (
        <p role="alert" className="m-0 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#046BD9] px-5 text-[14px] font-semibold text-white disabled:opacity-60 tsplits-btn tsplits-btn-blue"
      >
        {status === "sending" ? c.sending : submitLabel}
      </button>
    </form>
  );
}

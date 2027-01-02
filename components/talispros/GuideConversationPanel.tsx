"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { useT } from "@/lib/i18n/client";
import AgentTranscriptLine from "@/components/talispros/AgentTranscriptLine";
import { markPitchDone } from "@/lib/talispros/pitch-gate";
import { type SpokenLine } from "@/lib/talispros/spoken-transcript";
import type { GuideCallPreview } from "@/lib/talispros/guide-call-preview";

type AgentChunk = { chars: string[]; shown: number };
type Segment =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "agent"; chunks: AgentChunk[] };

type GuideConversationPanelProps = {
  agentId: string;
  title: string;
  talkLabel: string;
  preview?: GuideCallPreview | null;
  dynamicVariables?: string;
  recordsPitch?: boolean;
  /** When false, transcript mentions of tsplits.com stay plain text. */
  linkSite?: boolean;
};

/** Unlock playback on iOS in the same tap that asks for the microphone. */
function unlockCallAudio() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    void ctx.resume().catch(() => {});
  } catch {
    /* Audio unlock is best-effort. The conversation SDK still starts. */
  }
}

function parseVariables(raw: string | undefined): Record<string, string> | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        out[key] = String(value);
      }
    }
    return out;
  } catch {
    return undefined;
  }
}

function Panel({
  agentId,
  title,
  talkLabel,
  preview = null,
  dynamicVariables,
  recordsPitch = false,
  linkSite = true,
}: GuideConversationPanelProps) {
  const { home } = useT();
  const copy = home.conversation;
  const [lines, setLines] = useState<SpokenLine[]>([]);
  const [draft, setDraft] = useState("");
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [micBlocked, setMicBlocked] = useState(preview === "mic");
  const [starting, setStarting] = useState(preview === "connecting");
  const [micLevel, setMicLevel] = useState(0);
  const [rating, setRating] = useState<number | null>(null);
  const segments = useRef<Segment[]>([]);
  const timers = useRef<number[]>([]);
  const chainEnd = useRef(0);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const connectedOnce = useRef(false);
  /** False once this page is gone. A call must never start or keep running after that. */
  const alive = useRef(true);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const publish = () => {
    const next: SpokenLine[] = [];
    for (const segment of segments.current) {
      if (segment.role === "user") {
        next.push({ id: segment.id, role: "user", text: segment.text });
        continue;
      }
      const text = segment.chunks.map((chunk) => chunk.chars.slice(0, chunk.shown).join("")).join("");
      if (text) next.push({ id: segment.id, role: "agent", text });
    }
    setLines(next);
  };

  const revealAlignment = (
    alignment: { chars?: string[]; char_start_times_ms?: number[]; char_durations_ms?: number[] } | undefined,
  ) => {
    const chars = alignment?.chars ?? [];
    if (!chars.length) return;
    let segment = segments.current[segments.current.length - 1];
    if (!segment || segment.role !== "agent") {
      segment = { id: `agent-${segments.current.length}`, role: "agent", chunks: [] };
      segments.current.push(segment);
      chainEnd.current = 0;
    }
    const chunk: AgentChunk = { chars, shown: 0 };
    segment.chunks.push(chunk);
    const starts = alignment?.char_start_times_ms ?? [];
    const durations = alignment?.char_durations_ms ?? [];
    const last = chars.length - 1;
    const span = (starts[last] ?? 0) + (durations[last] ?? 70);
    const now = performance.now();
    const startAt = Math.max(now, chainEnd.current || now);
    chainEnd.current = startAt + Math.max(span, chars.length * 40);
    chars.forEach((_, index) => {
      const delay = Math.max(0, startAt - now + (starts[index] ?? 0));
      const timer = window.setTimeout(() => {
        chunk.shown = Math.max(chunk.shown, index + 1);
        publish();
      }, delay);
      timers.current.push(timer);
    });
  };

  const warmMic = useRef<MediaStream | null>(null);
  const warmMicTimer = useRef<number | null>(null);
  const releaseWarmMic = () => {
    if (warmMicTimer.current) window.clearTimeout(warmMicTimer.current);
    warmMicTimer.current = null;
    warmMic.current?.getTracks().forEach((track) => track.stop());
    warmMic.current = null;
  };

  const conversation = useConversation({
    onConnect: () => {
      window.setTimeout(releaseWarmMic, 1500);
      connectedOnce.current = true;
      setStarting(false);
      setFailed(false);
      setEnded(false);
    },
    onDisconnect: () => {
      clearTimers();
      setStarting(false);
      if (recordsPitch && connectedOnce.current) markPitchDone(window.localStorage);
      setEnded(true);
    },
    onError: () => {
      releaseWarmMic();
      setStarting(false);
      setFailed(true);
    },
    onMessage: (payload) => {
      if (payload.role !== "user") return;
      const text = payload.message.replace(/\s+/g, " ").trim();
      if (!text) return;
      const last = segments.current[segments.current.length - 1];
      if (last?.role === "user" && last.text === text) return;
      segments.current.push({ id: `user-${segments.current.length}`, role: "user", text });
      chainEnd.current = 0;
      publish();
    },
    onInterruption: () => {
      clearTimers();
      chainEnd.current = 0;
    },
    onAudioAlignment: (alignment) => {
      revealAlignment(alignment);
    },
    onAudioAlignmentPlayback: ({ alignment }) => {
      revealAlignment(alignment);
    },
  });

  /**
   * Leaving the page ends the call at once (Ralf, Dec 8: Aisha kept talking in
   * the background). Three ways out are covered: the component unmounting on a
   * client-side navigation or Back, the browser page being hidden or closed
   * (pagehide), and a call that was still waiting for the microphone when the
   * visitor left (see begin).
   */
  const endCallNow = useRef<() => void>(() => {});
  endCallNow.current = () => {
    clearTimers();
    releaseWarmMic();
    try {
      conversation.endSession();
    } catch {
      /* already closed */
    }
  };

  useEffect(() => {
    alive.current = true;
    const leave = () => endCallNow.current();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      alive.current = false;
      endCallNow.current();
    };
  }, []);

  useEffect(() => {
    const node = transcriptRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines]);

  /**
   * Ask for the microphone before the call starts, with echo cancelling, noise
   * suppression and automatic gain on, and hand that exact mic to the call.
   * Before this the call could open with no usable mic and the agent heard
   * silence. A blocked mic now shows a clear message instead.
   */
  const openMicrophone = async (): Promise<string | null | false> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const deviceId = stream.getAudioTracks()[0]?.getSettings().deviceId ?? null;
      // Keep this mic open until the call is connected. Closing it and letting
      // the call reopen it made headsets switch modes twice, which delayed the
      // agent's greeting by several seconds.
      releaseWarmMic();
      warmMic.current = stream;
      warmMicTimer.current = window.setTimeout(releaseWarmMic, 15000);
      return deviceId;
    } catch {
      return false;
    }
  };

  const begin = async () => {
    if (preview) return;
    unlockCallAudio();
    setFailed(false);
    setMicBlocked(false);
    setEnded(false);
    setRating(null);
    setStarting(true);
    const deviceId = await openMicrophone();
    if (!alive.current) {
      // The visitor left while the browser was asking for the microphone.
      releaseWarmMic();
      return;
    }
    if (deviceId === false) {
      setStarting(false);
      setMicBlocked(true);
      return;
    }
    const variables = parseVariables(dynamicVariables);
    try {
      conversation.startSession({
        agentId,
        connectionType: "webrtc",
        ...(deviceId ? { inputDeviceId: deviceId } : {}),
        ...(variables ? { dynamicVariables: variables } : {}),
      });
    } catch {
      setStarting(false);
      setFailed(true);
    }
  };

  const connected = preview === "live" || conversation.status === "connected";
  const connecting =
    preview === "connecting" ||
    starting ||
    conversation.status === "connecting";

  // Keep the mic open for the whole call and show its live level, so the
  // caller can see the agent is receiving their voice.
  useEffect(() => {
    if (!connected) {
      setMicLevel(0);
      return;
    }
    if (conversation.isMuted) conversation.setMuted(false);
    const timer = window.setInterval(() => {
      setMicLevel(Math.min(1, conversation.getInputVolume() * 3));
    }, 120);
    return () => window.clearInterval(timer);
    // conversation is stable for this provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);
  const status = connecting
    ? copy.connecting
    : connected && conversation.mode === "speaking"
      ? copy.speaking
      : connected
        ? copy.listening
        : ended
          ? copy.ended
          : "";

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !connected) return;
    conversation.sendUserMessage(text);
    segments.current.push({ id: `user-${segments.current.length}`, role: "user", text });
    chainEnd.current = 0;
    publish();
    setDraft("");
  };

  const rate = (score: number) => {
    setRating(score);
    if (conversation.canSendFeedback) conversation.sendFeedback(score >= 4);
  };

  const showLiveTools = connected || (ended && lines.length > 0);

  return (
    <div className="flex w-full flex-col items-center">
      <h1 className="m-0 text-center text-[26px] font-semibold leading-tight tracking-[-0.03em] text-neutral-950 sm:text-[32px]">
        {title}
      </h1>
      {connecting && !connected ? (
        <p
          data-testid="guide-connecting"
          className="mt-6 inline-flex min-h-16 w-full items-center justify-center rounded-md bg-[#046bd9] px-8 text-[20px] font-semibold text-white tsplits-btn tsplits-btn-blue"
          style={{ maxWidth: 360 }}
        >
          {copy.connecting}
        </p>
      ) : (
        <button
          type="button"
          data-testid="guide-call"
          onClick={() => {
            if (preview) return;
            if (connected) conversation.endSession();
            else begin();
          }}
          className={`mt-6 inline-flex min-h-16 w-full items-center justify-center rounded-md px-8 text-[20px] font-semibold text-white shadow-[0_8px_20px_rgba(4,107,217,0.28)] transition tsplits-btn ${
            connected
              ? "bg-neutral-950 hover:bg-neutral-800 tsplits-btn-black"
              : "bg-[#046bd9] hover:bg-[#0358b3] tsplits-btn-blue"
          }`}
          style={{ maxWidth: 360 }}
        >
          {connected ? copy.endCall : micBlocked || failed || ended ? copy.tryAgain : talkLabel}
        </button>
      )}
      <p
        data-testid="guide-status"
        className="mt-3 min-h-5 text-center text-[15px] font-medium text-[#1a1a1a]"
      >
        {connecting && !connected ? "" : status}
      </p>
      {connected ? (
        <div
          data-testid="guide-mic-level"
          aria-label={copy.micLevel}
          title={copy.micLevel}
          className="mt-1 flex h-3 items-end gap-[3px]"
        >
          {[0.15, 0.35, 0.55, 0.75, 0.95].map((step) => (
            <span
              key={step}
              className={`w-[4px] rounded-md transition-[height,background-color] duration-100 ${
                micLevel >= step ? "bg-[#046bd9]" : "bg-neutral-300"
              }`}
              style={{ height: `${4 + step * 8}px` }}
            />
          ))}
        </div>
      ) : null}
      {micBlocked ? (
        <p data-testid="guide-mic-blocked" className="mt-3 text-center text-[15px] leading-snug text-neutral-700">
          {copy.micBlocked}
        </p>
      ) : null}
      {failed && !connected ? (
        <p className="mt-3 text-center text-[15px] leading-snug text-neutral-700">{copy.callFailed}</p>
      ) : null}
      {showLiveTools ? (
        <>
          <div
            ref={transcriptRef}
            data-testid="guide-transcript"
            className="guide-transcript mt-5 min-h-40 max-h-[40vh] w-full overflow-y-auto rounded-md bg-white px-4 py-3 text-left text-[#1a1a1a] shadow-[0_10px_30px_rgba(0,0,0,0.08)] ring-1 ring-black/5"
          >
            {lines.length === 0 ? (
              <p className="m-0 text-[14px] text-[#3f3f46]">{copy.transcriptEmpty}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {lines.map((line) => (
                  <p
                    key={line.id}
                    className={`m-0 max-w-[90%] rounded-md px-3 py-2 text-[15px] leading-snug ${
                      line.role === "user"
                        ? "guide-user self-end bg-[#083E86] text-white"
                        : "guide-agent self-start bg-[#f4f4f5] text-[#1a1a1a]"
                    }`}
                  >
                    {line.role === "agent" ? (
                      <AgentTranscriptLine text={line.text} linkSite={linkSite} />
                    ) : (
                      line.text
                    )}
                  </p>
                ))}
              </div>
            )}
          </div>
          <form
            onSubmit={send}
            className="mt-3 flex w-full items-center gap-2"
          >
            <input
              data-testid="guide-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={!connected}
              placeholder={copy.placeholder}
              className="min-h-12 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-4 text-[15px] text-neutral-950 outline-none placeholder:text-neutral-400 focus:border-[#046bd9] disabled:bg-neutral-100 tsplits-btn tsplits-btn-grey"
            />
            <button
              type="submit"
              disabled={!connected || !draft.trim()}
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-neutral-950 px-4 text-[14px] font-semibold text-white disabled:opacity-40 tsplits-btn tsplits-btn-black"
            >
              {copy.send}
            </button>
          </form>
        </>
      ) : null}
      {ended ? (
        <div data-testid="guide-feedback" className="mt-4 text-center">
          {rating == null ? (
            <>
              <p className="m-0 text-[13px] text-neutral-600">{copy.feedback}</p>
              <div className="mt-1 flex items-center justify-center gap-1">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    aria-label={`${score}`}
                    onClick={() => rate(score)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[18px] text-[#046bd9] hover:bg-[#046bd9]/10"
                  >
                    ★
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="m-0 text-[13px] font-medium text-neutral-700">{copy.feedbackThanks}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Custom conversation for the photo-and-conversation pages. */
export default function GuideConversationPanel({
  linkSite = true,
  ...props
}: GuideConversationPanelProps) {
  return (
    <ConversationProvider>
      <Panel {...props} linkSite={linkSite} />
    </ConversationProvider>
  );
}

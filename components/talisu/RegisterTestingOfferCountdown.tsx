"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function parts(remainingMs: number) {
  const total = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

export default function RegisterTestingOfferCountdown({
  endsAt,
  serverNow,
  label,
  hoursLabel,
  minutesLabel,
  secondsLabel,
}: {
  endsAt: number;
  serverNow: number;
  label: string;
  hoursLabel: string;
  minutesLabel: string;
  secondsLabel: string;
}) {
  const router = useRouter();
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = endsAt - now;
  useEffect(() => {
    if (remaining > 0) return;
    router.refresh();
  }, [remaining, router]);

  const clock = parts(remaining);

  return (
    <div data-testid="register-testing-offer-countdown" className="mt-3">
      <div className="text-[13px] font-semibold uppercase tracking-wide text-neutral-700">
        {label}
      </div>
      <div
        className="mt-1.5 flex flex-wrap gap-2"
        aria-live="polite"
        aria-atomic="true"
      >
        {(
          [
            [clock.hours, hoursLabel],
            [clock.minutes, minutesLabel],
            [clock.seconds, secondsLabel],
          ] as const
        ).map(([value, unit]) => (
          <div
            key={unit}
            className="min-w-[4.5rem] rounded-md border border-[#046BD9]/25 bg-white px-2.5 py-1.5 text-center"
          >
            <div className="font-mono text-[22px] font-semibold leading-none text-neutral-950">
              {value}
            </div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
              {unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

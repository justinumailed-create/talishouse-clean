"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  HOME_OWNERSHIP_BG_MP4_720,
  HOME_OWNERSHIP_BG_MP4_1080,
  HOME_OWNERSHIP_BG_SRC,
} from "@/lib/talispros/ownership-models";

/**
 * Upper homepage mountain panel (gate right column / main banner).
 * The poster paints immediately. The muted looping MP4 starts only after
 * the page has loaded and the browser is idle. Small screens get 720p;
 * larger screens get 1080p. prefers-reduced-motion keeps the poster only.
 *
 * Force muted + play() on mount: React's muted prop alone often fails
 * autoplay policies, leaving a frozen first frame that looks like the still.
 */
export default function HomeMountainMotion() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playMotion, setPlayMotion] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceMotion.matches) return;

    let idleId = 0;
    let timeoutId = 0;
    const start = () => setPlayMotion(true);
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: 1500 });
      } else {
        timeoutId = window.setTimeout(start, 1);
      }
    };

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      window.removeEventListener("load", schedule);
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const tryPlay = () => {
      void video.play().catch(() => {
        // Autoplay can still be blocked; muted+playsInline usually clears it.
      });
    };

    tryPlay();
    video.addEventListener("loadeddata", tryPlay);
    return () => video.removeEventListener("loadeddata", tryPlay);
  }, [playMotion]);

  return (
    <>
      <Image
        src={HOME_OWNERSHIP_BG_SRC}
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 60vw, 100vw"
        className="object-cover object-center motion-reduce:block"
      />
      {playMotion ? (
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover object-center motion-reduce:hidden"
          poster={HOME_OWNERSHIP_BG_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
        >
          <source
            src={HOME_OWNERSHIP_BG_MP4_720}
            type="video/mp4"
            media="(max-width: 767px)"
          />
          <source src={HOME_OWNERSHIP_BG_MP4_1080} type="video/mp4" />
        </video>
      ) : null}
    </>
  );
}

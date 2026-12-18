"use client";

import { useEffect, useRef } from "react";

import { addFrameBreakSurface, FRAME_BREAK_LAYER, frameBreakSurface, hoversFinely } from "@/components/ui/frameBreakCore";
import { useStageReveal } from "@/components/ui/StageReveal";
import { nightOf } from "@/components/ui/night";
import { wasSeen } from "@/components/ui/sight";
import { whenIdle } from "@/components/ui/whenIdle";

import { CTA_PORTRAIT } from "../content";
import type { PortraitScene } from "./engine";
import { PORTRAIT_LOAD } from "./motion";

/**
 * ─── PortraitStage ───
 *
 * The portrait behind the call and the footer, and its engine's life
 * (engine.ts): the canvas over the whole of the closing section and the end
 * of the one before it, and the portrait's box in it (cta.css places it; the
 * engine reads it), which holds the still that stands in where there is no
 * scene: no WebGL2, a lost context, a picture that never came, no
 * scripting. Unseen otherwise, and never fetched (lazy, undisplayed).
 *
 * ITS CODE, ITS PICTURE AND ITS CONTEXT ARE ASKED FOR AS THE VISITOR NEARS
 * (motion.ts PORTRAIT_LOAD): from the curtain's lifting, once it is within a
 * few screens, at the scroll's next rest; at the latest as it is about to
 * come in.
 *
 * THE HAND OVER IT moves the water it lies under (ui/current), as it does
 * over every picture of the site's but the hero's.
 *
 * THE HAND ON THE CALL brings the person into focus, and its frame break is
 * the scene's to draw here (ui/frameBreakCore).
 *
 * Ornament: hidden from a reader; never takes the pointer.
 */
export interface PortraitStageProps {
  /** The picture holds still and only fades up. Read as the scene starts. */
  calm: boolean;
}

/* The scene's start, once due, waits for an idle moment at most this long. */
const IDLE_TIMEOUT_MS = 500;

export default function PortraitStage({ calm }: PortraitStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const { revealed } = useStageReveal();
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const portrait = portraitRef.current;
    const frame = stage?.parentElement;
    const section = frame?.querySelector<HTMLElement>("[data-cta]");
    if (!revealed || !stage || !canvas || !portrait || !frame || !section) return;

    let scene: PortraitScene | null = null;
    let cancelled = false;
    let started = false;
    let quiet = 0;
    let stopIdle: (() => void) | null = null;
    let stopBreaks: (() => void) | null = null;

    const unavailable = () => {
      delete canvas.dataset.lit;
      stage.dataset.ctaStage = "still";
      stopBreaks?.();
      stopBreaks = null;
    };

    /* ── The hand on the call ── */
    const call = section.querySelector<HTMLElement>("[data-cta-book]");
    const come = (event: PointerEvent) => {
      if (event.pointerType !== "touch") scene?.focus(true);
    };
    const go = () => scene?.focus(false);
    const focusIn = () => {
      if (call?.matches(":focus-visible")) scene?.focus(true);
    };
    call?.addEventListener("pointerenter", come);
    call?.addEventListener("pointerleave", go);
    call?.addEventListener("focus", focusIn);
    call?.addEventListener("blur", go);

    /* ── The hand over the picture ── on the whole closing frame, the words
       and the footer over it too: the stage itself never takes the pointer.
       A finger's way is the scroll's. */
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "touch") scene?.hand(event.clientX, event.clientY);
    };
    const leave = () => scene?.lift();
    frame.addEventListener("pointermove", move, { passive: true });
    frame.addEventListener("pointerleave", leave);

    const start = () => {
      if (started) return;
      started = true;
      stopWaiting();
      import("./engine")
        .then(({ createPortraitScene }) => {
          if (cancelled) return;
          scene = createPortraitScene(
            { canvas, stage, portrait, section, src: CTA_PORTRAIT.src, night: nightOf(frame, "--color-cta-ground") },
            {
              onReady: () => {
                canvas.dataset.lit = "";
              },
              onLost: unavailable,
              readBreak: () => frameBreakSurface.current,
            },
            calmNow.current,
          );
          if (hoversFinely() && section.querySelector(FRAME_BREAK_LAYER)) {
            stopBreaks = addFrameBreakSurface({ holds: (link) => section.contains(link), ready: () => scene?.canBreak ?? false });
          }
        })
        .catch(() => {
          if (!cancelled) unavailable();
        });
    };

    /* ── When ── */
    const wait = () => {
      window.clearTimeout(quiet);
      stopIdle?.();
      quiet = window.setTimeout(() => {
        stopIdle = whenIdle(start, IDLE_TIMEOUT_MS);
      }, PORTRAIT_LOAD.rest * 1000);
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        near.disconnect();
        window.addEventListener("scroll", wait, { passive: true });
        wait();
      },
      { rootMargin: PORTRAIT_LOAD.near },
    );
    const close = new IntersectionObserver(
      (entries) => {
        if (wasSeen(entries)) start();
      },
      { rootMargin: PORTRAIT_LOAD.close },
    );
    const stopWaiting = () => {
      near.disconnect();
      close.disconnect();
      window.removeEventListener("scroll", wait);
      window.clearTimeout(quiet);
      stopIdle?.();
    };
    near.observe(stage);
    close.observe(stage);

    return () => {
      cancelled = true;
      stopWaiting();
      stopBreaks?.();
      scene?.dispose();
      delete canvas.dataset.lit;
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerleave", leave);
      call?.removeEventListener("pointerenter", come);
      call?.removeEventListener("pointerleave", go);
      call?.removeEventListener("focus", focusIn);
      call?.removeEventListener("blur", go);
    };
  }, [revealed]);

  return (
    <div ref={stageRef} data-cta-stage="" aria-hidden="true">
      <div ref={portraitRef} data-cta-portrait>
        {/* The scene's own picture, blurred by the stylesheet where it
            stands in. A plain img: the export serves files as they are. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={CTA_PORTRAIT.src} alt="" width={CTA_PORTRAIT.width} height={CTA_PORTRAIT.height} loading="lazy" decoding="async" />
      </div>
      <canvas ref={canvasRef} data-cta-canvas />
    </div>
  );
}

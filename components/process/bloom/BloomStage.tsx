"use client";

import { useEffect, useRef } from "react";

import { hoversFinely } from "@/components/ui/frameBreakCore";
import { useStageReveal } from "@/components/ui/StageReveal";
import { nightOf } from "@/components/ui/night";
import { wasSeen } from "@/components/ui/sight";
import { whenIdle } from "@/components/ui/whenIdle";

import type { BloomScene } from "./engine";
import { BLOOM_LOAD } from "./motion";

/**
 * ─── BloomStage ───
 *
 * The process's flower and its engine's life (engine.ts): the canvas over
 * the whole held stage, under the words; the two boxes the camera frames
 * the flower by (process.css: the bud's head, the open flower's), and the
 * still that stands in where there is no scene — no WebGL2, a lost context,
 * a picture that never came, no scripting. Unseen otherwise, and never
 * fetched (lazy, undisplayed).
 *
 * ITS CODE, ITS PICTURES AND ITS CONTEXT ARE ASKED FOR AS THE VISITOR NEARS
 * (motion.ts BLOOM_LOAD): once the curtain has lifted and the section is
 * within a few screens, at the scroll's next rest; at the latest as it is
 * about to come in.
 *
 * THE HAND OVER THE STAGE moves the water the flower lies under (ui/
 * current), over its words too: the canvas itself never takes the pointer.
 *
 * Ornament: hidden from a reader.
 */
export interface BloomStageProps {
  /** No breath, no water, no push into the flower. Read as the scene
   *  starts. */
  calm: boolean;
}

/* The scene's start, once due, waits for an idle moment at most this long. */
const IDLE_TIMEOUT_MS = 500;
/* The still (public/process/bloom/still.webp, npm run process-bloom). */
const STILL = { src: "/process/bloom/still.webp", width: 534, height: 956 } as const;

export default function BloomStage({ calm }: BloomStageProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const budRef = useRef<HTMLDivElement>(null);
  const openRef = useRef<HTMLDivElement>(null);
  const { revealed } = useStageReveal();
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  useEffect(() => {
    const layer = layerRef.current;
    const canvas = canvasRef.current;
    const bud = budRef.current;
    const open = openRef.current;
    const stage = layer?.closest<HTMLElement>("[data-process-stage]");
    const root = layer?.closest<HTMLElement>("[data-process]");
    if (!revealed || !layer || !canvas || !bud || !open || !stage || !root) return;

    let scene: BloomScene | null = null;
    let cancelled = false;
    let started = false;
    let quiet = 0;
    let stopIdle: (() => void) | null = null;

    const unavailable = () => {
      delete canvas.dataset.lit;
      layer.dataset.processBloom = "still";
    };

    /* ── The hand over the flower ── the whole stage, its words too. A
       finger's way is the scroll's. */
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "touch") scene?.hand(event.clientX, event.clientY);
    };
    const leave = () => scene?.lift();
    const hovers = hoversFinely();
    if (hovers) {
      stage.addEventListener("pointermove", move, { passive: true });
      stage.addEventListener("pointerleave", leave);
    }

    const start = () => {
      if (started) return;
      started = true;
      stopWaiting();
      import("./engine")
        .then(({ createBloomScene }) => {
          if (cancelled) return;
          scene = createBloomScene(
            { canvas, root, stage, bud, open, night: nightOf(root, "--color-process-ground") },
            {
              onReady: () => {
                canvas.dataset.lit = "";
              },
              onLost: unavailable,
            },
            calmNow.current,
          );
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
      }, BLOOM_LOAD.rest * 1000);
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        near.disconnect();
        window.addEventListener("scroll", wait, { passive: true });
        wait();
      },
      { rootMargin: BLOOM_LOAD.near },
    );
    const close = new IntersectionObserver(
      (entries) => {
        if (wasSeen(entries)) start();
      },
      { rootMargin: BLOOM_LOAD.close },
    );
    const stopWaiting = () => {
      near.disconnect();
      close.disconnect();
      window.removeEventListener("scroll", wait);
      window.clearTimeout(quiet);
      stopIdle?.();
    };
    near.observe(root);
    close.observe(root);

    return () => {
      cancelled = true;
      stopWaiting();
      scene?.dispose();
      delete canvas.dataset.lit;
      delete layer.dataset.processBloom;
      if (hovers) {
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", leave);
      }
    };
  }, [revealed]);

  return (
    <div ref={layerRef} data-process-bloom="" aria-hidden="true">
      <div ref={budRef} data-process-flower="bud" />
      <div ref={openRef} data-process-flower="open">
        {/* The open flower, where there is no scene. A plain img: the
            export serves files as they are. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-process-still src={STILL.src} alt="" width={STILL.width} height={STILL.height} loading="lazy" decoding="async" />
      </div>
      <canvas ref={canvasRef} data-process-canvas />
    </div>
  );
}

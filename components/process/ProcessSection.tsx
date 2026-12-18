"use client";

import { useEffect, useRef } from "react";

import EyeTag from "@/components/ui/EyeTag";
import { condenseTitle } from "@/components/ui/ink/title";
import { EYE_TAG_REDUCED, LINE_ENTRANCE } from "@/components/ui/motion";
import { wasSeen } from "@/components/ui/sight";
import { useLenis } from "@/components/ui/SmoothScroll";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import BloomStage from "./bloom/BloomStage";
import ProcessIndex from "./ProcessIndex";
import ProcessSteps from "./ProcessSteps";
import ProcessTitle from "./ProcessTitle";
import { PROCESS_HEADING, PROCESS_STEPS, PROCESS_TAG, PROCESS_WATERMARK } from "./content";
import { ENTRANCE } from "./motion";
import type { Glide, ProcessMotion } from "./processMotion";

/**
 * ─── ProcessSection ───
 *
 * The process, the nav's #process, after the services (2026-12-11, the
 * user's 1920 frame, its grid overlay and their 390 phone frame): ONE
 * SCREEN, HELD while the visitor scrolls through three steps — "THE
 * PROCESS" on its strip and the statement under it at the top left, the
 * step's verb on column 9 and the steps' numbers at the right margin on the
 * same top line, the step's name and paragraph at the foot on column 9, and
 * in the middle, on the page's axis, A FLOWER THAT OPENS AS THE STEPS GO BY
 * (bloom/: the user's footage of a cosmos, a bud at the first step and open
 * by the last), in front of the great word "PROCESS" in a whisper of light.
 *
 * THE SCROLL PICKS THE STEP (processMotion, its own chunk): an equal share
 * of the held scroll each; a change plays on the clock, the old step's
 * lines leaving their masks the way the scroll goes and the new one's
 * coming in after them. The flower is the scroll's own clock.
 *
 * AND THEN THE DIVE (pin.ts, bloom/motion.ts DIVE): held a little longer,
 * the words leave, the camera goes into the open flower, faster, its
 * picture streaking out of the disc and its florets going soft as they pass
 * the lens, and the light goes: the stage is let go onto the dark the
 * closing call comes up out of.
 *
 * ONE ENTRANCE, once the curtain has lifted and the stage is a third on the
 * screen: the tag draws its strip (ui/EyeTag), the title condenses out of
 * ink, the numbers drop in, the step rises in, the great word comes up as
 * light (motion.ts ENTRANCE).
 *
 * A NUMBER PRESSED GOES TO ITS STEP (ProcessIndex): its words change at
 * once and the page travels there on the tide, through the page's own
 * smooth scroll (Lenis: the same that carries a wheel, so a hand on the way
 * simply takes it back).
 *
 * ITS MOTION IS ITS OWN CHUNK, asked for once the curtain has lifted and the
 * page is idle, long before a visitor scrolls this far; should it fail, the
 * first step stands, landed.
 */
export interface ProcessSectionProps {
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the title, the numbers, the step and the great
   * word only fade in (no ink, no travel), and a change of step is a short
   * cross-fade.
   */
  respectReducedMotion?: boolean;
}

/* The heading's id: the section is labelled by it. */
const HEADING_ID = "process-heading";

/* The motion's chunk is asked for once the page is idle, at the latest this
   long after the curtain lifts. */
const IDLE_TIMEOUT_MS = 2000;

export default function ProcessSection({ className, respectReducedMotion = false }: ProcessSectionProps) {
  const section = useRef<HTMLElement>(null);
  const motion = useRef<ProcessMotion | null>(null);
  const { revealed } = useStageReveal();

  /* The page's smooth scroll, read when a number is pressed (it arrives
     after the first render). */
  const lenis = useLenis();
  const lenisNow = useRef(lenis);
  useEffect(() => {
    lenisNow.current = lenis;
  }, [lenis]);

  /* Read when each motion is laid: a preference that flips later changes
     the next one, never one under way. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  /* The title, once the stage is seen: out of ink, or its lines rising
     where there is none (faded under reduced motion). */
  useEffect(() => {
    const root = section.current;
    const title = root?.querySelector<HTMLElement>("[data-process-title]");
    const stage = root?.querySelector<HTMLElement>("[data-process-stage]");
    if (!revealed || !title || !stage) return;
    let stop: (() => void) | null = null;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        watch.disconnect();
        stop = condenseTitle(title, {
          at: ENTRANCE.titleAt,
          rise: { ...LINE_ENTRANCE, stagger: LINE_ENTRANCE.stagger },
          calm: calmNow.current ? EYE_TAG_REDUCED : null,
        });
      },
      { threshold: ENTRANCE.threshold },
    );
    watch.observe(stage);
    return () => {
      watch.disconnect();
      stop?.();
    };
  }, [revealed]);

  /* The motion, once the curtain has lifted and the page is idle: the
     steps' entrance as the stage comes onto the screen, then the scroll's
     choice of step. */
  useEffect(() => {
    const root = section.current;
    if (!revealed || !root) return;
    let cancelled = false;
    let made: ProcessMotion | null = null;
    const load = () => {
      import("./processMotion")
        .then(({ createProcessMotion }) => {
          if (cancelled) return;
          const glide: Glide = (y, seconds, easing, done) => {
            const scroll = lenisNow.current;
            if (scroll) {
              scroll.scrollTo(y, seconds > 0 ? { duration: seconds, easing, onComplete: done } : { immediate: true, onComplete: done });
              return;
            }
            /* No smooth scroll (it stood down): the browser's own. */
            window.scrollTo({ top: y, behavior: seconds > 0 ? "smooth" : "instant" });
          };
          made = createProcessMotion(root, calmNow.current, glide);
          motion.current = made;
        })
        .catch(() => {
          if (!cancelled) landFirst(root);
        });
    };
    /* Safari has no idle callback: a timer stands in. */
    const idles = typeof window.requestIdleCallback === "function";
    const idle = idles ? window.requestIdleCallback(load, { timeout: IDLE_TIMEOUT_MS }) : window.setTimeout(load, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      if (idles) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      made?.dispose();
      if (motion.current === made) motion.current = null;
    };
  }, [revealed]);

  return (
    <section ref={section} id="process" aria-labelledby={HEADING_ID} data-process className={className}>
      <div data-process-pin>
        <div data-process-stage>
          <header data-process-head>
            <EyeTag word={PROCESS_TAG.word} ready={revealed} respectReducedMotion={respectReducedMotion} />
            <ProcessTitle id={HEADING_ID} heading={PROCESS_HEADING} />
          </header>
          {/* The great word behind the flower: seen, never read. */}
          <p data-process-watermark aria-hidden="true">
            {PROCESS_WATERMARK}
          </p>
          {/* The flower, on the page's axis, under the great word. */}
          <BloomStage calm={calm} />
          <ProcessIndex steps={PROCESS_STEPS} />
          <ProcessSteps steps={PROCESS_STEPS} />
        </div>
        {/* The dive's room at the pin's foot: measured, never seen. */}
        <div data-process-dive aria-hidden="true" />
      </div>
    </section>
  );
}

/** The motion never came (its chunk failed): the first step stands where
 *  its entrance would have landed it, and the great word with it. */
function landFirst(root: HTMLElement): void {
  const first = root.querySelector<HTMLElement>('[data-process-step="0"]');
  for (const el of root.querySelectorAll<HTMLElement>("[data-process-number] [data-reveal-line]")) el.style.transform = "none";
  for (const el of first?.querySelectorAll<HTMLElement>("[data-reveal-line]") ?? []) el.style.transform = "none";
  first?.querySelector("[data-process-copy]")?.setAttribute("data-reveal-lines", "done");
  root.querySelector("[data-process-watermark]")?.setAttribute("data-shown", "");
}

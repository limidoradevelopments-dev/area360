"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";
import { whenIdle } from "@/components/ui/whenIdle";

import { CTA_HEADING_ID, CTA_TITLE } from "./content";
import PortraitStage from "./portrait/PortraitStage";

/**
 * ─── CtaSection ───
 *
 * The page's close (the user's 1920 frame, its grid overlay and their phone
 * frame, 2026-12-04): its last words and the call under them, in the middle
 * of the page over a portrait that is never quite there — a person behind
 * flowers, dissolving (portrait/) — and, handed in as `children`, THE FOOTER
 * over the same picture's foot (components/footer). One picture, two parts:
 * the stage behind both is this component's, so the portrait runs on under
 * the footer and the page ends on it.
 *
 * Outside `main`: the footer is the page's (a contentinfo landmark), and the
 * call is a region of its own beside it, the target of the footer's
 * "Contact".
 *
 * ITS MOTION IS ITS OWN CHUNK (entrance.ts), as the services': asked for
 * once the curtain has lifted and the page is idle. Should it never come,
 * everything stands landed.
 *
 * Its words, its ring's drawing and the footer are made on the server
 * (Cta.tsx) and handed in: none of them is in the page's script.
 */
export interface CtaSectionProps {
  /** The headline and the call. */
  call: ReactNode;
  /** The footer, over the picture's foot. */
  children?: ReactNode;
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the words only fade in, the ring is simply
   * there, nothing breaks under the hand, and the portrait holds still.
   */
  respectReducedMotion?: boolean;
}

/* The entrance's chunk is asked for once the page is idle, at the latest
   this long after the curtain lifts. */
const IDLE_TIMEOUT_MS = 2000;

/* The headline's lines, for the room that puts the call in the middle of
   the screen (cta.css). */
const TITLE_LINES = { "--cta-title-lines": CTA_TITLE.length } as CSSProperties;

export default function CtaSection({ call, children, className, respectReducedMotion = false }: CtaSectionProps) {
  const section = useRef<HTMLElement>(null);
  const { revealed } = useStageReveal();

  /* Read as the entrance is laid: a preference that flips later must not
     replay it. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  useEffect(() => {
    const root = section.current;
    if (!revealed || !root) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    const stopIdle = whenIdle(() => {
      import("./entrance")
        .then(({ watchCall }) => {
          if (!cancelled) stop = watchCall(root, calmNow.current);
        })
        .catch(() => {
          if (!cancelled) root.setAttribute("data-cta-landed", "");
        });
    }, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      stopIdle();
      stop?.();
    };
  }, [revealed]);

  return (
    <div data-cta-frame className={className} style={TITLE_LINES}>
      <div data-cta-body>
        <PortraitStage calm={calm} />
        <section ref={section} id="contact" aria-labelledby={CTA_HEADING_ID} data-cta>
          {call}
        </section>
        {children}
      </div>
    </div>
  );
}

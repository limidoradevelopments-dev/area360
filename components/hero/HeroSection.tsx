"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";

import { cx } from "@/components/ui/cx";
import { loadProgress } from "@/components/ui/loadProgress";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { MIST } from "./atmosphere/optics";
import HeroCopy from "./copy/HeroCopy";
import { followDescent } from "./descent";
import HeroStill from "./HeroStill";
import { BACKDROP } from "./stage/layers";
import StageCanvas from "./stage/StageCanvas";
import { descentLight, ENTRANCE, REDUCED } from "./motion";

/**
 * ─── HeroSection ───
 *
 * Still Water. A stone stands in a lake, in fog, seen from the shore. The
 * visitor's lean moves the camera a few centimetres; their hand moves the
 * air in front of the stone.
 *
 * LAYERS, bottom to top:
 *   the section's own background   #0A0A0A ([data-hero-ground]): the first
 *                                   paint, the curtain's own ground
 *   [data-hero-frame]               PINNED to the screen (hero.css): the
 *                                   page scrolls over it
 *     [data-hero-scene]             the scene's light (the descent fades it)
 *       [data-hero-still]           the scene as a picture, only where there
 *                                   is no scene (no WebGL2, a lost context,
 *                                   no scripting)
 *       [data-hero-stage]           the scene (WebGL), coming up out of the
 *                                   black as it arrives (motion.ts ENTRANCE)
 *   [data-hero-copy]                the words (copy/): the headline (the
 *                                   section's h1), the manifesto and the
 *                                   contact on one baseline, the year at the
 *                                   foot. They scroll with the page and take
 *                                   the pointer only at the contact.
 *
 * THE DESCENT: scrolling on, the scene stays pinned while the section
 * scrolls by; the camera sinks toward the water, held on the stone
 * (stage/motion.ts DESCENT), and the scene's light goes into the ground the
 * next section stands on (motion.ts DESCENT_FADE). The scroll is its clock
 * (descent.ts): scrolled back, it comes back.
 *
 * BEHIND THE CURTAIN: the preloader stands in front while the scene loads
 * and counts it (ui/loadProgress); a ready scene holds, drawing nothing,
 * until the curtain begins to lift (StageReveal), then comes up out of the
 * ground on its opening shot. The shores are preloaded from the page's head
 * (fetch, CORS, as the engine asks for them), so they download alongside
 * the engine's code.
 */
export interface HeroSectionProps {
  className?: string;
  /**
   * Off by default: the scene moves for everyone. When on and the visitor
   * prefers reduced motion, the scene stops moving on its own — no lean, no
   * gusts, no breathing, no billowing, the wind slowed to a quarter, no
   * cursor wake — and the canvas arrives with a short fade, the words with
   * it, without their rise. Touching the fog and holding still in it work:
   * that motion is the visitor's own. Scrolled past, the scene's light still
   * goes; the camera stays where it stands.
   */
  respectReducedMotion?: boolean;
}

/* The name the scene loads under in the page's load store. */
const LOAD_NAME = "hero";
/* The headline's id: the section is labelled by it. */
const HEADING_ID = "hero-heading";

export default function HeroSection({ className, respectReducedMotion = false }: HeroSectionProps) {
  preload(BACKDROP.plateUrl, { as: "fetch", crossOrigin: "anonymous" });
  preload(BACKDROP.depthUrl, { as: "fetch", crossOrigin: "anonymous" });
  if (MIST.on) preload(MIST.url, { as: "fetch", crossOrigin: "anonymous" });

  const scope = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const { revealed } = useStageReveal();
  /* No scene (no WebGL2, or the context was lost): the still stands in. */
  const [fallback, setFallback] = useState(false);

  const prefersReduced = usePrefersReducedMotion();
  const reduced = respectReducedMotion && prefersReduced;
  /* The entrance reads this once, when it plays. A preference that flips
     later must not replay it. */
  const reducedAtEntrance = useRef(reduced);
  useEffect(() => {
    reducedAtEntrance.current = reduced;
  }, [reduced]);

  useEffect(() => {
    loadProgress.begin(LOAD_NAME);
  }, []);

  /* THE DESCENT'S LIGHT, written straight to the scene on every scroll
     (per-frame work outside React): its opacity, and once it is gone the
     scene marked dark (data-dark: out of the visibility tree, hero.css;
     and the next section's veil gives way to its whole ground,
     promise.css). The mark changes only as the light crosses zero: a
     toggle to the state it is in writes nothing. */
  useEffect(() => {
    const section = scope.current;
    const scene = section?.querySelector<HTMLElement>("[data-hero-scene]");
    if (!section || !scene) return;
    /* THE PAGE'S GRAIN (ui/FilmGrain) comes in as the scene's light goes:
       the scene's film carries its own, and the page is never grained
       twice. Shown (fetched, moving) only once the light starts to go. */
    const grain = document.querySelector<HTMLElement>('[data-film-grain="over-scene"]');
    return followDescent(section, (progress) => {
      const light = descentLight(progress);
      scene.style.opacity = light < 1 ? String(light) : "";
      scene.toggleAttribute("data-dark", light <= 0);
      if (grain) {
        grain.style.opacity = light > 0 ? String(1 - light) : "";
        grain.toggleAttribute("data-shown", light < 1);
      }
    });
  }, []);

  /* The stage's one fade at a time (motion.ts ENTRANCE: on the compositor).
     A new one replaces it from wherever it got to; none queues. Let go once
     landed: held by its fill, it kept the stage's layer animating for the
     whole visit. */
  const fade = useRef<Animation | null>(null);
  const fadeStage = (frames: Keyframe[], seconds: number, easing: string) => {
    const stage = scope.current?.querySelector<HTMLElement>("[data-hero-stage]");
    if (!stage) return;
    fade.current?.cancel();
    const animation = stage.animate(frames, { duration: seconds * 1000, easing, fill: "forwards" });
    animation.addEventListener(
      "finish",
      () => {
        stage.style.opacity = String(frames[frames.length - 1].opacity);
        animation.cancel();
      },
      { once: true },
    );
    fade.current = animation;
  };

  useEffect(() => {
    if (!ready || !revealed) return;
    const calm = reducedAtEntrance.current;
    /* From the CSS pre-state (hero.css), stated, never read. */
    fadeStage([{ opacity: 0 }, { opacity: 1 }], calm ? REDUCED.fadeSeconds : ENTRANCE.fadeSeconds, ENTRANCE.ease);
  }, [ready, revealed]);

  const markReady = () => {
    setReady(true);
    loadProgress.finish(LOAD_NAME);
  };

  /* The scene is gone (no WebGL2, or the context was lost): the still is
     the hero. */
  const restoreStill = () => {
    setFallback(true);
    loadProgress.finish(LOAD_NAME);
    const stage = scope.current?.querySelector<HTMLElement>("[data-hero-stage]");
    const from = stage ? getComputedStyle(stage).opacity : "0";
    fadeStage([{ opacity: from }, { opacity: 0 }], REDUCED.fadeSeconds, REDUCED.out);
  };

  return (
    <section
      ref={scope}
      aria-labelledby={HEADING_ID}
      data-hero-ground
      data-hero-fallback={fallback ? "" : undefined}
      className={cx("relative h-svh w-full overflow-clip", "select-none touch-pan-y", className)}
    >
      <div data-hero-frame>
        <div data-hero-scene>
          <HeroStill />
          <StageCanvas
            reducedMotion={reduced}
            started={revealed}
            onReady={markReady}
            onProgress={(fraction) => loadProgress.report(LOAD_NAME, fraction)}
            onUnavailable={restoreStill}
          />
        </div>
      </div>
      <HeroCopy headingId={HEADING_ID} sceneSettled={ready || fallback} respectReducedMotion={respectReducedMotion} />
    </section>
  );
}

/**
 * ─── processMotion ───
 *
 * The process's motion, a chunk of its own (ProcessSection asks for it once
 * the curtain has lifted and the page is idle): the stage's entrance, and
 * the scroll's choice of step while the stage is held.
 *
 * THE SCROLL PICKS, THE CLOCK PLAYS (motion.ts). Where the held scroll
 * stands is read on a passive scroll listener against the pin measured once
 * (and on a resize): no layout is read while scrolling. Each step has an
 * equal share of it; crossing a share's edge (past a little slack) is a
 * change, played as Web Animations on transform and opacity alone — the old
 * step's lines leave their masks the way the scroll goes, the new step's
 * come in after them, top to bottom — each let go once landed (its end
 * state written inline). A change caught mid-way turns from wherever each
 * line stands: nothing jumps, nothing queues.
 *
 * THE PARAGRAPHS ARE SPLIT INTO THEIR LINES ONCE (ui/splitLines) and kept
 * split: they swap again and again. Their measures are held in their own
 * ems, so the lines hold while the print scales; a change of width splits
 * them again.
 *
 * THE DIVE (pin.ts): past the steps the stage is held a little longer while
 * the camera goes into the flower (bloom/engine.ts); over its first stretch
 * the words leave — the head, the numbers, the step, the great word — on
 * the tide, the scroll's own clock (scrolled back, they come back), so the
 * screen is the flower's alone when it goes in. Written to the four layers'
 * opacity, and taken off them whole at the dive's start.
 *
 * THE STAGE TAKES THE HAND ONLY WHILE IT IS THE FLOWER'S (`data-process` is
 * pointer-events none in process.css; the stage takes it back here until
 * the flower's light is gone, DIVE.dusk): under the flower the closing call
 * lies (cta.css), dark and unpressable until then, and on a phone the page
 * ends with the stage still held over the call — its links must be pressed
 * through it. Where the flower is not
 * drawn (no scene, or not yet), its ground is the stylesheet's night, and it
 * goes clear over the dive's second half (bloom/motion.ts DIVE.calm), as the
 * scene's own dissolve does under reduced motion.
 *
 * A NUMBER PRESSED GOES TO ITS STEP (motion.ts TRAVEL): the step's words
 * change at once, and the page travels to the step's place in the pin on
 * the tide through `glide` (ProcessSection: the page's smooth scroll), the
 * scroll's own choice waiting until it arrives or the hand takes the page
 * back (a wheel, a touch, a key).
 *
 * `progress()` is the steps' share of the held scroll, 0 to 1.
 */

import { splitLines, type SplitLines } from "@/components/ui/splitLines";
import { wasSeen } from "@/components/ui/sight";
import { LINE_DROP } from "@/components/ui/motion";
import { raiseLines } from "@/components/ui/raiseLines";
import { TIDE } from "@/components/ui/rhythm";

import { DIVE } from "./bloom/motion";
import { ENTRANCE, STEP_CHANGE, STEP_REDUCED, STEPS, TRAVEL } from "./motion";
import { diveAt, measurePin, stepsAt, type ProcessPin } from "./pin";

/** The page carried to `y` over `seconds` on `easing`, `done` called once
 *  it is there (never if a hand takes it on the way: the travel's own
 *  watch lets go then). */
export type Glide = (y: number, seconds: number, easing: (t: number) => number, done: () => void) => void;

export interface ProcessMotion {
  /** Where the held scroll stands through the steps, 0 (the stage just
   *  held) to 1 (the last step's end). */
  progress(): number;
  /** The step shown. */
  step(): number;
  dispose(): void;
}

export function createProcessMotion(root: HTMLElement, calm: boolean, glide: Glide): ProcessMotion {
  const pinEl = root.querySelector<HTMLElement>("[data-process-pin]");
  const stage = root.querySelector<HTMLElement>("[data-process-stage]");
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-process-step]"));
  const numbers = Array.from(root.querySelectorAll<HTMLElement>("[data-process-number]"));
  const watermark = root.querySelector<HTMLElement>("[data-process-watermark]");
  const index = root.querySelector<HTMLElement>("[data-process-index]");
  const goes = numbers.map((el) => el.querySelector<HTMLElement>("[data-process-go]"));
  const count = steps.length;

  let pin: ProcessPin | null = null;
  let current = 0;
  let entered = false;
  let disposed = false;
  let splits: (SplitLines | null)[] = steps.map(() => null);
  const running = new Map<HTMLElement, Animation>();
  const undo: (() => void)[] = [];

  /* ── Where the held scroll stands ── */
  const measure = () => {
    pin = measurePin(root);
  };
  const progress = () => (pin ? stepsAt(pin, window.scrollY) : 0);

  /* ── The words leaving as the camera goes in ── */
  const layers = ["[data-process-head]", "[data-process-index]", "[data-process-steps]", "[data-process-watermark]", "[data-process-still]"]
    .map((selector) => root.querySelector<HTMLElement>(selector))
    .filter((el): el is HTMLElement => el !== null);
  const bloom = root.querySelector<HTMLElement>("[data-process-bloom]");
  const canvas = root.querySelector<HTMLElement>("[data-process-canvas]");
  let gone = 0;
  let dived = -1;
  const leaveFor = () => {
    if (!pin) return;
    const raw = diveAt(pin, window.scrollY);
    if (raw === dived) return;
    dived = raw;
    if (stage) stage.style.pointerEvents = raw < DIVE.dusk.to ? "auto" : "";
    if (bloom) {
      const [clearFrom, clearTo] = DIVE.calm;
      const clear = canvas?.hasAttribute("data-lit") ? 0 : tide(clamp01((raw - clearFrom) / (clearTo - clearFrom)));
      bloom.style.opacity = clear > 0 ? String(1 - clear) : "";
    }
    const [from, to] = DIVE.words;
    const d = clamp01((raw - from) / (to - from));
    if (d === gone) return;
    gone = d;
    const light = d > 0 ? String(1 - tide(d)) : "";
    for (const el of layers) {
      /* The great word before its entrance stays the stylesheet's. */
      if (el === watermark && !watermark.hasAttribute("data-shown")) continue;
      el.style.opacity = light;
    }
    /* A number going out of sight is no longer there to press. */
    if (index) index.style.pointerEvents = d > 0.5 ? "none" : "";
  };

  /** The step for where the scroll stands, the one shown kept within a
   *  little of its share's edges. */
  const pick = () => {
    const raw = progress() * count;
    const at = Math.min(count - 1, Math.max(0, Math.floor(raw)));
    if (at === current + 1 && raw - at < STEPS.hysteresis) return current;
    if (at === current - 1 && current - raw < STEPS.hysteresis) return current;
    return at;
  };

  /** A step's lines, top to bottom: its verb, its name, its paragraph's. */
  const partsOf = (k: number): HTMLElement[] => {
    const step = steps[k];
    const verb = step.querySelector<HTMLElement>("[data-process-verb] [data-reveal-line]");
    const name = step.querySelector<HTMLElement>("[data-process-name] [data-reveal-line]");
    return [verb, name, ...(splits[k]?.lines ?? [])].filter((el): el is HTMLElement => el !== null);
  };

  const mark = (k: number) => {
    numbers.forEach((el, j) => {
      if (j === k) el.setAttribute("data-process-at", "");
      else el.removeAttribute("data-process-at");
      if (j === k) goes[j]?.setAttribute("aria-current", "step");
      else goes[j]?.removeAttribute("aria-current");
    });
    root.setAttribute("data-process-current", String(k));
  };

  /* ── The paragraphs, split into their lines ── */
  const split = () => {
    splits = steps.map((step) => {
      const copy = step.querySelector<HTMLElement>("[data-process-copy]");
      return copy ? splitLines(copy) : null;
    });
  };
  const unsplit = () => {
    for (const s of splits) s?.revert();
    splits = steps.map(() => null);
  };

  /** Every line where the shown step leaves it: its own in its masks, the
   *  others out of theirs (below), nothing moving. */
  const settle = () => {
    for (const animation of running.values()) animation.cancel();
    running.clear();
    steps.forEach((_, k) => {
      for (const el of partsOf(k)) rest(el, k === current);
    });
  };

  const rest = (el: HTMLElement, shown: boolean) => {
    if (calm) {
      el.style.transform = "none";
      el.style.opacity = shown ? "1" : "0";
    } else {
      el.style.transform = shown ? "none" : `translateY(${STEP_CHANGE.travelPercent}%)`;
      el.style.opacity = "";
    }
  };

  /* ── A change of step, the way the scroll goes ── */
  const change = (to: number) => {
    const from = current;
    if (to === from) return;
    const way = to > from ? 1 : -1;
    current = to;
    mark(to);
    const leaving = partsOf(from);
    const coming = partsOf(to);
    /* Every line's travel read before any is laid: one layout. */
    const travelOf = new Map<HTMLElement, number>();
    if (!calm) for (const el of [...leaving, ...coming]) travelOf.set(el, wholePixels((el.getBoundingClientRect().height * STEP_CHANGE.travelPercent) / 100));
    leaving.forEach((el, k) => move(el, false, way, k * STEP_CHANGE.stagger, travelOf.get(el) ?? 0));
    coming.forEach((el, k) => move(el, true, way, STEP_CHANGE.arriveAt + k * STEP_CHANGE.stagger, travelOf.get(el) ?? 0));
  };

  /** One line in or out of its mask, from wherever it stands. */
  const move = (el: HTMLElement, arriving: boolean, way: number, at: number, travel: number) => {
    let was = running.get(el);
    /* Caught mid-way: it turns from where it is (its place written inline,
       the old animation let go), never from a start it has left. */
    if (was) {
      was.commitStyles();
      was.cancel();
    }
    /* THE ENTRANCE'S OWN RISE, CAUGHT TOO (a step changed — scrolled or
       pressed — before the first step had risen): left to run, it landed
       the old step's lines in their masks over the new one's. Under way, it
       is carried on from where it stands, as a change's is; still waiting
       its turn, the line has not come up — it stays out of sight, and a
       leaving one is simply laid where it would have gone. */
    for (const animation of el.getAnimations()) {
      if (animation === was) continue;
      const started = (animation.effect?.getComputedTiming().progress ?? 0) > 0;
      if (started) {
        animation.commitStyles();
        was = animation;
      }
      animation.cancel();
      if (!started && !arriving) {
        rest(el, false);
        if (!calm) el.style.transform = `translateY(${-way * STEP_CHANGE.travelPercent}%)`;
        return;
      }
    }
    let frames: Keyframe[];
    let seconds: number;
    let easing: string;
    if (calm) {
      frames = [{ transform: "none", opacity: arriving ? 1 : 0 }];
      seconds = STEP_REDUCED.fadeSeconds;
      easing = "linear";
      if (arriving && !was) el.style.opacity = "0";
      at = arriving ? STEP_REDUCED.fadeSeconds : 0;
    } else if (arriving) {
      /* Scrolling on, the new step comes up from under its masks; back, it
         comes down from above them. */
      frames = was ? [{ transform: "translateY(0)" }] : [{ transform: `translateY(${way * travel}px)` }, { transform: "translateY(0)" }];
      seconds = STEP_CHANGE.arriveSeconds;
      easing = STEP_CHANGE.arriveEasing;
    } else {
      frames = [{ transform: `translateY(${-way * travel}px)` }];
      seconds = STEP_CHANGE.leaveSeconds;
      easing = STEP_CHANGE.leaveEasing;
    }
    const animation = el.animate(frames, { duration: seconds * 1000, delay: at * 1000, easing, fill: "both" });
    running.set(el, animation);
    animation.addEventListener(
      "finish",
      () => {
        if (running.get(el) !== animation) return;
        running.delete(el);
        if (calm) {
          el.style.transform = "none";
          el.style.opacity = arriving ? "1" : "0";
        } else {
          el.style.transform = arriving ? "none" : `translateY(${-way * STEP_CHANGE.travelPercent}%)`;
        }
        animation.cancel();
      },
      { once: true },
    );
  };

  /* ── The scroll ── (while a pressed number carries the page, the step
     it goes to is held: `heading`) */
  let heading: number | null = null;
  const onScroll = () => {
    leaveFor();
    if (!entered || heading !== null) return;
    const to = pick();
    if (to !== current) change(to);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  undo.push(() => window.removeEventListener("scroll", onScroll));

  /* ── A number pressed: the step at once, the page after it ── */
  let overdue = 0;
  /** The travel over — arrived, or the hand took the page: the scroll
   *  chooses again from where it stands. */
  const arrive = (k: number) => {
    if (heading !== k) return;
    heading = null;
    window.clearTimeout(overdue);
    for (const type of HANDS) window.removeEventListener(type, takenBack);
    onScroll();
  };
  const takenBack = () => {
    if (heading !== null) arrive(heading);
  };
  const go = (k: number) => {
    if (!pin) measure();
    if (!pin || disposed) return;
    const y = Math.round(pin.top + (pin.steps * (k + TRAVEL.land)) / count);
    const at = window.scrollY;
    const shares = Math.abs(y - at) / (pin.steps / count);
    /* The step shown, pressed while the stage is held: it is where it is. */
    if (k === current && heading === null && at >= pin.top && at <= pin.top + pin.steps) return;
    if (entered && k !== current) change(k);
    const seconds = TRAVEL.seconds[Math.min(TRAVEL.seconds.length - 1, Math.max(0, Math.ceil(shares - 0.25) - 1))];
    if (heading === null) for (const type of HANDS) window.addEventListener(type, takenBack, { passive: true });
    heading = k;
    window.clearTimeout(overdue);
    overdue = window.setTimeout(() => arrive(k), (seconds + TRAVEL.grace) * 1000);
    glide(y, calm ? 0 : seconds, TRAVEL.easing, () => arrive(k));
  };
  const onPress = (event: MouseEvent) => {
    const button = (event.target as Element | null)?.closest<HTMLElement>("[data-process-go]");
    if (!button) return;
    go(Number(button.dataset.processGo));
  };
  index?.addEventListener("click", onPress);
  undo.push(() => {
    index?.removeEventListener("click", onPress);
    window.clearTimeout(overdue);
    for (const type of HANDS) window.removeEventListener(type, takenBack);
  });

  /* ── A change of size: the pin measured again, the lines split again ── */
  let width = stage?.clientWidth ?? 0;
  let resized = 0;
  const onResize = () => {
    cancelAnimationFrame(resized);
    resized = requestAnimationFrame(() => {
      measure();
      leaveFor();
      const now = stage?.clientWidth ?? 0;
      if (!entered || now === width) return;
      width = now;
      for (const animation of running.values()) animation.cancel();
      running.clear();
      unsplit();
      split();
      current = pick();
      mark(current);
      settle();
    });
  };
  const sizes = new ResizeObserver(onResize);
  if (pinEl) sizes.observe(pinEl);
  if (stage) sizes.observe(stage);
  /* The page below changing height: where the dive can end (pin.ts). */
  sizes.observe(document.body);
  undo.push(() => {
    sizes.disconnect();
    cancelAnimationFrame(resized);
  });
  measure();
  /* A page opened part-way through the dive. */
  leaveFor();

  /* ── The entrance, once the stage is seen and its faces are in ── */
  let stopEntrance: (() => void) | null = null;
  const enter = () => {
    if (disposed || entered) return;
    entered = true;
    width = stage?.clientWidth ?? 0;
    measure();
    split();
    current = pick();
    mark(current);
    /* Every line out of its mask but the shown step's, which waits to rise. */
    steps.forEach((_, k) => {
      if (k !== current) for (const el of partsOf(k)) rest(el, false);
    });
    const fade = calm ? STEP_REDUCED : null;
    const dropped = raiseLines(
      numbers.map((el, k) => ({ el: el.querySelector<HTMLElement>("[data-reveal-line]") ?? el, at: ENTRANCE.indexAt + k * ENTRANCE.indexStagger })),
      LINE_DROP,
      fade,
    );
    const risen = raiseLines(
      partsOf(current).map((el, k) => ({ el, at: ENTRANCE.stepAt + k * STEP_CHANGE.stagger })),
      { fromYPercent: STEP_CHANGE.travelPercent, seconds: STEP_CHANGE.arriveSeconds, easing: STEP_CHANGE.arriveEasing },
      fade,
    );
    let light: Animation | null = null;
    if (watermark) {
      light = watermark.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: (calm ? STEP_REDUCED.fadeSeconds : ENTRANCE.watermarkSeconds) * 1000,
        easing: calm ? "linear" : ENTRANCE.watermarkEasing,
        fill: "both",
      });
      light.addEventListener(
        "finish",
        () => {
          watermark.setAttribute("data-shown", "");
          light?.cancel();
          /* Into the dive before it had come up (a quick scroll): it goes
             with the other words now, or it stood over the flower's way in. */
          gone = -1;
          dived = -1;
          leaveFor();
        },
        { once: true },
      );
    }
    stopEntrance = () => {
      dropped();
      risen();
      light?.cancel();
    };
    /* A change the scroll made while it played. */
    onScroll();
  };

  const watch = new IntersectionObserver(
    (entries) => {
      if (!wasSeen(entries)) return;
      watch.disconnect();
      document.fonts.ready.then(enter, enter);
    },
    { threshold: ENTRANCE.threshold },
  );
  if (stage) watch.observe(stage);
  undo.push(() => watch.disconnect());

  return {
    progress,
    step: () => current,
    dispose() {
      disposed = true;
      for (const f of undo) f();
      stopEntrance?.();
      for (const animation of running.values()) animation.cancel();
      running.clear();
      /* Back to the server's state, so a motion made again (React's
         development double mount) plays from the start. */
      unsplit();
      for (const step of steps) {
        step.querySelector("[data-process-copy]")?.setAttribute("data-reveal-lines", "");
        for (const el of step.querySelectorAll<HTMLElement>("[data-reveal-line]")) {
          el.style.transform = "";
          el.style.opacity = "";
        }
      }
      for (const el of numbers) {
        const line = el.querySelector<HTMLElement>("[data-reveal-line]");
        if (line) line.style.transform = "";
      }
      for (const el of layers) el.style.opacity = "";
      if (index) index.style.pointerEvents = "";
      if (stage) stage.style.pointerEvents = "";
      if (bloom) bloom.style.opacity = "";
      mark(0);
      root.removeAttribute("data-process-current");
      watermark?.removeAttribute("data-shown");
    },
  };
}

/** What a hand does to take the page back from a travel: the scroll
 *  library hands it over at once (it stops its own), without a word. */
const HANDS = ["wheel", "touchstart", "keydown"] as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** The words go on the tide, the scene's light's curve. */
function tide(t: number): number {
  return TIDE.fn(t);
}

/** CSS px → whole pixels of the screen, away from zero (ui/raiseLines: a
 *  layer carried a fraction of a pixel lands off the grid and hops). */
function wholePixels(px: number): number {
  const ratio = window.devicePixelRatio || 1;
  return Math.ceil(px * ratio - 1e-6) / ratio;
}

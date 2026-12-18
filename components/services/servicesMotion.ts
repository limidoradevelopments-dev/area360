/**
 * ─── servicesMotion ───
 *
 * Everything the services move by that a script plays (motion.ts holds
 * its numbers): THE ENTRANCE, a row at a time as each comes onto the
 * screen, and THE PANELS, opened and closed by a press on a name. Web
 * Animations throughout, each let go once landed (AGENTS.md: idle); the
 * one layout among them, a panel's height, runs only while it opens or
 * shuts. Per frame, nothing goes through React: ServicesSection says which
 * panel is open; this moves the page there.
 */

import { LINE_ENTRANCE, REVEAL_EASE_CSS, WIPE_EASE_CSS } from "@/components/ui/motion";
import { floatCards } from "@/components/ui/floatCards";
import { raiseLines, type LineCue } from "@/components/ui/raiseLines";
import { splitLines, type SplitLines } from "@/components/ui/splitLines";
import { wipeIn } from "@/components/ui/wipeIn";

import { SERVICES_ENTRANCE, SERVICES_PANEL, SERVICES_REDUCED, SERVICES_RULES, SERVICES_SHEEN } from "./motion";

export interface ServicesMotion {
  /** Opens `next` (null: none) and shuts what was open. */
  show(next: number | null, calm: boolean): void;
  /** Plays each row's entrance as it comes onto the screen; returns what
   *  stops watching. */
  watch(calm: boolean): () => void;
  /** Everything stopped, every paragraph given its text back. */
  dispose(): void;
}

/** One row's parts and what is running on them. */
interface Row {
  readonly name: HTMLElement;
  readonly nameLine: HTMLElement | null;
  readonly panel: HTMLElement;
  readonly inner: HTMLElement;
  readonly seal: HTMLElement | null;
  readonly sheen: HTMLElement | null;
  readonly copy: HTMLElement | null;
  readonly contactLine: HTMLElement | null;
  entered: boolean;
  /** The panel's height, opening or shutting. */
  height: Animation | null;
  /** Its words fading as it shuts. */
  fade: Animation | null;
  /** Its contents' entrance, and the paragraph split for it. */
  stopContent: (() => void) | null;
}

const rise = LINE_ENTRANCE;
const rule = { seconds: SERVICES_RULES.seconds, easing: SERVICES_RULES.easing };

export function createServicesMotion(root: HTMLElement, openAtStart: number | null): ServicesMotion {
  const rows: Row[] = Array.from(root.querySelectorAll<HTMLElement>("[data-services-item]"), (item) => {
    const panel = item.querySelector<HTMLElement>("[data-services-panel]")!;
    return {
      name: item.querySelector<HTMLElement>("[data-services-name]")!,
      nameLine: item.querySelector<HTMLElement>("[data-services-word] [data-reveal-line]"),
      panel,
      inner: panel.querySelector<HTMLElement>("[data-services-panel-inner]")!,
      seal: panel.querySelector<HTMLElement>("[data-services-seal]"),
      sheen: panel.querySelector<HTMLElement>("[data-services-sheen]"),
      copy: panel.querySelector<HTMLElement>("[data-services-copy]"),
      contactLine: panel.querySelector<HTMLElement>("[data-services-contact] [data-reveal-line]"),
      entered: false,
      height: null,
      fade: null,
      stopContent: null,
    };
  });
  /* Every rule, the list's top first, in the page's order. */
  const rules = Array.from(root.querySelectorAll<HTMLElement>("[data-services-rule]"));
  let current = openAtStart;
  let disposed = false;
  const stops = new Set<() => void>();
  const keep = (stop: () => void) => {
    stops.add(stop);
    return stop;
  };

  /* ── A panel's contents: the seal floats up and catches the light, the
     paragraph's lines rise in turn and its text goes back once they have
     landed, the contact last. Laid again from the start at every opening
     (each keyframe set says where it starts). ── */
  const playContent = (row: Row, at: number, calm: boolean) => {
    row.stopContent?.();
    const fade = calm ? SERVICES_REDUCED : null;
    const m = SERVICES_PANEL;
    const parts: (() => void)[] = [];
    let split: SplitLines | null = null;
    let stopped = false;

    if (row.seal) parts.push(floatCards([{ el: row.seal, at: at + m.sealAt }], fade));
    if (row.sheen && !fade) {
      const sheen = row.sheen.animate([{ maskPosition: "100% 0" }, { maskPosition: "0% 0" }], {
        duration: SERVICES_SHEEN.seconds * 1000,
        delay: (at + SERVICES_SHEEN.at) * 1000,
        easing: SERVICES_SHEEN.easing,
      });
      parts.push(() => sheen.cancel());
    }

    const lines = () => {
      if (stopped || !row.copy) return;
      split = splitLines(row.copy);
      const cues: LineCue[] = split.lines.map((el, k) => ({ el, at: at + m.linesAt + k * m.lineStagger }));
      const contactAt = at + m.linesAt + split.lines.length * m.lineStagger + m.contactAfterLines;
      if (row.contactLine) cues.push({ el: row.contactLine, at: contactAt });
      parts.push(raiseLines(cues, rise, fade));
      /* Once every line has landed, the paragraph wraps with its box again
         (its lines are fixed blocks, right only at this width). */
      const landed = split.lines.flatMap((el) => el.getAnimations().map((animation) => animation.finished));
      Promise.all(landed).then(
        () => {
          if (!stopped) giveBack();
        },
        () => {},
      );
    };
    const giveBack = () => {
      split?.revert();
      split = null;
    };

    /* Split in the face the lines are drawn in (measured in a fallback they
       would break in the wrong places once it arrived); until then the
       paragraph waits unseen. A paragraph given back earlier is split again. */
    if (row.copy) {
      if (document.fonts.status === "loaded") lines();
      else {
        row.copy.setAttribute("data-reveal-lines", "");
        document.fonts.ready.then(lines);
      }
    } else if (row.contactLine) {
      parts.push(raiseLines([{ el: row.contactLine, at: at + m.linesAt }], rise, fade));
    }

    row.stopContent = () => {
      stopped = true;
      for (const stop of parts) stop();
      giveBack();
      row.stopContent = null;
    };
  };

  /* ── A panel's height, from wherever it stands to open or shut. Its own
     box, not its parts: what lies under it moves with it. ── */
  const slide = (row: Row, open: boolean, calm: boolean) => {
    const { panel, inner } = row;
    const whole = inner.offsetHeight;
    /* Where it stands now: moving, the animation's own height (it rules the
       stylesheet's); still, where it was before this change — the
       stylesheet already shows the new state. */
    const from = row.height ? panel.getBoundingClientRect().height : open ? 0 : whole;
    row.height?.cancel();
    row.height = null;
    row.fade?.cancel();
    row.fade = null;
    if (calm) {
      panel.removeAttribute("data-moving");
      return;
    }
    const m = SERVICES_PANEL;
    panel.setAttribute("data-moving", "");
    const height = panel.animate([{ height: `${from}px` }, { height: `${open ? whole : 0}px` }], {
      duration: (open ? m.openSeconds : m.closeSeconds) * 1000,
      easing: open ? REVEAL_EASE_CSS : WIPE_EASE_CSS,
    });
    row.height = height;
    if (!open) {
      row.fade = inner.animate([{ opacity: getComputedStyle(inner).opacity }, { opacity: 0 }], {
        duration: m.fadeSeconds * 1000,
        easing: "linear",
        fill: "forwards",
      });
    }
    height.addEventListener(
      "finish",
      () => {
        if (row.height !== height) return;
        panel.removeAttribute("data-moving");
        height.cancel();
        row.height = null;
        /* Shut: hidden by the stylesheet now, its words' fade let go. */
        row.fade?.cancel();
        row.fade = null;
      },
      { once: true },
    );
  };

  const open = (row: Row, calm: boolean) => {
    slide(row, true, calm);
    /* A row not yet seen plays its contents with its entrance. */
    if (row.entered) playContent(row, 0, calm);
  };

  const shut = (row: Row, calm: boolean) => {
    slide(row, false, calm);
  };

  /* ── A row's entrance: its name rises into its mask, an open panel's
     contents follow. Its rule keeps the rules' own pulse (watchRules). ── */
  const enter = (row: Row, at: number, calm: boolean) => {
    row.entered = true;
    const fade = calm ? SERVICES_REDUCED : null;
    if (row.nameLine) keep(raiseLines([{ el: row.nameLine, at }], rise, fade));
    if (current !== null && rows[current] === row) playContent(row, at + SERVICES_ENTRANCE.panelAfter, calm);
  };

  /* ── THE RULES, ON A PULSE: each draws out from its centre as it comes
     onto the screen, never sooner than a pitch after the one before it
     began — so those that come in together cascade top to bottom, and one
     that comes in later keeps the pulse. ── */
  const watchRules = (calm: boolean) => {
    const fade = calm ? SERVICES_REDUCED : null;
    const pitch = SERVICES_RULES.pitch * 1000;
    let last = -Infinity;
    const observer = new IntersectionObserver(
      (entries) => {
        const now = performance.now();
        const arriving = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        for (const el of arriving) {
          observer.unobserve(el);
          const start = Math.max(now, last + pitch);
          last = start;
          keep(wipeIn([{ el, at: (start - now) / 1000 }], rule, fade));
        }
      },
      { rootMargin: SERVICES_RULES.margin },
    );
    for (const el of rules) observer.observe(el);
    return () => observer.disconnect();
  };

  return {
    show(next, calm) {
      if (disposed || next === current) return;
      const was = current;
      current = next;
      if (was !== null && rows[was]) shut(rows[was], calm);
      if (next !== null && rows[next]) open(rows[next], calm);
    },

    watch(calm) {
      const observer = new IntersectionObserver(
        (entries) => {
          const arriving = entries
            .filter((entry) => entry.isIntersecting)
            .map((entry) => rows.find((row) => row.name === entry.target)!)
            .filter((row) => row && !row.entered)
            .sort((a, b) => a.name.getBoundingClientRect().top - b.name.getBoundingClientRect().top);
          arriving.forEach((row, k) => {
            observer.unobserve(row.name);
            enter(row, k * SERVICES_ENTRANCE.stagger, calm);
          });
        },
        { threshold: SERVICES_ENTRANCE.threshold },
      );
      for (const row of rows) if (!row.entered) observer.observe(row.name);
      const stopRules = watchRules(calm);
      return () => {
        observer.disconnect();
        stopRules();
      };
    },

    dispose() {
      disposed = true;
      for (const stop of stops) stop();
      stops.clear();
      for (const row of rows) {
        row.stopContent?.();
        row.height?.cancel();
        row.fade?.cancel();
        row.panel.removeAttribute("data-moving");
      }
    },
  };
}

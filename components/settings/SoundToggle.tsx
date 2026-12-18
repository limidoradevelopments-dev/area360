"use client";

import { useEffect, useRef, useState } from "react";

import { SOUND_BUTTON } from "./content";
import { SOUND } from "./motion";

/**
 * ─── SoundToggle ───
 *
 * The page's sound: "Sound" and four bars (settings.css), a pressed-or-not
 * button. NO AUDIO YET: `on` below is where it will be started and
 * stopped.
 *
 * The bars move only while it is on, each a Web Animation on its own
 * scale (motion.ts SOUND), nothing on the main thread a frame; off, each
 * settles from where it stands and is let go. Under reduced motion (when
 * asked to respect it) they stand still, higher while on.
 */
export interface SoundToggleProps {
  reduced: boolean;
}

export default function SoundToggle({ reduced }: SoundToggleProps) {
  const [on, setOn] = useState(false);
  const bars = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const each = Array.from(bars.current?.children ?? []) as HTMLElement[];
    if (reduced) {
      each.forEach((bar, k) => {
        bar.style.transform = on ? `scaleY(${SOUND.still[k]})` : "";
      });
      return;
    }
    if (!on) return;
    const loops = each.map((bar, k) =>
      bar.animate(
        [
          { transform: "scaleY(1)" },
          { transform: `scaleY(${SOUND.reach[k]})` },
          { transform: `scaleY(${SOUND.sink[k]})` },
          { transform: "scaleY(1)" },
        ],
        { duration: SOUND.periods[k] * 1000, iterations: Infinity, easing: "ease-in-out" },
      ),
    );
    return () => {
      loops.forEach((loop, k) => {
        const bar = each[k];
        const from = getComputedStyle(bar).transform;
        loop.cancel();
        /* No fill: once settled it is let go, at the stylesheet's rest. */
        bar.animate([{ transform: from }, { transform: "scaleY(1)" }], {
          duration: SOUND.settleSeconds * 1000,
          easing: SOUND.settleEase,
        });
      });
    };
  }, [on, reduced]);

  return (
    <button
      type="button"
      data-settings-sound
      aria-pressed={on}
      aria-label={SOUND_BUTTON.label}
      onClick={() => setOn((was) => !was)}
    >
      <span data-settings-sound-label aria-hidden="true">
        {SOUND_BUTTON.label}
      </span>
      <span ref={bars} data-settings-bars aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
    </button>
  );
}

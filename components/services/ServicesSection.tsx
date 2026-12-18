"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import EyeTag from "@/components/ui/EyeTag";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import ServiceName from "./ServiceName";
import ServicePanel from "./ServicePanel";
import { SERVICES, SERVICES_OPEN_AT_START, SERVICES_TAG, serviceNumber } from "./content";
import type { ServicesMotion } from "./servicesMotion";

/**
 * ─── ServicesSection ───
 *
 * What I offer, the nav's #services (the user's 1920 frame and their phone
 * frame, 2026-11-29): "WHAT I OFFER" cut out of a strip at the margin (ui/
 * EyeTag, bare: the section's heading), over a list of the services, each
 * its name billed across the page between two hairlines; the first open.
 *
 * A PRESS ON A NAME OPENS WHAT IT IS (ServicePanel: its seal, its paragraph,
 * the way to get in touch) and shuts the one that was open: one spread at
 * a time, as the frame draws it; a press on the open one shuts it. Its
 * height opens and shuts from wherever it stands (servicesMotion), so a
 * second press mid-way turns it back.
 *
 * THE HAND ON A ROW (a mouse, a pen) breaks its name's frame once: the row
 * is a button (ServiceName).
 *
 * ONE ENTRANCE, A ROW AT A TIME, once the curtain has lifted: as each row
 * comes onto the screen its name rises into its mask; the open row's seal
 * floats up and catches the light, its paragraph's lines rise in turn, its
 * contact last. THE RULES, A SEQUENCE OF THEIR OWN (2026-12-01, the user):
 * each draws out from its centre to both ends at once, the first to the
 * last a beat's sixth apart, each as it comes onto the screen. The tag
 * plays its own.
 *
 * ITS MOTION IS ITS OWN CHUNK (servicesMotion): nothing of it runs on the
 * first screen, so it is asked for once the curtain has lifted and the page
 * is idle — long before a visitor scrolls this far. A panel pressed before
 * it arrives opens at once; should it never arrive, everything stands
 * landed.
 *
 * Its seals are made on the server (Services.tsx reads the sigils at the
 * build) and handed in.
 */
export interface ServicesSectionProps {
  /** Each service's carved seal, in SERVICES' order. */
  seals: readonly ReactNode[];
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the rows and the panels' words only fade in,
   * a panel opens and shuts at once, nothing breaks under the hand and the
   * seal's light does not pass.
   */
  respectReducedMotion?: boolean;
}

/* The heading's id: the section is labelled by it. */
const HEADING_ID = "services-heading";

/* The motion's chunk is asked for once the page is idle, at the latest this
   long after the curtain lifts. */
const IDLE_TIMEOUT_MS = 2000;

export default function ServicesSection({ seals, className, respectReducedMotion = false }: ServicesSectionProps) {
  const section = useRef<HTMLElement>(null);
  const motion = useRef<ServicesMotion | null>(null);
  const { revealed } = useStageReveal();
  const [open, setOpen] = useState<number | null>(SERVICES_OPEN_AT_START);
  /* The open panel as the motion must find it when it arrives. */
  const openNow = useRef(open);

  /* Read when each motion is laid: a preference that flips later changes
     the next one, never one under way. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  /* A panel opened or shut: moved there before the stylesheet's new state
     is ever painted (once the motion is here; before, it simply is). */
  useLayoutEffect(() => {
    openNow.current = open;
    motion.current?.show(open, calmNow.current);
  }, [open]);

  /* The motion, once the curtain has lifted and the page is idle; then the
     rows' entrance as each comes onto the screen. */
  useEffect(() => {
    const root = section.current;
    if (!revealed || !root) return;
    let cancelled = false;
    let made: ServicesMotion | null = null;
    let stopWatching: (() => void) | undefined;
    const load = () => {
      import("./servicesMotion")
        .then(({ createServicesMotion }) => {
          if (cancelled) return;
          made = createServicesMotion(root, openNow.current);
          motion.current = made;
          stopWatching = made.watch(calmNow.current);
        })
        .catch(() => {
          if (!cancelled) landAll(root);
        });
    };
    /* Safari has no idle callback: a timer stands in. */
    const idles = typeof window.requestIdleCallback === "function";
    const idle = idles ? window.requestIdleCallback(load, { timeout: IDLE_TIMEOUT_MS }) : window.setTimeout(load, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      if (idles) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stopWatching?.();
      made?.dispose();
      if (motion.current === made) motion.current = null;
    };
  }, [revealed]);

  return (
    <section ref={section} id="services" aria-labelledby={HEADING_ID} data-services className={className}>
      <header data-services-head>
        <EyeTag as="h2" id={HEADING_ID} word={SERVICES_TAG.word} ready={revealed} respectReducedMotion={respectReducedMotion} />
      </header>
      <span data-services-rule data-services-rule-top data-reveal-wipe="centre" aria-hidden="true" />
      <ol data-services-list>
        {SERVICES.map((service, index) => {
          const isOpen = open === index;
          const nameId = `service-${service.slug}-name`;
          const panelId = `service-${service.slug}`;
          return (
            <li key={service.slug} data-services-item data-open={isOpen ? "" : undefined}>
              <ServiceName
                name={service.name}
                id={nameId}
                controls={panelId}
                open={isOpen}
                onPress={() => setOpen((was) => (was === index ? null : index))}
                respectReducedMotion={respectReducedMotion}
              />
              <ServicePanel
                id={panelId}
                labelledBy={nameId}
                about={service.about}
                number={serviceNumber(index)}
                seal={seals[index]}
                respectReducedMotion={respectReducedMotion}
              />
              <span data-services-rule data-reveal-wipe="centre" aria-hidden="true" />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The motion never came (its chunk failed): every part stands where its
 *  entrance would have landed it, written inline over its pre-state. */
function landAll(root: HTMLElement): void {
  for (const el of root.querySelectorAll<HTMLElement>("[data-services-word] [data-reveal-line], [data-services-contact] [data-reveal-line]")) {
    el.style.transform = "none";
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-services-rule]")) el.style.clipPath = "none";
  for (const el of root.querySelectorAll<HTMLElement>("[data-services-copy]")) el.setAttribute("data-reveal-lines", "done");
  for (const el of root.querySelectorAll<HTMLElement>("[data-services-seal]")) {
    el.style.opacity = "1";
    el.style.transform = "none";
    el.style.filter = "none";
  }
}

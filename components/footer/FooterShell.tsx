"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";
import { whenIdle } from "@/components/ui/whenIdle";

/**
 * ─── FooterShell ───
 *
 * The footer's element and its one entrance, a block at a time (entrance.ts),
 * whose code is asked for once the curtain has lifted and the page is idle.
 * Should it never come, every line stands landed. Everything in it is made
 * on the server (SiteFooter).
 */
export interface FooterShellProps {
  children: ReactNode;
  className?: string;
  respectReducedMotion?: boolean;
}

/* The entrance's chunk is asked for once the page is idle, at the latest
   this long after the curtain lifts. */
const IDLE_TIMEOUT_MS = 2000;

export default function FooterShell({ children, className, respectReducedMotion = false }: FooterShellProps) {
  const footer = useRef<HTMLElement>(null);
  const { revealed } = useStageReveal();

  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmNow = useRef(calm);
  useEffect(() => {
    calmNow.current = calm;
  }, [calm]);

  useEffect(() => {
    const root = footer.current;
    if (!revealed || !root) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    const stopIdle = whenIdle(() => {
      import("./entrance")
        .then(({ watchFooter }) => {
          if (!cancelled) stop = watchFooter(root, calmNow.current);
        })
        .catch(() => {
          if (!cancelled) root.setAttribute("data-footer-landed", "");
        });
    }, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      stopIdle();
      stop?.();
    };
  }, [revealed]);

  return (
    <footer ref={footer} data-site-footer className={className}>
      {children}
    </footer>
  );
}

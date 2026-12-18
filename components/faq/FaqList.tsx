"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import RevealLine from "@/components/ui/RevealLine";
import { stopUnfold, unfold } from "@/components/ui/unfold";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { faqNumber, type FaqItem } from "./content";
import { FAQ_PANEL } from "./motion";

/**
 * ─── FaqList ───
 *
 * Questions and their answers, in sets (the about page's two sets of six,
 * the user's frame 2026-12-17). Each question a row the list wide between
 * hairlines: its number a column in (the support voice), the question on
 * the next column (the copy), and at the margin A SMALL DOT where the frame
 * drew a star (the user's word) — amber, the site's one accent for what is
 * chosen, while its answer is open. All three on one baseline (faq.css).
 *
 * A PRESS OPENS ITS ANSWER AND SHUTS THE ONE OPEN — one at a time, as the
 * services' panels — from wherever it stands (ui/unfold); a press on the
 * open one shuts it. An h3 holding a button the row wide (the air round
 * the words is the press area), its answer a region labelled by it.
 *
 * The rows' entrance is the house's (ui/revealBlocks: each row a block):
 * its number and question rise into their masks, its rule draws out from
 * its centre, as it comes onto the screen. Without scripting every answer
 * stands open.
 */
export interface FaqListProps {
  /** The sets, in order: numbered on through all of them. */
  groups: readonly (readonly FaqItem[])[];
  /** Ids are made from it: one list a page per prefix. */
  idPrefix: string;
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, an answer opens and shuts at once.
   */
  respectReducedMotion?: boolean;
}

export default function FaqList({ groups, idPrefix, className, respectReducedMotion = false }: FaqListProps) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const shown = useRef<number | null>(null);
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;

  /* An answer opened or shut: moved there before the stylesheet's new state
     is painted. */
  useLayoutEffect(() => {
    const was = shown.current;
    shown.current = open;
    const list = root.current;
    if (!list || was === open) return;
    const panels = Array.from(list.querySelectorAll<HTMLElement>("[data-faq-answer]"));
    const move = (index: number, opening: boolean) => {
      const panel = panels[index];
      const inner = panel?.querySelector<HTMLElement>("[data-faq-answer-inner]");
      if (panel && inner) unfold(panel, inner, opening, FAQ_PANEL, calm);
    };
    if (was !== null) move(was, false);
    if (open !== null) move(open, true);
  }, [open, calm]);

  useEffect(() => {
    const list = root.current;
    return () => {
      if (list) for (const panel of list.querySelectorAll<HTMLElement>("[data-faq-answer]")) stopUnfold(panel);
    };
  }, []);

  /* Where each set's numbering begins. */
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((sum, set) => sum + set.length, 0));

  return (
    <div ref={root} data-faq className={className}>
      {groups.map((group, g) => (
        <ol key={starts[g]} data-faq-group start={starts[g] + 1}>
          {group.map((item, k) => {
            const index = starts[g] + k;
            const isOpen = open === index;
            const questionId = `${idPrefix}-q${index + 1}`;
            const answerId = `${idPrefix}-a${index + 1}`;
            return (
              <li key={questionId} data-faq-item data-open={isOpen ? "" : undefined} data-reveal-block>
                <h3 data-faq-question>
                  <button
                    type="button"
                    id={questionId}
                    data-faq-toggle
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpen((was) => (was === index ? null : index))}
                  >
                    <span data-faq-number aria-hidden="true">
                      <RevealLine>{faqNumber(index)}</RevealLine>
                    </span>
                    {/* A SENTENCE, NOT AN AUTHORED LINE: on a 320 phone a
                        question can need two lines (its column is ~210px),
                        so it wraps with its box and enters as the lines
                        the browser drew (ui/splitLines, by revealBlocks). */}
                    <span data-faq-text data-reveal-lines="">
                      {item.question}
                    </span>
                    <span data-faq-dot aria-hidden="true" />
                  </button>
                </h3>
                <div id={answerId} role="region" aria-labelledby={questionId} data-faq-answer>
                  <div data-faq-answer-inner>
                    <p>{item.answer}</p>
                  </div>
                </div>
                <span data-faq-rule data-reveal-wipe="centre" aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      ))}
    </div>
  );
}

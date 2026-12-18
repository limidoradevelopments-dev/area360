import RevealLine from "@/components/ui/RevealLine";

import AboutHeroSection from "./AboutHeroSection";
import {
  ABOUT_INTRO,
  ABOUT_MOTH_NOTE,
  ABOUT_NOTES,
  ABOUT_PORTRAIT,
  ABOUT_SCROLL,
  ABOUT_SURFACE,
  ABOUT_YEAR,
} from "./content";
import RestingMoth from "./moth/RestingMoth";

/** The h1's id: the first screen is labelled by it. */
const INTRO_ID = "about-intro";

/**
 * ─── AboutHero ───
 *
 * The about page's first screen (the user's 1920 frame, 2026-12-17;
 * about.css lays it): the moth at rest on its surface, the self-portrait,
 * "I'm Kavi…" (the page's h1) and two notes, the year, and at the foot
 * where to go next and the portrait's caption.
 *
 * The surface and the portrait are the browser's first pictures: asked for
 * at once (the surface is the first screen's ground; the portrait is the
 * closing call's own file, cached once either page has been seen).
 *
 * Server component: markup and data- hooks only; AboutHeroSection plays
 * its arrival.
 */
export default function AboutHero() {
  return (
    <AboutHeroSection labelledBy={INTRO_ID}>
      <div data-about-surface aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ABOUT_SURFACE.src} width={ABOUT_SURFACE.width} height={ABOUT_SURFACE.height} alt="" decoding="async" fetchPriority="high" />
      </div>
      <RestingMoth />
      <div data-about-hero-grid data-reveal-block>
        <figure data-about-portrait data-reveal-card>
          <span data-about-glass>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ABOUT_PORTRAIT.src}
              width={ABOUT_PORTRAIT.width}
              height={ABOUT_PORTRAIT.height}
              alt={ABOUT_PORTRAIT.alt}
              decoding="async"
              data-about-image
            />
          </span>
        </figure>
        <p data-about-year>
          <RevealLine>{ABOUT_YEAR}</RevealLine>
        </p>
        <h1 id={INTRO_ID} data-about-intro>
          {ABOUT_INTRO.map((line, k) => (
            <RevealLine key={line}>
              {line}
              {/* A space between the lines for a reader of the text. */}
              {k < ABOUT_INTRO.length - 1 ? " " : null}
            </RevealLine>
          ))}
        </h1>
        <div data-about-note="left">
          {ABOUT_NOTES.map((note) => (
            <p key={note} data-reveal-lines="">
              {note}
            </p>
          ))}
        </div>
        <div data-about-note="right">
          <p data-about-band="wide" data-reveal-lines="">
            {ABOUT_MOTH_NOTE.wide}
          </p>
          <p data-about-band="narrow" data-reveal-lines="">
            {ABOUT_MOTH_NOTE.narrow}
          </p>
        </div>
        <p data-about-scroll>
          <RevealLine>{ABOUT_SCROLL}</RevealLine>
        </p>
        <p data-about-caption aria-hidden="true">
          <RevealLine>{ABOUT_PORTRAIT.caption}</RevealLine>
        </p>
      </div>
    </AboutHeroSection>
  );
}

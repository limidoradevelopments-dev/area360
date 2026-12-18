import type { Metadata } from "next";

import { ABOUT_ENTRANCE, ABOUT_META, AboutFaq, AboutFlow, AboutHero, AboutJsonLd, AboutStatement, AboutWork } from "@/components/about";
import { SiteHeader } from "@/components/header";
import { ABOUT_LISTED, OPEN_GRAPH } from "@/components/site";
import FilmGrain from "@/components/ui/FilmGrain";

/**
 * The about page (components/about), made at the build: out/about.html,
 * the whole page for a crawler, and the payload a page turn reads
 * (ui/turning.ts: reached from the header's "About" without a reload).
 * Composition only.
 *
 * The header is the site's, its lines arriving with the page (there is no
 * curtain and no opening shot here); `main` clips with `overflow-x: clip`,
 * never hidden (it would break every sticky inside it).
 */
export const metadata: Metadata = {
  title: ABOUT_META.title,
  description: ABOUT_META.description,
  alternates: { canonical: "/about" },
  openGraph: { ...OPEN_GRAPH, url: "/about", title: ABOUT_META.title, description: ABOUT_META.description },
  /* HELD BACK (components/site ABOUT_LISTED): nothing links here and the
     sitemap leaves it out, so the page says itself not to be indexed;
     followed, so a crawler that finds it still reaches the home page. */
  ...(ABOUT_LISTED ? {} : { robots: { index: false, follow: true } }),
};

export default function AboutPage() {
  return (
    <>
      <AboutJsonLd />
      <SiteHeader entranceAt={ABOUT_ENTRANCE.header} />
      <main className="relative flex-1 w-full overflow-x-clip">
        <AboutHero />
        <AboutFlow>
          <AboutStatement />
          <AboutWork />
          <AboutFaq />
        </AboutFlow>
      </main>
      <FilmGrain />
    </>
  );
}

import type { Metadata } from "next";

import { CtaSection } from "@/components/cta";
import { SiteFooter } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { HeroSection } from "@/components/hero";
import { Preloader } from "@/components/preloader";
import { ProcessSection } from "@/components/process";
import { PromiseSection } from "@/components/promise";
import { ServicesSection } from "@/components/services";
import { SettingsDock } from "@/components/settings";
import { OPEN_GRAPH, SiteJsonLd } from "@/components/site";
import FilmGrain from "@/components/ui/FilmGrain";
import StageRevealProvider from "@/components/ui/StageReveal";
import { WorksSection } from "@/components/works";

/**
 * Page composition only: sections are imported from their feature folders
 * and stacked; no layout or copy lives here.
 *
 * The header lies over the top of the hero's frame and the settings dock
 * over its foot, both going up with it; after the hero, the reality
 * promise, then the works, then the services, then the process (a screen
 * held while its three steps go by); and outside `main`, the page's close: the
 * closing call over its portrait and the footer over the same picture's
 * foot, handed in as its children. The preloader is the curtain
 * over all of it, sharing one StageReveal with the sections, and comes LAST
 * IN THE SOURCE: the document's first words are the page's own, not the
 * curtain's. Its opening comes first in the layout (a script that keeps the
 * browser from opening the page part-way down under it:
 * preloader/opening.ts).
 *
 * `main` clips with `overflow-x: clip`, NEVER `overflow-x: hidden`: hidden
 * makes it a scroll container and silently breaks every sticky descendant.
 *
 * The home page names itself as the canonical address, shares under it and
 * carries the site's structured data (components/site).
 */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...OPEN_GRAPH, url: "/" },
};

export default function Home() {
  return (
    <StageRevealProvider>
      <SiteJsonLd />
      <SiteHeader />
      <main className="relative flex-1 w-full overflow-x-clip">
        <HeroSection />
        <PromiseSection />
        <WorksSection />
        <ServicesSection />
        <ProcessSection />
      </main>
      <CtaSection>
        <SiteFooter />
      </CtaSection>
      <SettingsDock />
      <FilmGrain overScene />
      <Preloader />
    </StageRevealProvider>
  );
}

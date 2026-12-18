import { SITE, SITE_URL } from "@/components/site/content";

import { ABOUT_META } from "./content";

/**
 * ─── AboutJsonLd ───
 *
 * The about page's structured data: an AboutPage about the site's Person,
 * pointing at the node the home page describes (components/site
 * SiteJsonLd: `/#person`, `/#website`) rather than saying it again. Its
 * questions are not marked up (FAQPage) until their answers are the
 * user's: placeholders are never told to a search engine.
 *
 * Server component: markup only.
 */
export default function AboutJsonLd() {
  const home = `${SITE_URL}/`;
  const url = `${SITE_URL}/about`;
  const graph = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${url}#page`,
    url,
    name: ABOUT_META.title,
    description: ABOUT_META.description,
    inLanguage: SITE.language,
    isPartOf: { "@id": `${home}#website` },
    mainEntity: { "@id": `${home}#person` },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}

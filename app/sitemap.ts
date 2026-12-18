import type { MetadataRoute } from "next";

import { ABOUT_LISTED, SITE_URL } from "@/components/site/content";

/**
 * sitemap.xml: the pages to index — the home page, and the about page while
 * it is listed (components/site ABOUT_LISTED: held back for the first
 * version). The works' pages are not ready: app/works/[slug].
 * Its date is the build's, the day the page last changed. Written at the
 * build (a static export).
 */
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, lastModified: new Date(), changeFrequency: "monthly", priority: 1 },
    ...(ABOUT_LISTED
      ? [{ url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.8 }]
      : []),
  ];
}

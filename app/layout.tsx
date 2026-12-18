import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "lenis/dist/lenis.css";
import "./globals.css";
import { PERSON, SITE, SITE_URL } from "@/components/site/content";
import { OPEN_GRAPH } from "@/components/site/metadata";
import PreloaderOpening from "@/components/preloader/PreloaderOpening";
import PageTurn from "@/components/ui/PageTurn";
import SmoothScroll from "@/components/ui/SmoothScroll";
import { cx } from "@/components/ui/cx";

/**
 * THE FACES, each the Latin set as woff2, each under the SIL Open Font
 * License, each its own family so it is fetched only when a text asks
 * for it (tokens.css names them in the voices):
 *
 *   Nyght Serif Light     the titles: the h1 and every section's h2
 *                         (Maksym Kobuzan)
 *   Carattere             the script word in a title (Google Fonts)
 *   Newsreader            every other word, at the two weights the site
 *                         uses, each a file with its optical-size axis
 *                         (6–72) and no other weight in it: 350, the body
 *                         (tokens.css --font-body-weight), and 500 (Medium),
 *                         the eye tag's letters alone, asked for only once
 *                         the curtain has lifted (ui/eye-tag.css). Google
 *                         Fonts cuts whole hundreds only, so the 350 is cut
 *                         here from its variable file, kept as the source
 *                         (assets/sources/fonts/newsreader, AGENTS.md
 *                         Typography); the 500 is Google's own
 *   Cormorant Garamond    the curtain's words (semibold, semibold italic)
 *                         (Google Fonts)
 *
 * ONLY THE CURTAIN'S FACE IS PRELOADED: it is the first thing drawn. Every
 * other word stands under the curtain for at least 3.2 s, asked for at the
 * first layout and in long before it lifts; a preload would race the
 * hero's shores for the first second.
 */
const cormorant = localFont({
  src: [
    { path: "../public/fonts/cormorant/CormorantGaramond-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/cormorant/CormorantGaramond-SemiBoldItalic.woff2", weight: "600", style: "italic" },
  ],
  display: "swap",
  variable: "--font-cormorant-garamond",
});

const nyght = localFont({
  src: [{ path: "../public/fonts/nyght-serif/NyghtSerif-Light.woff2", weight: "300", style: "normal" }],
  display: "swap",
  preload: false,
  variable: "--font-nyght-serif",
});

const carattere = localFont({
  src: [{ path: "../public/fonts/carattere/Carattere-Regular.woff2", weight: "400", style: "normal" }],
  display: "swap",
  preload: false,
  variable: "--font-carattere",
});

const newsreader = localFont({
  src: [
    { path: "../public/fonts/newsreader/Newsreader-350.woff2", weight: "350", style: "normal" },
    { path: "../public/fonts/newsreader/Newsreader-Medium.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
  preload: false,
  variable: "--font-newsreader-text",
});

/**
 * THE SITE AS SEARCH ENGINES AND SHARE CARDS SEE IT, from the site's
 * identity (components/site): every page's defaults, which a page narrows
 * (app/page.tsx: its canonical address and its structured data). The share
 * image and the icons are files beside this one (scripts/site-images.mjs).
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE.title, template: `%s — ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: PERSON.name, url: SITE_URL }],
  creator: PERSON.name,
  publisher: PERSON.name,
  category: "design",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: OPEN_GRAPH,
  twitter: {
    card: "summary_large_image",
    creator: PERSON.handle,
    title: SITE.share.title,
    description: SITE.share.description,
  },
  /* The contact is a link already: no number or address is a phone's to
     turn into one. */
  formatDetection: { telephone: false, address: false, email: false },
};

/**
 * `cover` lays the page under a notch and the home indicator, so
 * env(safe-area-inset-*) is real (without it every one reads 0); the
 * browser's own bars take the page's black.
 */
export const viewport: Viewport = {
  themeColor: SITE.night,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang={SITE.language}
      className={cx(cormorant.variable, nyght.variable, carattere.variable, newsreader.variable)}
    >
      <body className="min-h-dvh flex flex-col antialiased bg-night text-foreground">
        {/* Where the home page opens: first, as the document is parsed
            (preloader/opening.ts; nothing on any other page). */}
        <PreloaderOpening />
        {/* Pages turn without a reload (ui/turning.ts): the layout stays,
            the page under it is swapped beneath its veil. */}
        <SmoothScroll>
          {children}
          <PageTurn />
        </SmoothScroll>
      </body>
    </html>
  );
}

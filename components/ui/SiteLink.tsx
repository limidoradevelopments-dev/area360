"use client";

import { usePathname, useRouter } from "next/navigation";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";

import { closeVeil, isTurning } from "./turning";

/**
 * ─── SiteLink ───
 *
 * A link to a place on the site, written as the address it names wherever
 * it stands ("/about", "/#works", "/"), and drawn as what it is from the
 * page it is on:
 *
 *   ANOTHER PAGE        a page turned without a reload (ui/turning.ts): the
 *                       night drawn over this page first, then the next one
 *                       put in under it by the app's router (the next page's
 *                       own prerendered payload, out/about.txt). Still a
 *                       plain <a href> in the static HTML: a crawler, a new
 *                       tab (a modified press, a middle click), a visitor
 *                       without scripting all follow it as a link.
 *   A SECTION OF THIS   the page's own anchor ("#works"), which the page's
 *   PAGE                smooth scroll glides to (Lenis's anchors), as it
 *                       always has.
 *   THIS PAGE ITSELF    back to its top ("#top"), marked as the page it is.
 *
 * NOTHING IS FETCHED BEFORE THE HAND MEANS IT: Next would prefetch every
 * link as it comes onto the screen — the header's, over the home page's
 * first screen, while the hero compiles. Here the next page's payload is
 * asked for as the hand comes onto the link, or it is focused or touched;
 * by the press it is in.
 *
 * Anything else (a mail, another site) is a plain <a>.
 *
 * NOT NEXT'S LINK: it would do the same through the same router, and put
 * its own chunk (~6 KB gzipped: its viewport prefetching, its link status)
 * on every page's first load, the hero's included. The press is this
 * component's anyway (the veil first).
 */
export interface SiteLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  children: ReactNode;
}

export default function SiteLink({ href, children, ...rest }: SiteLinkProps) {
  const pathname = usePathname();
  const router = useRouter();
  const target = placeOf(href);

  if (!target) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  if (target.path === pathname) {
    return (
      <a href={target.hash || "#top"} aria-current={target.hash ? undefined : "page"} {...rest}>
        {children}
      </a>
    );
  }

  const intend = () => router.prefetch(href);
  const press = (event: MouseEvent<HTMLAnchorElement>) => {
    rest.onClick?.(event);
    /* A press that means a new tab or window, or a download, is the
       browser's. */
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (rest.target && rest.target !== "_self") return;
    event.preventDefault();
    if (isTurning()) return;
    closeVeil().then(() => router.push(href, { scroll: false }));
  };
  return (
    <a href={href} {...rest} onPointerEnter={intend} onFocus={intend} onTouchStart={intend} onClick={press}>
      {children}
    </a>
  );
}

/** A place on this site: its page's path and the section it names; null
 *  for anywhere else. */
function placeOf(href: string): { path: string; hash: string } | null {
  if (!href.startsWith("/") || href.startsWith("//")) return null;
  const at = href.indexOf("#");
  const path = (at < 0 ? href : href.slice(0, at)) || "/";
  return { path: path.length > 1 ? path.replace(/\/$/, "") : path, hash: at < 0 ? "" : href.slice(at) };
}

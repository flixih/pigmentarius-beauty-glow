import { useEffect } from "react";

const SITE = "https://pigmentariuspr.com";
const INDEX = "index,follow,max-image-preview:large";

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) { el = create(); document.head.appendChild(el); }
  el.setAttribute(attr, value);
}
const meta = (key: "name" | "property", k: string, v: string) =>
  setTag(`meta[${key}="${k}"]`, () => { const m = document.createElement("meta"); m.setAttribute(key, k); return m; }, "content", v);
const link = (rel: string, href: string, hreflang?: string) =>
  setTag(hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`, () => {
    const l = document.createElement("link");
    l.setAttribute("rel", rel);
    if (hreflang) l.setAttribute("hreflang", hreflang);
    return l;
  }, "href", href);
const drop = (selector: string) => document.head.querySelectorAll(selector).forEach((el) => el.remove());

/**
 * Title, description, canonical, hreflang and robots for a React route.
 * The React pages are Spanish-first with an in-page language toggle on the same URL, so each URL
 * is its own es-PR / x-default alternate (index.html ships the home page's tags; these replace them).
 * Private pages (client cards, in-salon stamp page, password reset, 404) pass { noindex: true }.
 */
export function usePageMeta(title: string, description: string, path: string, opts: { noindex?: boolean } = {}) {
  const { noindex = false } = opts;
  useEffect(() => {
    const url = `${SITE}${path}`;
    document.title = title;
    meta("name", "description", description);
    meta("name", "robots", noindex ? "noindex,nofollow" : INDEX);
    meta("property", "og:title", title);
    meta("property", "og:description", description);
    meta("property", "og:url", url);
    meta("name", "twitter:title", title);
    meta("name", "twitter:description", description);
    if (noindex) {
      drop('link[rel="canonical"], link[rel="alternate"][hreflang]');
    } else {
      link("canonical", url);
      link("alternate", url, "es-PR");
      link("alternate", url, "x-default");
    }
  }, [title, description, path, noindex]);
}

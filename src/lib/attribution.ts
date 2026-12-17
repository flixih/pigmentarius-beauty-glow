// Where a visitor came from (ad or link tags in the URL), kept in the browser for 30 days and
// sent only with a club sign-up or a booking request. No cookies, no pixels.
export type Attribution = { source: string; medium: string; campaign: string; landing: string; ref: string; at: number };

const KEY = "pig_src";
const TTL = 30 * 86400e3;
const TAGS = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid", "ref", "landing"];
const clip = (v: string | null) => (v ?? "").trim().slice(0, 100);

/** Reads the tags of a URL; null when it has none. */
export function fromUrl(search = window.location.search, path = window.location.pathname): Attribution | null {
  const p = new URLSearchParams(search);
  if (!TAGS.some((t) => p.get(t))) return null;
  const paid = !!(p.get("gclid") || p.get("fbclid"));
  const ref = clip(p.get("ref"));
  return {
    source: clip(p.get("utm_source")) || (p.get("gclid") ? "google_ads" : p.get("fbclid") ? "meta_ads" : ref ? "referral" : ""),
    medium: clip(p.get("utm_medium")) || (paid ? "cpc" : ""),
    campaign: clip(p.get("utm_campaign")),
    landing: clip(p.get("landing")) || clip(path),
    ref,
    at: Date.now(),
  };
}

/** Call once per page load: a tagged URL is saved, an untagged one leaves what is saved alone. */
export function captureAttribution() {
  try {
    const a = fromUrl();
    if (a) localStorage.setItem(KEY, JSON.stringify(a));
  } catch { /* storage blocked: nothing to keep */ }
}

/** What to send with a sign-up or booking: this URL's tags, else what was saved in the last 30 days. */
export function getAttribution(): Attribution | null {
  try {
    const now = fromUrl();
    if (now) return now;
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Attribution | null;
    if (saved && typeof saved.at === "number" && Date.now() - saved.at < TTL) return saved;
    if (saved) localStorage.removeItem(KEY);
  } catch { /* ignore */ }
  return null;
}

const CARD = "pig_card";
export const saveCardToken = (t: string) => { try { localStorage.setItem(CARD, t); } catch { /* ignore */ } };
export const getCardToken = () => { try { return localStorage.getItem(CARD) ?? ""; } catch { return ""; } };
export const clearCardToken = () => { try { localStorage.removeItem(CARD); } catch { /* ignore */ } };

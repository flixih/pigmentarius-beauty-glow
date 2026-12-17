// One scroll loop for the whole page. Components subscribe; everything runs
// inside a single requestAnimationFrame and only touches transforms.
import { useEffect } from "react";

type Frame = { y: number; vh: number; vw: number; v: number };
type Fn = (f: Frame) => void;

const subs = new Set<Fn>();
let raf = 0;
let lastY = -1;
let vel = 0;
let lastT = 0;

function tick(t: number) {
  raf = 0;
  const y = window.scrollY;
  const dt = Math.max(t - lastT, 1);
  const raw = lastY < 0 ? 0 : ((y - lastY) / dt) * 16;
  vel += (raw - vel) * 0.2;
  lastY = y; lastT = t;
  const f = { y, vh: window.innerHeight, vw: window.innerWidth, v: vel };
  subs.forEach((fn) => fn(f));
  if (Math.abs(vel) > 0.05) request();
  else vel = 0;
}
function request() { if (!raf) raf = requestAnimationFrame(tick); }

export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Run `fn` on every animation frame in which the page has scrolled or resized. */
export function useFrame(fn: Fn, deps: unknown[] = []) {
  useEffect(() => {
    subs.add(fn);
    if (subs.size === 1) {
      window.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", request);
    }
    request();
    return () => {
      subs.delete(fn);
      if (subs.size === 0) {
        window.removeEventListener("scroll", request);
        window.removeEventListener("resize", request);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Adds `.in` to every .rv / .unroll / .settle element the first time it enters the screen. */
export function useReveals(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".rv, .unroll, .settle"));
    if (reduced() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); }
    }), { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** The page takes the colour of whichever [data-theme] section sits across the middle of the screen. */
export function useSectionTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]"));
    let current = "";
    const set = (t: string) => {
      if (t === current) return;
      if (current) root.classList.remove(`t-${current}`);
      root.classList.add(`t-${t}`);
      current = t;
    };
    const pick = () => {
      const line = window.innerHeight * 0.55;
      let t = sections[0]?.dataset.theme ?? "cream";
      for (const s of sections) { if (s.getBoundingClientRect().top <= line) t = s.dataset.theme!; }
      set(t);
    };
    pick();
    let raf2 = 0;
    const on = () => { if (!raf2) raf2 = requestAnimationFrame(() => { raf2 = 0; pick(); }); };
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (current) root.classList.remove(`t-${current}`);
    };
  }, []);
}

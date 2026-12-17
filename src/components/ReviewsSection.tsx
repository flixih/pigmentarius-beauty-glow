import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, REVIEWS } from "@/lib/home-content";

const HOLD = 7000;

/** One review at a time, set large like a pull quote. */
const ReviewsSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const go = (d: number) => setI((p) => (p + d + REVIEWS.length) % REVIEWS.length);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(1), HOLD);
    return () => clearTimeout(t);
  }, [i, paused]);

  return (
    <section id="resenas" className="pb-20 md:pb-32" style={{ background: "var(--cream)" }}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5" style={{ borderBottom: "1px solid var(--line)" }}>
          <h2 className="label tnum">{es ? `${FACTS.rating} en Google · ${FACTS.reviews} reseñas` : `${FACTS.rating} on Google · ${FACTS.reviews} reviews`}</h2>
          <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="tlink text-sm">{es ? "Leerlas en Google" : "Read them on Google"}</a>
        </div>

        <div className="relative mt-10 md:mt-16"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); }}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
            if (Math.abs(dx) > 44) go(dx < 0 ? 1 : -1);
          }}>
          <div className="grid" aria-live="polite">
            {REVIEWS.map((r, n) => (
              <blockquote key={n} aria-hidden={n !== i}
                className="rev font-serif"
                data-on={n === i}
                style={{ gridArea: "1 / 1", fontSize: "clamp(1.6rem, 4.2vw, 3.6rem)", lineHeight: 1.14, letterSpacing: "-0.015em", fontStyle: "italic", fontWeight: 400, maxWidth: "22em", textWrap: "balance" }}>
                “{r[lang]}”
              </blockquote>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-5 mt-10 md:mt-14">
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} aria-label={es ? "Reseña anterior" : "Previous review"} className="rev-btn w-12 h-12 rounded-full flex items-center justify-center" style={{ boxShadow: "inset 0 0 0 1px var(--ink)" }}><ArrowLeft size={18} aria-hidden="true" /></button>
            <button type="button" onClick={() => go(1)} aria-label={es ? "Reseña siguiente" : "Next review"} className="rev-btn w-12 h-12 rounded-full flex items-center justify-center" style={{ boxShadow: "inset 0 0 0 1px var(--ink)" }}><ArrowRight size={18} aria-hidden="true" /></button>
          </div>
          <div className="flex-1 h-px relative" style={{ background: "var(--line)" }} aria-hidden="true">
            <div key={`${i}-${paused}`} className="rev-bar absolute inset-y-0 left-0" style={{ background: "var(--ink)", animationPlayState: paused ? "paused" : "running" }} />
          </div>
          <span className="tnum text-sm font-medium" style={{ color: "var(--ink-mid)" }}>{String(i + 1).padStart(2, "0")} / {String(REVIEWS.length).padStart(2, "0")}</span>
        </div>
      </div>

      <style>{`
        .rev { opacity: 0; transform: translateY(10px); filter: blur(4px); pointer-events: none; transition: opacity 260ms ease, transform 420ms var(--ease-out), filter 260ms ease; }
        .rev[data-on="true"] { opacity: 1; transform: translateY(0); filter: blur(0); pointer-events: auto; transition-delay: 120ms; }
        @keyframes rev-bar { from { width: 0; } to { width: 100%; } }
        .rev-bar { height: 1px; animation: rev-bar ${HOLD}ms linear both; }
        .rev-btn { transition: transform 140ms var(--ease-out), background-color 200ms ease, color 200ms ease; }
        .rev-btn:active { transform: scale(0.94); }
        @media (hover: hover) and (pointer: fine) { .rev-btn:hover { background: var(--ink); color: var(--cream); } }
      `}</style>
    </section>
  );
};

export default ReviewsSection;

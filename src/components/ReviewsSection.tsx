import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, REVIEWS } from "@/lib/home-content";
import { reduced } from "@/lib/motion";

const HOLD = 7000;

/** One review at a time, set large like a pull quote in a magazine. */
const ReviewsSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<number | null>(null);
  const go = (d: number) => setI((p) => (p + d + REVIEWS.length) % REVIEWS.length);

  useEffect(() => {
    if (paused || reduced()) return;
    const t = setTimeout(() => go(1), HOLD);
    return () => clearTimeout(t);
  }, [i, paused]);

  return (
    <section id="resenas" data-theme="cream" className="py-24 md:py-40"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="wrap grid grid-cols-12 gap-x-8">
        <div className="col-span-12 lg:col-span-3 mb-8 lg:mb-0">
          <p aria-hidden="true" className="font-serif c-accent select-none" style={{ fontSize: "clamp(7rem, 17vw, 16rem)", lineHeight: 0.62, fontWeight: 800, height: "0.42em" }}>“</p>
          <h2 className="label mt-6 tnum" style={{ color: "var(--fg)" }}>{es ? `${FACTS.rating} en Google` : `${FACTS.rating} on Google`}<br />{es ? `${FACTS.reviews} reseñas` : `${FACTS.reviews} reviews`}</h2>
        </div>

        <div className="col-span-12 lg:col-span-9"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); }}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
            if (Math.abs(dx) > 44) go(dx < 0 ? 1 : -1);
          }}>
          <div className="grid" aria-live="polite">
            {REVIEWS.map((r, n) => (
              <blockquote key={n} aria-hidden={n !== i} className="rev font-serif" data-on={n === i}
                style={{ gridArea: "1 / 1", fontSize: "clamp(1.7rem, 4.4vw, 4.1rem)", lineHeight: 1.1, letterSpacing: "-0.02em", fontWeight: 500, maxWidth: "21em", textWrap: "balance" }}>
                {r[lang]}
              </blockquote>
            ))}
          </div>

          <div className="flex items-center gap-5 mt-10 md:mt-16">
            <div className="flex gap-2">
              <button type="button" onClick={() => go(-1)} aria-label={es ? "Reseña anterior" : "Previous review"} className="rev-btn w-[52px] h-[52px] rounded-full flex items-center justify-center"><ArrowLeft size={19} aria-hidden="true" /></button>
              <button type="button" onClick={() => go(1)} aria-label={es ? "Reseña siguiente" : "Next review"} className="rev-btn w-[52px] h-[52px] rounded-full flex items-center justify-center"><ArrowRight size={19} aria-hidden="true" /></button>
            </div>
            <div className="flex-1 relative" style={{ height: 1.5, background: "var(--rule)" }} aria-hidden="true">
              <div key={`${i}-${paused}`} className="rev-bar absolute inset-y-0 left-0" style={{ background: "var(--accent)", animationPlayState: paused ? "paused" : "running" }} />
            </div>
            <span className="tnum text-sm font-bold">{String(i + 1).padStart(2, "0")} / {String(REVIEWS.length).padStart(2, "0")}</span>
            <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="tlink hidden-sm">{es ? "Ver en Google" : "See on Google"}</a>
          </div>
        </div>
      </div>

      <style>{`
        .rev { opacity: 0; transform: translateY(16px); filter: blur(6px); pointer-events: none; transition: opacity 260ms ease, transform 500ms var(--ease-out), filter 260ms ease; }
        .rev[data-on="true"] { opacity: 1; transform: translateY(0); filter: blur(0); pointer-events: auto; transition-delay: 140ms; }
        @keyframes rev-bar { from { width: 0; } to { width: 100%; } }
        .rev-bar { animation: rev-bar ${HOLD}ms linear both; }
        .rev-btn { box-shadow: inset 0 0 0 1.5px var(--fg); transition: transform 160ms var(--ease-out), background-color 200ms ease, color 200ms ease; }
        .rev-btn:active { transform: scale(0.93); }
        @media (hover: hover) and (pointer: fine) { .rev-btn:hover { background: var(--fg); color: var(--bg); } }
        @media (max-width: 767px) { .hidden-sm { display: none; } }
      `}</style>
    </section>
  );
};

export default ReviewsSection;

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { COVER, FACTS, salonStatus } from "@/lib/home-content";

const WORD = "PIGMENTARIUS";

/** The masthead: the salon's name set like a magazine title, always exactly as wide as the page. */
export const Masthead = ({ className = "", as: Tag = "p" }: { className?: string; as?: "p" | "div" }) => {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);

  // A hidden copy set at 100px is the ruler: whenever it or the box changes size
  // (resize, or the real font replacing the fallback) the visible word is refitted.
  useLayoutEffect(() => {
    const fit = () => {
      if (!box.current || !text.current || !ruler.current) return;
      const w = ruler.current.getBoundingClientRect().width;
      if (w > 0) text.current.style.fontSize = `${(box.current.clientWidth / w) * 100}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    if (ruler.current) ro.observe(ruler.current);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  const type = { lineHeight: 0.86, fontWeight: 500, letterSpacing: "-0.01em", whiteSpace: "nowrap" } as const;

  return (
    <div ref={box} className={className} style={{ overflow: "hidden", position: "relative" }}>
      <span ref={ruler} aria-hidden="true" className="font-serif" style={{ ...type, position: "absolute", visibility: "hidden", pointerEvents: "none", fontSize: 100, left: 0, top: 0 }}>{WORD}</span>
      <Tag aria-hidden="true" className="font-serif" style={type}>
        <span ref={text} style={{ display: "inline-block", fontSize: "12.4vw" }}>
          {WORD.split("").map((ch, i) => (
            <span key={i} className="mast-letter" style={{ ["--i" as string]: i }}>{ch}</span>
          ))}
        </span>
      </Tag>
    </div>
  );
};

const HeroSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  // The intro plays once per browser session and never under reduced motion.
  const [intro] = useState(() => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      if (sessionStorage.getItem("pig_intro")) return false;
      sessionStorage.setItem("pig_intro", "1");
      return true;
    } catch { return false; }
  });
  const [status, setStatus] = useState(() => salonStatus());

  useEffect(() => {
    const t = setInterval(() => setStatus(salonStatus()), 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section id="inicio" className={`relative ${intro ? "intro" : ""}`} style={{ background: "var(--cream)", paddingTop: "var(--nav-h)" }}>
      {intro && <div className="intro-panel" aria-hidden="true" />}

      <div className="wrap">
        <Masthead className="pt-3 md:pt-5" />

        <div className="grid grid-cols-12 gap-x-4 md:gap-x-8 lg:min-h-[calc(100svh-var(--nav-h)-13vw)]">
          {/* Cover photo */}
          <div className="col-span-12 lg:col-span-5 lg:col-start-5 lg:row-start-1 relative z-10 -mx-5 md:mx-0 mt-3 lg:-mt-[4.2vw]">
            <div className="photo cover-photo-a aspect-[4/5] lg:aspect-auto lg:h-[min(78svh,820px)]">
              <img src={COVER.main} alt={es ? "Clienta con ondas y mechas rosa hechas en Pigmentarius" : "Client with waves and pink highlights done at Pigmentarius"} fetchPriority="high" style={{ objectPosition: "50% 18%" }} />
            </div>
          </div>

          {/* Cover copy */}
          <div className="cover-copy col-span-12 lg:col-span-4 lg:col-start-1 lg:row-start-1 flex flex-col justify-end pt-7 pb-10 lg:pt-0 lg:pb-14">
            <h1 className="display" style={{ fontSize: "clamp(2.1rem, 3.6vw, 3.5rem)", lineHeight: 1.02 }}>
              {es ? <>Salón de belleza en Añasco: <em>color, cejas y láser</em></> : <>Beauty salon in Añasco: <em>color, brows and laser</em></>}
            </h1>
            <p className="prose-p mt-5" style={{ maxWidth: "38ch" }}>
              {es
                ? "Especialistas en coloración, microblading, maquillaje permanente y tratamientos capilares, en Plaza del Valle Mall."
                : "Specialists in color, microblading, permanent makeup and hair treatments, at Plaza del Valle Mall."}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-8">
              <Link to="/reservar" className="btn">{es ? "Reservar cita" : "Book appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
              <Link to="/club" className="tlink">Club Pigmentarius</Link>
            </div>
            <p className="flex items-center gap-2.5 mt-8 text-sm font-medium tnum" style={{ color: "var(--ink-mid)" }}>
              <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{ background: status.open ? "#1E8A4C" : "var(--ink-light)" }} />
              {status.text[lang]}
            </p>
          </div>

          {/* Second photo + cover lines */}
          <div className="hidden lg:flex lg:col-span-3 lg:col-start-10 lg:row-start-1 flex-col justify-between pb-14 pt-10">
            <ul className="space-y-4 text-right">
              {[
                es ? `${FACTS.rating} en Google` : `${FACTS.rating} on Google`,
                es ? `${FACTS.reviews} reseñas` : `${FACTS.reviews} reviews`,
                es ? "Más de 20 años" : "Over 20 years",
              ].map((line) => (
                <li key={line} className="font-serif tnum" style={{ fontSize: "clamp(1.25rem, 1.7vw, 1.65rem)", lineHeight: 1.1, fontStyle: "italic" }}>{line}</li>
              ))}
            </ul>
            <div className="photo cover-photo-b aspect-[3/4] w-[82%] self-end">
              <img src={COVER.side} alt={es ? "Cabello cobrizo con ondas" : "Copper hair with waves"} />
            </div>
          </div>
        </div>

        {/* Cover lines on phones and tablets */}
        <p className="lg:hidden rule py-5 text-sm font-medium tnum" style={{ color: "var(--ink-mid)" }}>
          {es
            ? `${FACTS.rating} en Google · ${FACTS.reviews} reseñas · más de 20 años`
            : `${FACTS.rating} on Google · ${FACTS.reviews} reviews · over 20 years`}
        </p>
      </div>
    </section>
  );
};

export default HeroSection;

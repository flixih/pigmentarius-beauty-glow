import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { COVER, FACTS, salonStatus } from "@/lib/home-content";
import { reduced, useFrame } from "@/lib/motion";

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
      if (w > 0) text.current.style.fontSize = `${(box.current.clientWidth / w) * 98.4}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    if (ruler.current) ro.observe(ruler.current);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  const type = { lineHeight: 0.8, fontWeight: 800, letterSpacing: "-0.025em", whiteSpace: "nowrap" } as const;

  return (
    <div ref={box} className={className} style={{ overflow: "hidden", position: "relative", paddingBottom: "0.5vw" }}>
      <span ref={ruler} aria-hidden="true" className="font-serif" style={{ ...type, position: "absolute", visibility: "hidden", pointerEvents: "none", fontSize: 100, left: 0, top: 0 }}>
        {WORD.split("").map((ch, i) => <span key={i} style={{ display: "inline-block" }}>{ch}</span>)}
      </span>
      <Tag aria-hidden="true" className="font-serif" style={type}>
        <span ref={text} style={{ display: "inline-block", fontSize: "11.6vw" }}>
          {WORD.split("").map((ch, i) => (
            <span key={i} className="mast-letter" style={{ display: "inline-block", ["--i" as string]: i }}>{ch}</span>
          ))}
        </span>
      </Tag>
    </div>
  );
};

/** A round sticker with the Google rating. It turns as the page scrolls. */
const Seal = ({ es }: { es: boolean }) => {
  const rot = useRef<SVGGElement>(null);
  useFrame(({ y }) => { if (rot.current && !reduced()) rot.current.style.transform = `rotate(${y * 0.12}deg)`; });
  const ring = es ? `${FACTS.reviews} RESEÑAS EN GOOGLE ✦ ${FACTS.reviews} RESEÑAS EN GOOGLE ✦ ` : `${FACTS.reviews} GOOGLE REVIEWS ✦ ${FACTS.reviews} GOOGLE REVIEWS ✦ `;
  return (
    <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="cover-seal block" aria-label={es ? `${FACTS.rating} estrellas en Google, ${FACTS.reviews} reseñas` : `${FACTS.rating} stars on Google, ${FACTS.reviews} reviews`}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ display: "block", overflow: "visible", transform: "rotate(-12deg)" }}>
        <circle cx="100" cy="100" r="100" fill="#FFF5EC" />
        <g ref={rot} style={{ transformOrigin: "100px 100px" }}>
          <defs><path id="seal-ring" d="M100,100 m-79,0 a79,79 0 1,1 158,0 a79,79 0 1,1 -158,0" /></defs>
          <text fill="#170D10" fontFamily="'Hanken Grotesk', sans-serif" fontWeight="700" fontSize="14.5" letterSpacing="2.2">
            <textPath href="#seal-ring" textLength="490" lengthAdjust="spacing">{ring}</textPath>
          </text>
        </g>
        <text x="100" y="118" textAnchor="middle" fill="#C2186B" fontFamily="'Bodoni Moda', Didot, serif" fontWeight="800" fontSize="62" letterSpacing="-2">{FACTS.rating}</text>
      </svg>
    </a>
  );
};

const HeroSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  // The intro plays once per browser session and never under reduced motion.
  const [intro] = useState(() => {
    try {
      if (reduced()) return false;
      if (sessionStorage.getItem("pig_intro")) return false;
      sessionStorage.setItem("pig_intro", "1");
      return true;
    } catch { return false; }
  });
  const [status, setStatus] = useState(() => salonStatus());
  const mast = useRef<HTMLDivElement>(null);
  const subject = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setStatus(salonStatus()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Depth: the name drifts down behind her while she lifts slightly.
  useFrame(({ y, vh }) => {
    if (reduced() || y > vh * 1.2) return;
    if (mast.current) mast.current.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
    if (subject.current) subject.current.style.transform = `translate3d(0, ${y * -0.06}px, 0) scale(${1 + y / vh * 0.05})`;
  });

  return (
    <section id="inicio" data-theme="teal" className={`relative overflow-hidden lg:h-[100svh] lg:min-h-[660px] ${intro ? "intro" : ""}`}
      // The cover keeps its own teal no matter what colour the page has moved on to.
      style={{ paddingTop: "var(--nav-h)", background: "#0B3138", color: "#FFF5EC", ["--bg" as string]: "#0B3138", ["--fg" as string]: "#FFF5EC", ["--fg2" as string]: "#BFD2CF", ["--accent" as string]: "#FF3D9A", ["--rule" as string]: "rgba(255,245,236,0.22)" }}>
      {intro && <div className="intro-panel" aria-hidden="true" />}

      <div className="wrap relative z-[3] lg:z-[1]">
        <div ref={mast} className="pt-1 md:pt-2 c-accent" style={{ willChange: "transform" }}><Masthead /></div>
      </div>

      {/* The client, cut out of her photo, standing in front of the name */}
      <div className="relative z-[2] -mt-[calc(12.5vw+38px)] md:-mt-[calc(12.5vw+52px)] lg:mt-0 lg:absolute lg:top-0 lg:bottom-0 lg:left-[69%] lg:-translate-x-1/2 pointer-events-none">
        <div ref={subject} className="h-full" style={{ transformOrigin: "50% 100%", willChange: "transform" }}>
          <img src={COVER.cutout} alt={es ? "Clienta con ondas largas y mechas rosa hechas en Pigmentarius" : "Client with long waves and pink highlights done at Pigmentarius"}
            fetchPriority="high" width={1000} height={1333}
            className="cover-subject block w-[112%] max-w-none -ml-[6%] h-auto lg:w-auto lg:ml-0 lg:h-full" />
        </div>
      </div>

      {/* A soft shade under the menu so it stays readable over her hair */}
      <div aria-hidden="true" className="lg:hidden absolute inset-x-0 top-0 z-[2] h-[92px] pointer-events-none" style={{ background: "linear-gradient(to bottom, #0B3138 12%, rgba(11,49,56,0))" }} />

      {/* Sticker */}
      <div className="absolute z-[4] w-[108px] md:w-[150px] lg:w-[172px] right-[4%] top-[calc(var(--nav-h)+40vw)] md:top-[calc(var(--nav-h)+34vw)] lg:top-auto lg:right-auto lg:left-[41%] lg:bottom-[19%]">
        <Seal es={es} />
      </div>

      {/* Cover copy */}
      <div className="cover-copy wrap relative z-[4] -mt-[30vw] sm:-mt-[24vw] pb-10 lg:pb-0 lg:mt-0 lg:absolute lg:inset-x-0 lg:bottom-12 pointer-events-none">
        <div className="lg:max-w-[36%] pointer-events-auto">
          <h1 className="display" style={{ fontSize: "clamp(2.2rem, 4vw, 4.2rem)", lineHeight: 0.92, textShadow: "0 2px 24px rgba(11,49,56,0.55)" }}>
            {es ? "Salón de belleza en Añasco" : "Beauty salon in Añasco"}
            <span className="script block mt-2" style={{ fontSize: "0.82em", lineHeight: 1.05 }}>{es ? "color, cejas y láser" : "color, brows and laser"}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-7">
            <Link to="/reservar" className="btn">{es ? "Reservar cita" : "Book appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
            <Link to="/club" className="tlink">Club Pigmentarius</Link>
          </div>
        </div>
      </div>

      {/* Cover lines, top right on large screens */}
      <ul className="cover-copy hidden lg:block absolute z-[4] left-[44px] top-[calc(var(--nav-h)+13.2vw)] space-y-2">
        <li className="label" style={{ color: "var(--fg)" }}>Plaza del Valle Mall · Añasco, PR</li>
        <li className="label" style={{ color: "var(--fg)" }}>{es ? "Martes a sábado · 9 AM – 5 PM" : "Tuesday to Saturday · 9 AM – 5 PM"}</li>
        <li className="label flex items-center gap-2" style={{ color: "var(--fg)" }}>
          <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{ background: status.open ? "#5BE08D" : "var(--accent)" }} />
          {status.text[lang]}
        </li>
      </ul>

      {/* Same facts as one line on phones */}
      <p className="lg:hidden wrap relative z-[4] pb-8 label flex items-center gap-2" style={{ color: "var(--fg)" }}>
        <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: status.open ? "#5BE08D" : "var(--accent)" }} />
        {status.text[lang]}
      </p>

      <style>{`
        @media (max-width: 1023px) { .cover-subject { -webkit-mask-image: linear-gradient(to bottom, #000 62%, transparent 96%); mask-image: linear-gradient(to bottom, #000 62%, transparent 96%); } }
      `}</style>
    </section>
  );
};

export default HeroSection;

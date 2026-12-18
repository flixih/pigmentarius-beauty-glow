import { useEffect, useState } from "react";
import { ArrowRight, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, WINDY, salonStatus } from "@/lib/home-content";

const HeroSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [status, setStatus] = useState(() => salonStatus());
  useEffect(() => {
    const t = setInterval(() => setStatus(salonStatus()), 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section id="inicio" className="sec-dark relative" style={{ paddingTop: "var(--nav-h)" }}>
      <div className="wrap grid grid-cols-12 gap-x-8 gap-y-10 items-center pt-8 pb-12 md:pt-14 md:pb-20">
        <div className="col-span-12 lg:col-span-7">
          <p className="kicker hero-in">{es ? "Añasco, Puerto Rico · Plaza del Valle Mall" : "Añasco, Puerto Rico · Plaza del Valle Mall"}</p>
          <h1 className="display hero-in mt-5" style={{ fontSize: "clamp(2.7rem, 6.6vw, 5.6rem)", lineHeight: 0.98, ["--d" as string]: 1 }}>
            {es ? <>Cabello y cejas en <em>manos expertas</em></> : <>Hair and brows in <em>expert hands</em></>}
          </h1>
          <p className="hero-in mt-6" style={{ color: "var(--fg2)", fontSize: "clamp(1.06rem, 1.5vw, 1.3rem)", maxWidth: "34em", ["--d" as string]: 2 }}>
            {es
              ? "Coloración, keratina, microblading y depilación láser, con más de 20 años de experiencia."
              : "Color, keratin, microblading and laser hair removal, with over 20 years of experience."}
          </p>
          <div className="hero-in flex flex-wrap gap-3 mt-9" style={{ ["--d" as string]: 3 }}>
            <Link to="/reservar" className="btn">{es ? "Reserva tu cita" : "Book your appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
            <a href="#servicios" className="btn btn-line">{es ? "Ver servicios" : "See services"}</a>
          </div>
          <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="hero-in inline-flex items-center gap-3 mt-9 min-h-[44px]" style={{ ["--d" as string]: 4 }}>
            <span className="flex gap-0.5" aria-hidden="true" style={{ color: "var(--gold)" }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={17} fill="currentColor" strokeWidth={0} />)}</span>
            <span className="tnum font-semibold text-[0.95rem]">{es ? `${FACTS.rating} en Google · ${FACTS.reviews} reseñas` : `${FACTS.rating} on Google · ${FACTS.reviews} reviews`}</span>
          </a>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <figure className="hero-in relative mx-auto w-full max-w-[400px] lg:max-w-[440px]" style={{ ["--d" as string]: 2 }}>
            <span aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 md:translate-x-4 md:translate-y-4" style={{ borderRadius: "999px 999px 8px 8px", boxShadow: "inset 0 0 0 1.5px var(--gold)" }} />
            <div className="relative overflow-hidden aspect-[4/5]" style={{ borderRadius: "999px 999px 8px 8px", background: "#090706" }}>
              <img src={WINDY.portrait} alt={es ? "Windy Arroyo, fundadora de Pigmentarius" : "Windy Arroyo, founder of Pigmentarius"} fetchPriority="high" width={800} height={1107}
                className="w-full h-full object-cover" style={{ objectPosition: "50% 22%" }} />
            </div>
            <figcaption className="relative mt-6 text-center">
              <span className="font-serif block" style={{ fontSize: "1.3rem", fontWeight: 600 }}>Windy Arroyo</span>
              <span className="kicker block mt-1">{es ? "Fundadora y estilista" : "Founder and stylist"}</span>
            </figcaption>
          </figure>
        </div>
      </div>

      {/* The three things people look for first */}
      <div style={{ borderTop: "1px solid var(--rule)" }}>
        <div className="wrap grid grid-cols-1 md:grid-cols-3 gap-y-5 gap-x-8 py-7">
          <div>
            <p className="kicker">{es ? "Hoy" : "Today"}</p>
            <p className="mt-1.5 flex items-center gap-2.5 font-medium">
              <span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: status.open ? "#58D68D" : "#B89AA6" }} />{status.text[lang]}
            </p>
          </div>
          <div>
            <p className="kicker">{es ? "Dónde" : "Where"}</p>
            <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="flex items-center min-h-[44px] font-medium underline decoration-transparent hover:decoration-current underline-offset-4 transition-colors">Plaza del Valle Mall · Añasco</a>
          </div>
          <div>
            <p className="kicker">{es ? "Llámanos" : "Call us"}</p>
            <a href={FACTS.tel} className="flex items-center min-h-[44px] font-medium tnum underline decoration-transparent hover:decoration-current underline-offset-4 transition-colors">{FACTS.phone}</a>
          </div>
        </div>
      </div>
      <div className="trellis" aria-hidden="true" />
    </section>
  );
};

export default HeroSection;

import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { SERVICES } from "@/lib/home-content";
import { CarouselArrows, SectionHead, useCarousel } from "@/components/Carousel";
import { SRCSET } from "@/lib/image-sizes";

/** Services as photo cards. Tap one and the booking form opens with that service chosen. */
const ServicesSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const c = useCarousel();

  return (
    <section id="servicios" className="sec sec-light overflow-hidden">
      <div className="wrap">
        <SectionHead kicker={es ? "Nuestros servicios" : "Our services"} title={es ? <>Lo que hacemos <em>mejor</em></> : <>What we do <em>best</em></>}>
          <div className="hidden md:block"><CarouselArrows c={c} prevLabel={es ? "Servicios anteriores" : "Previous services"} nextLabel={es ? "Más servicios" : "More services"} /></div>
        </SectionHead>

        <div ref={c.ref} className="overflow-visible">
          <div className="flex -ml-4 md:-ml-6">
            {SERVICES.map((s) => (
              <div key={s.cat} className="pl-4 md:pl-6 shrink-0 basis-[76%] sm:basis-[46%] md:basis-[33.333%] lg:basis-1/4">
                <Link to={`/reservar?cat=${s.cat}`} className="svc-card group block h-full">
                  <div className="photo aspect-[3/4]"><img src={s.img} srcSet={SRCSET[s.img]} sizes="(min-width: 1024px) 300px, (min-width: 768px) 31vw, (min-width: 640px) 44vw, 72vw" alt="" loading="lazy" decoding="async" draggable={false} /></div>
                  <h3 className="font-serif mt-4" style={{ fontSize: "1.4rem", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{s.name[lang]}</h3>
                  <p className="mt-1.5 text-[0.95rem]" style={{ color: "var(--ink-mid)" }}>{s.desc[lang]}</p>
                  <span className="svc-go inline-flex items-center gap-2 mt-3 text-[0.8rem] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--pink-dark)" }}>
                    {es ? "Reservar" : "Book"}<ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-5 mt-10">
          <Link to="/servicios" className="btn btn-line">{es ? "Ver todos los servicios" : "See all services"}</Link>
          <div className="md:hidden"><CarouselArrows c={c} prevLabel={es ? "Servicios anteriores" : "Previous services"} nextLabel={es ? "Más servicios" : "More services"} /></div>
        </div>
      </div>

      <style>{`
        .svc-card .photo img { transition: transform 700ms var(--ease-out); }
        .svc-go svg { transition: transform 260ms var(--ease-out); }
        .svc-card:active .photo img { transform: scale(0.985); }
        @media (hover: hover) and (pointer: fine) {
          .svc-card:hover .photo img { transform: scale(1.05); }
          .svc-card:hover .svc-go svg { transform: translateX(4px); }
        }
      `}</style>
    </section>
  );
};

export default ServicesSection;

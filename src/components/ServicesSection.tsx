import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { SERVICES } from "@/lib/home-content";

/** Services as a magazine index: big names in a list, the photo changes with the row. */
const ServicesSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [active, setActive] = useState(0);

  return (
    <section id="servicios" className="py-20 md:py-32" style={{ background: "var(--cream)" }}>
      <div className="wrap">
        <div className="flex items-end justify-between gap-6 mb-8 md:mb-12">
          <h2 className="display" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
            {es ? <>Lo que <em>hacemos</em></> : <>What we <em>do</em></>}
          </h2>
          <span className="hidden md:block shrink-0 mb-2"><Link to="/servicios" className="tlink">{es ? "Todos los servicios" : "All services"}</Link></span>
        </div>

        <div className="grid grid-cols-12 gap-x-8 lg:gap-x-16">
          <ul className="col-span-12 lg:col-span-7" style={{ borderBottom: "1px solid var(--line)" }}>
            {SERVICES.map((s, i) => (
              <li key={s.cat} style={{ borderTop: "1px solid var(--line)" }}>
                <Link
                  to={`/reservar?cat=${s.cat}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="svc-row group flex items-center gap-4 md:gap-6 py-4 md:py-6"
                  data-active={active === i}
                >
                  <span className="photo shrink-0 w-[64px] h-[84px] lg:hidden">
                    <img src={s.img} alt="" loading="lazy" />
                  </span>
                  <span className="flex-1 min-w-0 svc-row-text">
                    <span className="display block" style={{ fontSize: "clamp(1.45rem, 3.4vw, 2.9rem)", lineHeight: 1.05 }}>{s.name[lang]}</span>
                    <span className="block mt-1.5 text-[0.9375rem]" style={{ color: "var(--ink-mid)" }}>{s.desc[lang]}</span>
                  </span>
                  <span className="svc-row-arrow shrink-0 flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--pink)" }}>
                    <span className="hidden md:inline">{es ? "Reservar" : "Book"}</span>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop preview: one frame, photos cross-fade */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="photo sticky aspect-[4/5]" style={{ top: "calc(var(--nav-h) + 24px)" }} aria-hidden="true">
              {SERVICES.map((s, i) => (
                <img key={s.cat} src={s.img} alt="" loading="lazy" className="absolute inset-0"
                  style={{
                    opacity: active === i ? 1 : 0,
                    filter: active === i ? "blur(0)" : "blur(6px)",
                    transform: active === i ? "scale(1)" : "scale(1.03)",
                    transition: "opacity 320ms ease, filter 320ms ease, transform 600ms var(--ease-out)",
                  }} />
              ))}
            </div>
          </div>
        </div>

        <div className="md:hidden mt-8"><Link to="/servicios" className="tlink">{es ? "Todos los servicios" : "All services"}</Link></div>
      </div>

      <style>{`
        .svc-row-text { transition: transform 260ms var(--ease-out); }
        .svc-row-arrow { transition: transform 260ms var(--ease-out), opacity 200ms ease; }
        .svc-row:active .svc-row-text { transform: translateX(4px); }
        @media (hover: hover) and (pointer: fine) {
          .svc-row .svc-row-arrow { opacity: 0; transform: translateX(-8px); }
          .svc-row[data-active="true"] .svc-row-arrow, .svc-row:focus-visible .svc-row-arrow { opacity: 1; transform: translateX(0); }
          .svc-row[data-active="true"] .svc-row-text { transform: translateX(12px); }
        }
      `}</style>
    </section>
  );
};

export default ServicesSection;

import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS } from "@/lib/home-content";
import { Masthead } from "@/components/HeroSection";

const Footer = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const nav = [
    { label: es ? "Servicios" : "Services", href: "/#servicios" },
    { label: es ? "Galería" : "Gallery", href: "/#galeria" },
    { label: "Club Pigmentarius", href: "/club" },
    { label: es ? "Reseñas" : "Reviews", href: "/#resenas" },
    { label: "Windy", href: "/#nosotros" },
    { label: es ? "Tienda" : "Shop", href: "/tienda" },
  ];
  const legal: [string, string, string][] = [["/privacidad", "Privacidad", "Privacy"], ["/cookies", "Cookies", "Cookies"], ["/terminos", "Términos", "Terms"], ["/accesibilidad", "Accesibilidad", "Accessibility"]];
  const dim = "rgba(255,252,250,0.72)";

  return (
    <footer id="pie" data-theme="ink" style={{ background: "#120A0D", color: "#FFF5EC", ["--bg" as string]: "#120A0D", ["--fg" as string]: "#FFF5EC", ["--accent" as string]: "#FF3D9A" }} className="overflow-hidden relative">
      <div className="wrap pt-16 md:pt-24">
        <div className="grid grid-cols-12 gap-x-8 gap-y-10">
          <div className="col-span-12 md:col-span-5">
            <p className="script" style={{ fontSize: "clamp(1.7rem, 3.2vw, 2.7rem)", lineHeight: 1.08, maxWidth: "15em", textWrap: "balance" }}>
              {es ? "Cabello y cejas en Añasco, desde hace más de 20 años." : "Hair and brows in Añasco, for over 20 years."}
            </p>
            <Link to="/reservar" className="btn btn-hot mt-8">{es ? "Reservar cita" : "Book appointment"}</Link>
          </div>

          <nav aria-label={es ? "Pie de página" : "Footer"} className="col-span-6 md:col-span-3 md:col-start-7">
            <ul className="space-y-3">
              {nav.map((l) => (
                <li key={l.href}><a href={l.href} className="foot-link">{l.label}</a></li>
              ))}
            </ul>
          </nav>

          <div className="col-span-6 md:col-span-3 space-y-3" style={{ color: dim }}>
            <p>{FACTS.street}<br />{FACTS.city}</p>
            <p><a href={FACTS.tel} className="foot-link tnum">{FACTS.phone}</a></p>
            <p className="tnum">{es ? "Martes a sábado, 9:00 AM – 5:00 PM" : "Tuesday to Saturday, 9:00 AM – 5:00 PM"}</p>
            <p className="flex gap-5 pt-1">
              <a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="foot-link">Instagram</a>
              <a href={FACTS.facebook} target="_blank" rel="noopener noreferrer" className="foot-link">Facebook</a>
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-14 pt-6 text-sm" style={{ borderTop: "1px solid rgba(255,252,250,0.16)", color: dim }}>
          <span>© {new Date().getFullYear()} Pigmentarius Hair & Brow Salon. {es ? "Todos los derechos reservados." : "All rights reserved."}</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            {legal.map(([h, a, b]) => <a key={h} href={h} className="foot-link">{es ? a : b}</a>)}
          </nav>
        </div>
      </div>

      <div className="wrap" style={{ color: "#FF3D9A" }}>
        <Masthead as="div" className="mt-12 md:mt-16 -mb-[1.4vw]" />
      </div>

      <style>{`
        .foot-link { color: rgba(255,252,250,0.72); transition: color 200ms ease; }
        @media (hover: hover) and (pointer: fine) { .foot-link:hover { color: #fff; } }
      `}</style>
    </footer>
  );
};

export default Footer;

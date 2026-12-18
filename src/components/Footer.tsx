import { Link } from "react-router-dom";
import logo from "@/assets/logo-real.png";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS } from "@/lib/home-content";

/** `book={false}` on the booking page itself, where a second "book" button only sends her back to the same form. */
const Footer = ({ book = true }: { book?: boolean }) => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const nav = [
    { label: es ? "Servicios" : "Services", href: "/servicios" },
    { label: es ? "Galería" : "Gallery", href: "/#galeria" },
    { label: "Club Pigmentarius", href: "/club" },
    { label: es ? "Reseñas" : "Reviews", href: "/#resenas" },
    { label: es ? "Tienda" : "Shop", href: "/tienda" },
  ];
  const legal: [string, string, string][] = [["/privacidad", "Privacidad", "Privacy"], ["/cookies", "Cookies", "Cookies"], ["/terminos", "Términos", "Terms"], ["/accesibilidad", "Accesibilidad", "Accessibility"]];

  return (
    <footer id="pie" style={{ background: "var(--berry-deep)", color: "#E3CFD6" }}>
      <div className="trellis" aria-hidden="true" style={{ height: 28, backgroundSize: "28px 28px", opacity: 0.55 }} />
      <div className="wrap py-14 md:py-20 grid grid-cols-12 gap-x-8 gap-y-10">
        <div className="col-span-12 md:col-span-5">
          <img src={logo} alt="Pigmentarius Hair & Brow Salon" className="h-10 w-auto" style={{ filter: "brightness(0) invert(1)" }} />
          <p className="mt-5" style={{ maxWidth: "30ch" }}>{es ? "Cabello, cejas y láser en Añasco. Más de 20 años de experiencia." : "Hair, brows and laser in Añasco. Over 20 years of experience."}</p>
          {book && <Link to="/reservar" className="btn mt-7">{es ? "Reserva tu cita" : "Book your appointment"}</Link>}
        </div>

        <nav aria-label={es ? "Pie de página" : "Footer"} className="col-span-6 md:col-span-3">
          <h2 className="kicker" style={{ color: "var(--gold)" }}>{es ? "El salón" : "The salon"}</h2>
          <ul className="mt-4 space-y-2.5">{nav.map((l) => <li key={l.href}><a href={l.href} className="foot-link">{l.label}</a></li>)}</ul>
        </nav>

        <div className="col-span-6 md:col-span-4">
          <h2 className="kicker" style={{ color: "var(--gold)" }}>{es ? "Visítanos" : "Visit us"}</h2>
          <ul className="mt-4 space-y-2.5">
            <li>{FACTS.street}<br />{FACTS.city}</li>
            <li><a href={FACTS.tel} className="foot-link tnum">{FACTS.phone}</a></li>
            <li className="tnum">{es ? "Martes a sábado · 9:00 AM – 5:00 PM" : "Tuesday to Saturday · 9:00 AM – 5:00 PM"}</li>
            <li className="flex gap-5 pt-1">
              <a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="foot-link">Instagram</a>
              <a href={FACTS.facebook} target="_blank" rel="noopener noreferrer" className="foot-link">Facebook</a>
            </li>
          </ul>
        </div>
      </div>

      <div style={{ borderTop: "1px solid rgba(248,239,228,0.14)" }}>
        <div className="wrap py-6 flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm">
          <span>© {new Date().getFullYear()} Pigmentarius Hair & Brow Salon. {es ? "Todos los derechos reservados." : "All rights reserved."}</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">{legal.map(([h, a, b]) => <a key={h} href={h} className="foot-link">{es ? a : b}</a>)}</nav>
        </div>
      </div>

      <style>{`
        .foot-link { color: inherit; transition: color 200ms ease; }
        @media (hover: hover) and (pointer: fine) { .foot-link:hover { color: #fff; } }
      `}</style>
    </footer>
  );
};

export default Footer;

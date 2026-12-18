import { useEffect, useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS } from "@/lib/home-content";

/** Phones only: once you scroll past the cover, booking, calling and directions stay one thumb away. */
const MobileBar = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [show, setShow] = useState(false);

  useEffect(() => {
    const fn = () => {
      const nearEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 320;
      setShow(window.scrollY > window.innerHeight * 0.75 && !nearEnd);
    };
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <nav aria-label={es ? "Reservar, llamar o cómo llegar" : "Book, call or directions"} className="mbar md:hidden fixed inset-x-0 bottom-0 z-40" data-show={show} aria-hidden={!show}
      style={{ background: "var(--cream)", color: "var(--ink)", borderTop: "1px solid var(--line)", boxShadow: "0 -8px 24px -16px rgba(43,15,31,0.35)", padding: "10px 16px calc(10px + env(safe-area-inset-bottom))" }}>
      <div className="flex items-center gap-2.5">
        <Link to="/reservar" tabIndex={show ? 0 : -1} className="btn flex-1" style={{ minHeight: 48 }}>{es ? "Reservar cita" : "Book"}</Link>
        <a href={FACTS.tel} tabIndex={show ? 0 : -1} className="btn" style={{ minHeight: 48, padding: "0 16px", background: "transparent", color: "var(--ink)", boxShadow: "inset 0 0 0 1.5px var(--ink)" }}><Phone size={17} aria-hidden="true" />{es ? "Llamar" : "Call"}</a>
        <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" tabIndex={show ? 0 : -1} aria-label={es ? "Cómo llegar" : "Directions"} className="btn" style={{ minHeight: 48, padding: "0 15px", background: "transparent", color: "var(--ink)", boxShadow: "inset 0 0 0 1.5px var(--ink)" }}><MapPin size={18} aria-hidden="true" /></a>
      </div>
      <style>{`
        .mbar { transform: translateY(110%); transition: transform 220ms var(--ease-out); }
        .mbar[data-show="true"] { transform: translateY(0); transition-duration: 280ms; }
      `}</style>
    </nav>
  );
};

export default MobileBar;

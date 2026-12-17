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
    <div className="mbar md:hidden fixed inset-x-0 bottom-0 z-40" data-show={show} aria-hidden={!show}
      style={{ background: "#FFF5EC", color: "#170D10", borderTop: "1px solid #E6D5C8", padding: "10px 16px calc(10px + env(safe-area-inset-bottom))" }}>
      <div className="flex items-center gap-2.5">
        <Link to="/reservar" tabIndex={show ? 0 : -1} className="btn btn-hot flex-1" style={{ minHeight: 48 }}>{es ? "Reservar cita" : "Book"}</Link>
        <a href={FACTS.tel} tabIndex={show ? 0 : -1} className="btn" style={{ minHeight: 48, padding: "0 16px", background: "transparent", color: "#170D10", boxShadow: "inset 0 0 0 1.5px #170D10" }}><Phone size={17} aria-hidden="true" />{es ? "Llamar" : "Call"}</a>
        <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" tabIndex={show ? 0 : -1} aria-label={es ? "Cómo llegar" : "Directions"} className="btn" style={{ minHeight: 48, padding: "0 15px", background: "transparent", color: "#170D10", boxShadow: "inset 0 0 0 1.5px #170D10" }}><MapPin size={18} aria-hidden="true" /></a>
      </div>
      <style>{`
        .mbar { transform: translateY(110%); transition: transform 220ms var(--ease-out); }
        .mbar[data-show="true"] { transform: translateY(0); transition-duration: 280ms; }
      `}</style>
    </div>
  );
};

export default MobileBar;

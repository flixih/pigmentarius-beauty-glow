import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import logo from "@/assets/logo-real.png";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS } from "@/lib/home-content";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { lang, toggleLang } = useLanguage();
  const es = lang === "es";
  const loc = useLocation();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 12);
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => { setOpen(false); }, [loc.pathname, loc.hash]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const links = [
    { label: es ? "Servicios" : "Services", href: "/#servicios" },
    { label: es ? "Galería" : "Gallery", href: "/#galeria" },
    { label: "Club", href: "/club" },
    { label: "Windy", href: "/#nosotros" },
    { label: es ? "Visítanos" : "Visit", href: "/#contacto" },
  ];

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-50"
        style={{ height: "var(--nav-h)", color: "var(--fg)", background: scrolled || open ? "var(--bg)" : "transparent", borderBottom: `1px solid ${scrolled && !open ? "var(--rule)" : "transparent"}` }}>
        <div className="wrap h-full flex items-center justify-between gap-6">
          <a href="/#inicio" aria-label="Pigmentarius Hair & Brow Salon" className="shrink-0">
            <img src={logo} alt="" className="h-7 md:h-9 w-auto" style={{ filter: "brightness(0) invert(var(--inv))", transition: "filter 500ms ease" }} />
          </a>

          <div className="hidden md:flex items-center gap-7 lg:gap-9">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="nav-link text-[0.8125rem] font-bold uppercase tracking-[0.12em]">{l.label}</a>
            ))}
          </div>

          <div className="flex items-center gap-1 md:gap-4">
            <button type="button" onClick={toggleLang} aria-label={es ? "Cambiar a inglés" : "Switch to Spanish"}
              className="nav-link min-w-[44px] min-h-[44px] text-[0.8125rem] font-bold tracking-[0.12em]">
              {es ? "EN" : "ES"}
            </button>
            <span className="hidden md:block"><a href="/reservar" className="btn" style={{ minHeight: 44, padding: "0 20px" }}>{es ? "Reservar" : "Book"}</a></span>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu-sheet"
              aria-label={open ? (es ? "Cerrar menú" : "Close menu") : (es ? "Abrir menú" : "Open menu")}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2">
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Phone menu: a full paper sheet */}
      <div id="menu-sheet" className="menu-sheet md:hidden fixed inset-0 z-40 flex flex-col" data-open={open} aria-hidden={!open}
        style={{ background: "var(--bg)", color: "var(--fg)", paddingTop: "calc(var(--nav-h) + 12px)" }}>
        <ul className="wrap flex-1">
          {links.map((l, i) => (
            <li key={l.href} className="menu-item" style={{ ["--i" as string]: i, borderBottom: "1.5px solid var(--fg)" }}>
              <a href={l.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="display block py-4" style={{ fontSize: "2.7rem" }}>{l.label}</a>
            </li>
          ))}
        </ul>
        <div className="wrap pb-8 flex flex-col gap-3">
          <a href="/reservar" tabIndex={open ? 0 : -1} className="btn w-full">{es ? "Reservar cita" : "Book appointment"}</a>
          <a href={FACTS.tel} tabIndex={open ? 0 : -1} className="btn btn-line w-full tnum">{FACTS.phone}</a>
        </div>
      </div>

      <style>{`
        .nav-link { color: inherit; transition: color 200ms ease; }
        @media (hover: hover) and (pointer: fine) { .nav-link:hover { color: var(--accent); } html.t-magenta .nav-link:hover { color: #170D10; } }
        .menu-sheet { opacity: 0; visibility: hidden; transform: translateY(-8px); transition: opacity 180ms ease, transform 260ms var(--ease-out), visibility 0s linear 260ms; }
        .menu-sheet[data-open="true"] { opacity: 1; visibility: visible; transform: translateY(0); transition: opacity 220ms ease, transform 320ms var(--ease-out), visibility 0s; }
        .menu-item { opacity: 0; transform: translateY(14px); }
        .menu-sheet[data-open="true"] .menu-item { opacity: 1; transform: translateY(0); transition: opacity 320ms ease, transform 420ms var(--ease-out); transition-delay: calc(80ms + var(--i) * 40ms); }
      `}</style>
    </>
  );
};

export default Navbar;

import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";

const NotFound = () => {
  const location = useLocation();
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Página no encontrada | Pigmentarius Hair & Brow Salon", "Esta página no existe. Visita el inicio de Pigmentarius Hair & Brow Salon en Añasco.", location.pathname, { noindex: true });

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main id="main" className="sec-light flex min-h-screen items-center justify-center px-6">
      <div className="text-center">
        <p className="kicker">404</p>
        <h1 className="display mt-3" style={{ fontSize: "clamp(2.2rem, 6vw, 3.6rem)" }}>{es ? "Esta página no existe" : "Page not found"}</h1>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <a href="/" className="btn">{es ? "Ir al inicio" : "Go to home"}</a>
          <a href="/servicios" className="btn btn-line">{es ? "Ver servicios" : "See services"}</a>
        </div>
      </div>
    </main>
  );
};

export default NotFound;

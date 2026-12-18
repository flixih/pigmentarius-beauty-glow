import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import StampCard from "@/components/club/StampCard";

const TOTAL = 5;

/** The Club on the home page: a card you can actually stamp. */
const ClubSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [stamps, setStamps] = useState(2);
  const [fresh, setFresh] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const full = stamps >= TOTAL;
  const stamp = () => {
    if (full) return;
    const next = stamps + 1;
    setFresh(stamps);
    setStamps(next);
    try { navigator.vibrate?.(15); } catch { /* not supported */ }
    if (next >= TOTAL) timers.current.push(window.setTimeout(() => setFlipped(true), 650));
  };
  const reset = () => { setFlipped(false); setFresh(null); timers.current.push(window.setTimeout(() => setStamps(0), 350)); };

  const perks = es
    ? ["Un sello por cada visita", "Un regalo para tu segunda visita", "Recompensa cuando llenas la tarjeta", "Un detalle en tu mes de cumpleaños"]
    : ["A stamp for every visit", "A gift for your second visit", "A reward when you fill the card", "A treat in your birthday month"];

  return (
    <section id="club" className="sec sec-dark overflow-hidden">
      <div className="wrap grid grid-cols-12 gap-y-12 gap-x-8 lg:gap-x-16 items-center">
        <div className="settle col-span-12 lg:col-span-6">
          <p className="kicker">Club Pigmentarius</p>
          <h2 className="display h2 mt-3">{es ? <>Tu lealtad <em>tiene premio</em></> : <>Your loyalty <em>pays off</em></>}</h2>
          <p className="prose-p mt-5">{es ? "Gratis y en un minuto. La tarjeta vive en tu teléfono, sin app y sin papelitos que se pierden." : "Free and takes a minute. The card lives on your phone, no app and no paper cards to lose."}</p>
          <ul className="mt-6 space-y-3">
            {perks.map((t) => (
              <li key={t} className="flex items-start gap-3"><Check size={20} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: "var(--gold)" }} /><span>{t}</span></li>
            ))}
          </ul>
          <Link to="/club" className="btn mt-9">{es ? "Quiero ser del Club" : "Join the Club"}<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>

        <div className="settle col-span-12 lg:col-span-6" style={{ ["--d" as string]: 1 }}>
          <div className="mx-auto w-full max-w-[470px]">
            <button type="button" onClick={stamp} disabled={full} className="block w-full text-left" style={{ cursor: full ? "default" : "pointer" }}>
              <span className="sr-only">{es ? "Tarjeta de ejemplo. Toca para poner un sello." : "Sample card. Tap to add a stamp."}</span>
              <StampCard name={es ? "Princesa" : "Princess"} stamps={stamps} total={TOTAL} fresh={fresh} flipped={flipped} lang={lang} />
            </button>
            <div className="flex items-center justify-between gap-4 mt-8">
              <p className="text-[0.95rem]" style={{ color: "var(--fg2)" }} aria-live="polite">
                {full ? (es ? "Así se siente llenarla." : "That's how filling it feels.") : (es ? "Pruébala: toca la tarjeta." : "Try it: tap the card.")}
              </p>
              {full
                ? <button type="button" onClick={reset} className="tlink">{es ? "Otra vez" : "Again"}</button>
                : <button type="button" onClick={stamp} className="btn btn-line" style={{ minHeight: 46, padding: "0 20px" }}>{es ? "Poner sello" : "Add a stamp"}</button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClubSection;

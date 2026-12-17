import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import StampCard from "@/components/club/StampCard";
import Rise from "@/components/Rise";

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

  return (
    <section id="club" data-theme="magenta" className="py-24 md:py-40 overflow-hidden">
      <div className="wrap grid grid-cols-12 gap-y-14 gap-x-8 lg:gap-x-16 items-center">
        <div className="col-span-12 lg:col-span-6">
          <Rise className="display" style={{ fontSize: "clamp(3rem, 8.4vw, 8.5rem)" }}
            lines={es ? ["Cada", "visita", "cuenta."] : ["Every", "visit", "counts."]} />
          <p className="settle prose-p mt-8" style={{ fontSize: "1.125rem" }}>
            {es
              ? "En el Club Pigmentarius cada visita es un sello en tu tarjeta. Cuando la llenas, te llevas una recompensa. Si es tu primera vez, te espera un regalo para tu segunda visita."
              : "In the Pigmentarius Club every visit is a stamp on your card. Fill it and you earn a reward. If it's your first time, a gift is waiting for your second visit."}
          </p>
          <p className="settle prose-p mt-4" style={{ ["--d" as string]: 1 }}>
            {es ? "La tarjeta vive en tu teléfono. Sin app y sin papelitos que se pierden." : "The card lives on your phone. No app, and no paper cards to lose."}
          </p>
          <div className="settle mt-10" style={{ ["--d" as string]: 2 }}>
            <Link to="/club" className="btn">{es ? "Unirme al Club" : "Join the Club"}<ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <div className="mx-auto w-full max-w-[520px] lg:rotate-[-4deg]">
            <button type="button" onClick={stamp} disabled={full} className="block w-full text-left" style={{ cursor: full ? "default" : "pointer" }}
              aria-label={es ? "Tarjeta de ejemplo. Toca para poner un sello." : "Sample card. Tap to add a stamp."}>
              <StampCard name={es ? "Princesa" : "Princess"} stamps={stamps} total={TOTAL} fresh={fresh} flipped={flipped} lang={lang} />
            </button>
          </div>
          <div className="mx-auto w-full max-w-[520px] flex items-center justify-between mt-9">
            <p className="label" style={{ color: "var(--fg)" }} aria-live="polite">
              {full ? (es ? "Así se siente llenarla" : "That's how filling it feels") : (es ? "Pruébala: toca la tarjeta" : "Try it: tap the card")}
            </p>
            {full
              ? <button type="button" onClick={reset} className="tlink">{es ? "Otra vez" : "Again"}</button>
              : <button type="button" onClick={stamp} className="btn btn-line" style={{ minHeight: 46, padding: "0 20px" }}>{es ? "Poner sello" : "Add a stamp"}</button>}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClubSection;

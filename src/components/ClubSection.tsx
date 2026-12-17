import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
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

  return (
    <section id="club" className="py-20 md:py-32" style={{ background: "var(--cream)" }}>
      <div className="wrap grid grid-cols-12 gap-y-12 gap-x-8 lg:gap-x-16 items-center">
        <div className="col-span-12 lg:col-span-6">
          <h2 className="display" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
            {es ? <>Cada visita <em>cuenta</em></> : <>Every visit <em>counts</em></>}
          </h2>
          <p className="prose-p mt-6">
            {es
              ? "En el Club Pigmentarius cada visita es un sello en tu tarjeta. Cuando la llenas, te llevas una recompensa. Si es tu primera vez, te espera un regalo para tu segunda visita."
              : "In the Pigmentarius Club every visit is a stamp on your card. Fill it and you earn a reward. If it's your first time, a gift is waiting for your second visit."}
          </p>
          <p className="prose-p mt-4">
            {es ? "La tarjeta vive en tu teléfono. Sin app y sin papelitos que se pierden." : "The card lives on your phone. No app, and no paper cards to lose."}
          </p>
          <Link to="/club" className="btn mt-9">{es ? "Unirme al Club" : "Join the Club"}<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>

        <div className="col-span-12 lg:col-span-6">
          <div className="mx-auto w-full max-w-[460px]">
            <button type="button" onClick={stamp} disabled={full} className="block w-full text-left" style={{ cursor: full ? "default" : "pointer" }}
              aria-label={es ? "Tarjeta de ejemplo. Toca para poner un sello." : "Sample card. Tap to add a stamp."}>
              <StampCard name={es ? "Princesa" : "Princess"} stamps={stamps} total={TOTAL} fresh={fresh} flipped={flipped} lang={lang} />
            </button>
            <div className="flex items-center justify-between mt-7">
              <p className="text-sm font-medium" style={{ color: "var(--ink-mid)" }} aria-live="polite">
                {full
                  ? (es ? "Así se siente llenarla." : "That's how filling it feels.")
                  : (es ? "Pruébala: toca la tarjeta." : "Try it: tap the card.")}
              </p>
              {full
                ? <button type="button" onClick={reset} className="tlink">{es ? "Otra vez" : "Again"}</button>
                : <button type="button" onClick={stamp} className="btn btn-line" style={{ minHeight: 44, padding: "0 20px", fontSize: "0.875rem" }}>{es ? "Poner sello" : "Add a stamp"}</button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClubSection;

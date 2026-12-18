import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, LOOKBOOK, LOOKBOOK_ALT } from "@/lib/home-content";
import { SectionHead } from "@/components/Carousel";
import { SRCSET } from "@/lib/image-sizes";

const pad = (n: number) => String(n).padStart(2, "0");

/** The work: a plain photo grid. Tap a photo to see it full screen. */
const Lookbook = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + LOOKBOOK.length) % LOOKBOOK.length)), []);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  return (
    <section id="galeria" className="sec sec-paper">
      <div className="wrap">
        <SectionHead kicker={es ? "Galería" : "Gallery"} title={es ? <>Trabajos hechos <em>en el salón</em></> : <>Work done <em>in our salon</em></>}>
          <span className="hidden md:block mb-2 shrink-0"><a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="tlink">{es ? "Más en Instagram" : "More on Instagram"}</a></span>
        </SectionHead>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {LOOKBOOK.map((src, i) => (
            <button key={src} type="button" onClick={() => setOpen(i)} className="look-item photo settle aspect-[3/4]" style={{ ["--d" as string]: i % 4 }}
              aria-haspopup="dialog">
              <img src={src} srcSet={SRCSET[src]} sizes="(min-width: 1024px) 300px, (min-width: 768px) 31vw, 48vw" alt={`${LOOKBOOK_ALT[i][lang]}. ${es ? `Foto ${i + 1} de ${LOOKBOOK.length}` : `Photo ${i + 1} of ${LOOKBOOK.length}`}`} loading="lazy" decoding="async" />
            </button>
          ))}
        </div>

        <div className="md:hidden mt-8"><a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="tlink">{es ? "Más en Instagram" : "More on Instagram"}</a></div>
      </div>

      <Dialog.Root open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="look-overlay fixed inset-0 z-[80]" style={{ background: "rgba(20,5,13,0.96)" }} />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[81] flex items-center justify-center outline-none" style={{ color: "#F8EFE4" }}
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={(e) => {
              if (!touch.current) return;
              const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
              else if (dy > 90) setOpen(null);
            }}>
            <Dialog.Title className="sr-only">{es ? "Galería de trabajos" : "Gallery of our work"}</Dialog.Title>
            {open !== null && <img key={open} src={LOOKBOOK[open]} alt={LOOKBOOK_ALT[open][lang]} className="look-full max-w-[94vw] max-h-[80svh] object-contain" style={{ borderRadius: 6 }} />}
            <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-6" style={{ ["--fg" as string]: "#F8EFE4", ["--bg" as string]: "#2B0A1D" }}>
              <button type="button" onClick={() => step(-1)} aria-label={es ? "Anterior" : "Previous"} className="arrow"><ArrowLeft size={19} aria-hidden="true" /></button>
              <span className="tnum text-sm font-bold w-16 text-center">{open !== null ? `${pad(open + 1)} / ${pad(LOOKBOOK.length)}` : ""}</span>
              <button type="button" onClick={() => step(1)} aria-label={es ? "Siguiente" : "Next"} className="arrow"><ArrowRight size={19} aria-hidden="true" /></button>
            </div>
            <Dialog.Close aria-label={es ? "Cerrar" : "Close"} className="arrow absolute top-4 right-4" style={{ ["--fg" as string]: "#F8EFE4", ["--bg" as string]: "#2B0A1D" }}><X size={20} aria-hidden="true" /></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <style>{`
        .look-item img { transition: transform 700ms var(--ease-out); }
        @media (hover: hover) and (pointer: fine) { .look-item:hover img { transform: scale(1.05); } }
        @keyframes look-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        .look-overlay { animation: fade-in 220ms ease both; }
        .look-full { animation: look-in 300ms var(--ease-out) both; }
      `}</style>
    </section>
  );
};

export default Lookbook;

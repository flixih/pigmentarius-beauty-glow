import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LOOKBOOK } from "@/lib/home-content";

const pad = (n: number) => String(n).padStart(2, "0");

/** The work, as a strip you can throw with your thumb. Tap a photo to see it full screen. */
const Lookbook = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [ref, api] = useEmblaCarousel({ dragFree: true, align: "start", containScroll: "trimSnaps" });
  const [open, setOpen] = useState<number | null>(null);
  const [edges, setEdges] = useState({ prev: false, next: true });
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!api) return;
    const sync = () => setEdges({ prev: api.canScrollPrev(), next: api.canScrollNext() });
    sync();
    api.on("select", sync).on("scroll", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("scroll", sync).off("reInit", sync); };
  }, [api]);

  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + LOOKBOOK.length) % LOOKBOOK.length)), []);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  return (
    <section id="galeria" className="py-20 md:py-32 overflow-hidden" style={{ background: "var(--cream-alt)" }}>
      <div className="wrap flex items-end justify-between gap-6 mb-8 md:mb-12">
        <h2 className="display" style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)" }}>
          {es ? <>El trabajo <em>habla</em></> : <>The work <em>speaks</em></>}
        </h2>
        <div className="hidden md:flex gap-2 mb-2">
          {[
            { d: -1, on: edges.prev, Icon: ArrowLeft, label: es ? "Fotos anteriores" : "Previous photos" },
            { d: 1, on: edges.next, Icon: ArrowRight, label: es ? "Más fotos" : "More photos" },
          ].map(({ d, on, Icon, label }) => (
            <button key={d} type="button" aria-label={label} disabled={!on}
              onClick={() => api && (d > 0 ? api.scrollTo(Math.min(api.selectedScrollSnap() + 2, api.scrollSnapList().length - 1)) : api.scrollTo(Math.max(api.selectedScrollSnap() - 2, 0)))}
              className="look-arrow w-12 h-12 rounded-full flex items-center justify-center"
              style={{ boxShadow: "inset 0 0 0 1px var(--ink)", opacity: on ? 1 : 0.3 }}>
              <Icon size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div ref={ref} className="overflow-hidden" style={{ cursor: "grab" }}>
        <div className="flex gap-3 pl-5 md:pl-12 pr-5 md:pr-12">
          {LOOKBOOK.map((src, i) => (
            <button key={src} type="button"
              onClick={() => setOpen(i)}
              aria-label={es ? `Ver foto ${i + 1} de ${LOOKBOOK.length}` : `View photo ${i + 1} of ${LOOKBOOK.length}`}
              className="photo look-item shrink-0 relative h-[58svh] md:h-[68svh] max-h-[760px] aspect-[3/4]">
              <img src={src} alt="" loading={i < 3 ? "eager" : "lazy"} draggable={false} />
            </button>
          ))}
        </div>
      </div>

      <div className="wrap mt-6 flex items-center justify-between text-sm font-medium" style={{ color: "var(--ink-mid)" }}>
        <span className="md:hidden">{es ? "Desliza para ver más" : "Swipe to see more"}</span>
        <a href="https://www.instagram.com/pigmentariushs/" target="_blank" rel="noopener noreferrer" className="tlink ml-auto">@pigmentariushs</a>
      </div>

      <Dialog.Root open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="look-overlay fixed inset-0 z-[80]" style={{ background: "rgba(9,7,6,0.96)" }} />
          <Dialog.Content
            aria-describedby={undefined}
            className="look-dialog fixed inset-0 z-[81] flex items-center justify-center outline-none"
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={(e) => {
              if (!touch.current) return;
              const dx = e.changedTouches[0].clientX - touch.current.x;
              const dy = e.changedTouches[0].clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
              else if (dy > 90) setOpen(null);
            }}>
            <Dialog.Title className="sr-only">{es ? "Galería de trabajos" : "Gallery of our work"}</Dialog.Title>
            {open !== null && (
              <img key={open} src={LOOKBOOK[open]} alt={es ? `Trabajo ${open + 1}` : `Work ${open + 1}`}
                className="look-full max-w-[94vw] max-h-[82svh] object-contain" style={{ borderRadius: 2 }} />
            )}
            <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-6" style={{ color: "var(--cream)" }}>
              <button type="button" onClick={() => step(-1)} aria-label={es ? "Anterior" : "Previous"} className="w-12 h-12 flex items-center justify-center rounded-full" style={{ boxShadow: "inset 0 0 0 1px rgba(255,252,250,0.4)" }}><ArrowLeft size={18} /></button>
              <span className="tnum text-sm font-medium w-16 text-center">{open !== null ? `${pad(open + 1)} / ${pad(LOOKBOOK.length)}` : ""}</span>
              <button type="button" onClick={() => step(1)} aria-label={es ? "Siguiente" : "Next"} className="w-12 h-12 flex items-center justify-center rounded-full" style={{ boxShadow: "inset 0 0 0 1px rgba(255,252,250,0.4)" }}><ArrowRight size={18} /></button>
            </div>
            <Dialog.Close aria-label={es ? "Cerrar" : "Close"} className="absolute top-4 right-4 w-12 h-12 flex items-center justify-center rounded-full" style={{ color: "var(--cream)", boxShadow: "inset 0 0 0 1px rgba(255,252,250,0.4)" }}>
              <X size={20} />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <style>{`
        .look-item img { transition: transform 600ms var(--ease-out); }
        .look-item:active img { transform: scale(0.985); }
        .look-arrow { transition: transform 140ms var(--ease-out), background-color 200ms ease, color 200ms ease; }
        .look-arrow:active { transform: scale(0.94); }
        @media (hover: hover) and (pointer: fine) {
          .look-item:hover img { transform: scale(1.03); }
          .look-arrow:not(:disabled):hover { background: var(--ink); color: var(--cream); }
        }
        @keyframes look-in { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
        .look-overlay { animation: fade-in 220ms ease both; }
        .look-full { animation: look-in 280ms var(--ease-out) both; }
      `}</style>
    </section>
  );
};

export default Lookbook;

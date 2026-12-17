import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { LOOKBOOK } from "@/lib/home-content";
import { reduced, useFrame } from "@/lib/motion";
import Rise from "@/components/Rise";

const pad = (n: number) => String(n).padStart(2, "0");
// Photos hang at different heights, like prints pinned along a wall.
const HANG = [
  { h: 78, at: "flex-end" }, { h: 56, at: "flex-start" }, { h: 68, at: "center" },
  { h: 50, at: "flex-end" }, { h: 74, at: "flex-start" }, { h: 60, at: "center" },
];

/**
 * The work. On a computer the section pins and your scrolling walks you sideways along the wall.
 * On a phone it is a strip you swipe.
 */
const Lookbook = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const dist = useRef(0);
  const [pinned, setPinned] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    const measure = () => {
      const on = mq.matches && !reduced();
      setPinned(on);
      if (!section.current || !track.current) return;
      if (!on) { section.current.style.height = ""; track.current.style.transform = ""; dist.current = 0; return; }
      dist.current = Math.max(track.current.scrollWidth - window.innerWidth, 0);
      section.current.style.height = `${window.innerHeight + dist.current}px`;
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener("resize", measure);
    mq.addEventListener("change", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); mq.removeEventListener("change", measure); };
  }, []);

  useFrame(() => {
    if (!dist.current || !section.current || !track.current) return;
    const p = Math.min(Math.max(-section.current.getBoundingClientRect().top / dist.current, 0), 1);
    track.current.style.transform = `translate3d(${(-p * dist.current).toFixed(1)}px, 0, 0)`;
    if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
  });

  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + LOOKBOOK.length) % LOOKBOOK.length)), []);
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  return (
    <section ref={section} id="galeria" data-theme="ink" className="relative">
      <div className={pinned ? "sticky top-0 h-[100svh] overflow-hidden flex items-center" : "py-20 overflow-hidden"}>
        <div ref={track} className={pinned ? "flex items-stretch h-[84svh] gap-[2.6vw] pl-[44px] pr-[6vw]" : "look-strip flex items-stretch gap-3 overflow-x-auto no-scroll"} style={{ willChange: pinned ? "transform" : undefined }}>
          {/* Title panel */}
          <div className={pinned ? "shrink-0 w-[44vw] flex flex-col justify-center" : "shrink-0 w-[78vw] max-w-[520px] flex flex-col justify-end pb-2 pl-5 md:pl-[44px] snap-start"}>
            <Rise className="display" style={{ fontSize: pinned ? "clamp(4rem, 9.6vw, 10rem)" : "clamp(3rem, 15vw, 5rem)" }}
              lines={es ? ["El trabajo", <>habla<span className="c-accent">.</span></>] : ["The work", <>speaks<span className="c-accent">.</span></>]} />
            <p className="settle prose-p mt-6" style={{ maxWidth: "30ch" }}>
              {es ? "Color, cortes y cejas hechos en nuestro salón de Añasco. Ninguna foto es de catálogo." : "Color, cuts and brows done in our Añasco salon. No stock photos."}
            </p>
            <p className="settle label mt-8 flex items-center gap-3" style={{ ["--d" as string]: 2 }}>
              {pinned ? (es ? "Sigue bajando" : "Keep scrolling") : (es ? "Desliza" : "Swipe")}<ArrowRight size={16} aria-hidden="true" />
            </p>
          </div>

          {LOOKBOOK.map((src, i) => {
            const hang = HANG[i % HANG.length];
            return (
              <button key={src} type="button" onClick={() => setOpen(i)}
                aria-label={es ? `Ver foto ${i + 1} de ${LOOKBOOK.length}` : `View photo ${i + 1} of ${LOOKBOOK.length}`}
                className="look-item photo shrink-0 relative snap-start"
                style={pinned ? { height: `${hang.h}svh`, aspectRatio: i >= 10 ? "1 / 1" : "3 / 4", alignSelf: hang.at } : { height: "62svh", aspectRatio: i >= 10 ? "1 / 1" : "3 / 4" }}>
                <img src={src} alt="" loading={i < 2 ? "eager" : "lazy"} draggable={false} />
                <span className="absolute left-3 bottom-2 tnum text-xs font-bold" style={{ color: "#FFF5EC", mixBlendMode: "difference" }}>{pad(i + 1)}</span>
              </button>
            );
          })}

          {/* Last panel */}
          <div className={pinned ? "shrink-0 w-[34vw] flex flex-col justify-center pl-[3vw]" : "shrink-0 w-[78vw] max-w-[520px] flex flex-col justify-center pl-4 pr-5 snap-start"}>
            <p className="display" style={{ fontSize: pinned ? "clamp(2.5rem, 4.6vw, 5rem)" : "2.6rem" }}>{es ? "¿Te ves aquí?" : "See yourself here?"}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-8">
              <Link to="/reservar" className="btn">{es ? "Reservar cita" : "Book appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
              <a href="https://www.instagram.com/pigmentariushs/" target="_blank" rel="noopener noreferrer" className="tlink">@pigmentariushs</a>
            </div>
          </div>
        </div>

        {pinned && (
          <div className="absolute left-[44px] right-[44px] bottom-7 h-px" style={{ background: "var(--rule)" }} aria-hidden="true">
            <div ref={bar} className="h-full origin-left" style={{ background: "var(--accent)", transform: "scaleX(0)", height: 2, marginTop: -0.5 }} />
          </div>
        )}
      </div>

      <Dialog.Root open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="look-overlay fixed inset-0 z-[80]" style={{ background: "rgba(9,7,6,0.97)" }} />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[81] flex items-center justify-center outline-none" style={{ color: "#FFF5EC" }}
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={(e) => {
              if (!touch.current) return;
              const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
              else if (dy > 90) setOpen(null);
            }}>
            <Dialog.Title className="sr-only">{es ? "Galería de trabajos" : "Gallery of our work"}</Dialog.Title>
            {open !== null && <img key={open} src={LOOKBOOK[open]} alt={es ? `Trabajo ${open + 1}` : `Work ${open + 1}`} className="look-full max-w-[94vw] max-h-[82svh] object-contain" style={{ borderRadius: 2 }} />}
            <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-6">
              <button type="button" onClick={() => step(-1)} aria-label={es ? "Anterior" : "Previous"} className="look-ctl w-12 h-12 flex items-center justify-center rounded-full"><ArrowLeft size={18} /></button>
              <span className="tnum text-sm font-bold w-16 text-center">{open !== null ? `${pad(open + 1)} / ${pad(LOOKBOOK.length)}` : ""}</span>
              <button type="button" onClick={() => step(1)} aria-label={es ? "Siguiente" : "Next"} className="look-ctl w-12 h-12 flex items-center justify-center rounded-full"><ArrowRight size={18} /></button>
            </div>
            <Dialog.Close aria-label={es ? "Cerrar" : "Close"} className="look-ctl absolute top-4 right-4 w-12 h-12 flex items-center justify-center rounded-full"><X size={20} /></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <style>{`
        .look-strip { scroll-snap-type: x proximity; }
        .look-item img { transition: transform 900ms var(--ease-out); }
        .look-item:active img { transform: scale(0.985); }
        .look-ctl { box-shadow: inset 0 0 0 1.5px rgba(255,245,236,0.45); transition: transform 160ms var(--ease-out), background-color 200ms ease, color 200ms ease; }
        .look-ctl:active { transform: scale(0.93); }
        @media (hover: hover) and (pointer: fine) {
          .look-item:hover img { transform: scale(1.05); }
          .look-ctl:hover { background: #FFF5EC; color: #170D10; }
        }
        @keyframes look-in { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
        .look-overlay { animation: fade-in 240ms ease both; }
        .look-full { animation: look-in 320ms var(--ease-out) both; }
      `}</style>
    </section>
  );
};

export default Lookbook;

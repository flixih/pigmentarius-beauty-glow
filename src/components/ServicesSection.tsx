import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { SERVICES } from "@/lib/home-content";
import { reduced } from "@/lib/motion";
import Rise from "@/components/Rise";

/**
 * Services as a list of big names. With a mouse, the photo of the service you point at
 * floats next to the cursor and the other rows step back. On a phone each row has its photo.
 */
const ServicesSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const float = useRef<HTMLDivElement>(null);

  // The floating photo chases the pointer on a spring and leans into the movement.
  // The pointer is tracked on the whole window, so it is already in the right place
  // when a row slides under a mouse that is standing still.
  const run = useRef<(() => void) | null>(null);
  useEffect(() => {
    const f = float.current;
    if (!f || reduced() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const cur = { x: -999, y: 0, vx: 0, vy: 0, r: 0 };
    const target = { x: 0, y: 0 };
    let raf = 0, last = 0, seen = false;
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.032); last = t;
      const k = 120, d = 18;
      cur.vx += (k * (target.x - cur.x) - d * cur.vx) * dt; cur.x += cur.vx * dt;
      cur.vy += (k * (target.y - cur.y) - d * cur.vy) * dt; cur.y += cur.vy * dt;
      cur.r += (Math.max(-9, Math.min(9, cur.vx * 0.012)) - cur.r) * 0.12;
      f.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0) rotate(${cur.r.toFixed(2)}deg)`;
      raf = on.current ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      // keep the photo on screen: to the right of the pointer, or to the left near the right edge
      const right = e.clientX + 28 + 300 < window.innerWidth - 16;
      target.x = right ? e.clientX + 28 : e.clientX - 328;
      target.y = Math.max(86, Math.min(e.clientY - 210, window.innerHeight - 406));
      if (!seen) { seen = true; cur.x = target.x; cur.y = target.y; }
    };
    run.current = () => {
      if (raf) return;
      if (cur.x === -999) { cur.x = target.x; cur.y = target.y; }
      last = performance.now(); raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); run.current = null; };
  }, []);
  const on = useRef(false);
  useEffect(() => { on.current = active !== null; if (active !== null) run.current?.(); }, [active]);

  return (
    <section id="servicios" data-theme="cream" className="pt-24 md:pt-40 pb-20 md:pb-36">
      <div className="wrap">
        <div className="flex items-end justify-between gap-8 mb-10 md:mb-16">
          <Rise className="display" style={{ fontSize: "clamp(3rem, 10.5vw, 10rem)" }}
            lines={es ? ["Lo que", <>hacemos<span className="c-accent">.</span></>] : ["What", <>we do<span className="c-accent">.</span></>]} />
          <p className="settle hidden md:block prose-p text-right mb-3" style={{ maxWidth: "26ch" }}>
            {es ? "Elige un servicio y te llevamos directo a reservarlo." : "Pick a service and we take you straight to booking it."}
          </p>
        </div>

        <ul ref={list} className="svc-list" onPointerLeave={() => setActive(null)} data-hovering={active !== null} style={{ borderBottom: "1.5px solid var(--fg)" }}>
          {SERVICES.map((s, i) => (
            <li key={s.cat} style={{ borderTop: "1.5px solid var(--fg)" }}>
              <Link to={`/reservar?cat=${s.cat}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                className="svc-row flex items-center gap-4 md:gap-8 py-4 md:py-5" data-active={active === i}>
                <span className="photo shrink-0 w-[62px] h-[82px] lg:hidden"><img src={s.img} alt="" loading="lazy" /></span>
                <span className="svc-name display flex-1 min-w-0" style={{ fontSize: "clamp(1.45rem, 4.7vw, 4.6rem)", lineHeight: 0.98 }}>{s.name[lang]}</span>
                <span className="hidden md:block text-[0.9375rem] text-right" style={{ color: "var(--fg2)", maxWidth: "24ch" }}>{s.desc[lang]}</span>
                <span className="svc-arrow shrink-0"><ArrowUpRight size={30} strokeWidth={1.6} aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8 md:mt-10"><Link to="/servicios" className="tlink">{es ? "Ver todos los servicios" : "See all services"}</Link></div>
      </div>

      {/* The photo that follows the pointer */}
      <div ref={float} aria-hidden="true" className="svc-float hidden lg:block fixed left-0 top-0 z-[60] pointer-events-none" data-on={active !== null}>
        <div className="svc-float-in photo w-[300px] h-[390px]" style={{ boxShadow: "0 30px 60px -20px rgba(23,13,16,0.5)" }}>
          {SERVICES.map((s, i) => (
            <img key={s.cat} src={s.img} alt="" loading="lazy" className="absolute inset-0"
              style={{ opacity: active === i ? 1 : 0, transform: active === i ? "scale(1)" : "scale(1.12)", transition: "opacity 260ms ease, transform 700ms var(--ease-out)" }} />
          ))}
        </div>
      </div>

      <style>{`
        .svc-name, .svc-arrow, .svc-row { transition: transform 420ms var(--ease-out), opacity 280ms ease, color 280ms ease; }
        .svc-row:active .svc-name { transform: translateX(6px); }
        .svc-float-in { position: relative; clip-path: inset(50% 50% 50% 50%); transition: clip-path 380ms var(--ease-out); }
        .svc-float[data-on="true"] .svc-float-in { clip-path: inset(0 0 0 0); transition-duration: 520ms; }
        @media (hover: hover) and (pointer: fine) {
          .svc-arrow { opacity: 0; transform: translate(-14px, 14px); }
          .svc-list[data-hovering="true"] .svc-row { opacity: 0.28; }
          .svc-list[data-hovering="true"] .svc-row[data-active="true"] { opacity: 1; color: var(--accent); }
          .svc-row[data-active="true"] .svc-name { transform: translateX(18px); }
          .svc-row[data-active="true"] .svc-arrow { opacity: 1; transform: translate(0, 0); }
        }
      `}</style>
    </section>
  );
};

export default ServicesSection;

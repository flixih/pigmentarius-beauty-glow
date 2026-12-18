import { useEffect, useRef, type CSSProperties } from "react";

type Props = {
  name: string;
  stamps: number;
  total: number;
  flipped?: boolean;
  lang?: "es" | "en";
  /** Text on the back of the card when it is full. */
  reward?: string;
  /** Heading on the back; defaults to "card complete". */
  backTitle?: string;
  /** Index of the stamp that was just added, so only that one animates. */
  fresh?: number | null;
  className?: string;
};

// Each stamp sits a little crooked, like one pressed by hand.
const TILT = [-9, 6, -4, 11, -7, 5, -11, 8, -3, 9];

const Stamp = ({ on, fresh, i }: { on: boolean; fresh: boolean; i: number }) => (
  <span className="sc-slot" data-on={on} data-fresh={fresh}>
    {on && (
      <span className="sc-ink" style={{ ["--r" as string]: `${TILT[i % TILT.length]}deg` }}>
        <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
          <defs>
            <filter id={`sc-rough-${i}`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={i + 3} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
            </filter>
          </defs>
          <g filter={`url(#sc-rough-${i})`}>
            <circle cx="24" cy="24" r="21" fill="#D6337F" />
            <circle cx="24" cy="24" r="17.2" fill="none" stroke="#FFFCFA" strokeWidth="0.8" opacity="0.85" />
            <text x="24.5" y="32" textAnchor="middle" fontFamily="'Fraunces Stamp', 'Fraunces', Georgia, serif" fontStyle="italic" fontWeight="500" fontSize="23" fill="#FFFCFA">P</text>
          </g>
        </svg>
      </span>
    )}
    {fresh && <span className="sc-ring" aria-hidden="true" />}
  </span>
);

/**
 * The Club card. Tilts toward the pointer (or a dragging finger) with a spring,
 * a sheen follows the tilt, stamps press in, and it flips when it is full.
 */
const StampCard = ({ name, stamps, total, flipped = false, lang = "es", reward, backTitle, fresh = null, className = "" }: Props) => {
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const flipRef = useRef(flipped);
  flipRef.current = flipped;
  const es = lang === "es";

  useEffect(() => {
    const el = wrap.current, c = card.current;
    if (!el || !c) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cur = { rx: 0, ry: 0, vx: 0, vy: 0, flip: flipRef.current ? 180 : 0, vf: 0 };
    const target = { rx: 0, ry: 0 };
    let raf = 0, last = performance.now(), running = false;

    const paint = () => {
      c.style.transform = `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${(cur.ry + cur.flip).toFixed(2)}deg)`;
      c.style.setProperty("--sx", `${50 + cur.ry * 4}%`);
      c.style.setProperty("--sy", `${50 - cur.rx * 4}%`);
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032); last = now;
      const k = 130, d = 15; // spring stiffness / damping
      cur.vx += (k * (target.rx - cur.rx) - d * cur.vx) * dt; cur.rx += cur.vx * dt;
      cur.vy += (k * (target.ry - cur.ry) - d * cur.vy) * dt; cur.ry += cur.vy * dt;
      const tf = flipRef.current ? 180 : 0;
      cur.vf += (90 * (tf - cur.flip) - 16 * cur.vf) * dt; cur.flip += cur.vf * dt;
      paint();
      const still = Math.abs(target.rx - cur.rx) < 0.02 && Math.abs(target.ry - cur.ry) < 0.02 && Math.abs(tf - cur.flip) < 0.05
        && Math.abs(cur.vx) < 0.02 && Math.abs(cur.vy) < 0.02 && Math.abs(cur.vf) < 0.05;
      if (still) { running = false; return; }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); } };
    (el as HTMLDivElement & { __kick?: () => void }).__kick = kick;

    if (reduce) { cur.flip = flipRef.current ? 180 : 0; paint(); }
    const move = (e: PointerEvent) => {
      if (reduce) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      target.ry = Math.max(-1, Math.min(1, px * 2)) * 10;
      target.rx = Math.max(-1, Math.min(1, py * 2)) * -8;
      kick();
    };
    const leave = () => { target.rx = 0; target.ry = 0; kick(); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerup", leave);
    el.addEventListener("pointercancel", leave);
    paint();
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerup", leave);
      el.removeEventListener("pointercancel", leave);
    };
  }, []);

  // Start the spring when the card is asked to flip, or snap when motion is reduced.
  useEffect(() => {
    const el = wrap.current as (HTMLDivElement & { __kick?: () => void }) | null;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches && card.current) {
      card.current.style.transform = `rotateY(${flipped ? 180 : 0}deg)`;
    } else el.__kick?.();
  }, [flipped]);

  const face: CSSProperties = { position: "absolute", inset: 0, borderRadius: 18, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", overflow: "hidden" };

  return (
    <div ref={wrap} className={`sc-wrap ${className}`} style={{ perspective: 1100, touchAction: "pan-y" }}>
      <div ref={card} className="sc-card" style={{ position: "relative", width: "100%", aspectRatio: "1.586 / 1", transformStyle: "preserve-3d", willChange: "transform" }}>
        {/* front */}
        <div className="sc-face" style={{ ...face, background: "#FFFAF5", color: "#2B0F1F" }}>
          <div className="sc-grain" aria-hidden="true" />
          <div className="relative h-full flex flex-col justify-between" style={{ padding: "7% 7.5% 6.5%" }}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-serif" style={{ fontSize: "clamp(1.05rem, 5.2cqw, 1.6rem)", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1 }}>
                Pigmentarius <em style={{ fontWeight: 400, color: "#D6337F" }}>Club</em>
              </p>
              <p className="truncate" style={{ fontSize: "clamp(0.75rem, 3.2cqw, 0.95rem)", fontWeight: 600, letterSpacing: "0.04em", opacity: 0.9 }}>{name}</p>
            </div>
            <div className="flex items-center justify-between" role="img" aria-label={es ? `${stamps} de ${total} sellos` : `${stamps} of ${total} stamps`}>
              {Array.from({ length: total }, (_, i) => <Stamp key={i} i={i} on={i < stamps} fresh={fresh === i} />)}
            </div>
            <div className="flex items-end justify-between gap-3" style={{ fontSize: "clamp(0.7rem, 3cqw, 0.875rem)" }}>
              <p className="tnum" style={{ fontWeight: 600 }}>{es ? `Llevas ${stamps} de ${total}` : `${stamps} of ${total} stamps`}</p>
              <p style={{ opacity: 0.7, letterSpacing: "0.1em", textTransform: "uppercase", fontSize: "0.82em" }}>Añasco, PR</p>
            </div>
          </div>
          <div className="sc-sheen" aria-hidden="true" />
        </div>
        {/* back */}
        <div className="sc-face" style={{ ...face, transform: "rotateY(180deg)", background: "#D6337F", color: "#fff" }}>
          <div className="sc-grain" aria-hidden="true" />
          <div className="relative h-full flex flex-col items-center justify-center text-center" style={{ padding: "8%" }}>
            <p className="font-serif" style={{ fontSize: "clamp(1.5rem, 9cqw, 2.9rem)", fontWeight: 600, fontStyle: "italic", letterSpacing: "-0.02em", lineHeight: 1 }}>{backTitle ?? (es ? "¡Tarjeta llena!" : "Card complete!")}</p>
            <p className="mt-3" style={{ fontSize: "clamp(0.8rem, 3.6cqw, 1.05rem)", fontWeight: 500, maxWidth: "24ch" }}>{reward ?? (es ? "Tu recompensa te espera en el salón." : "Your reward is waiting at the salon.")}</p>
          </div>
          <div className="sc-sheen" aria-hidden="true" />
        </div>
      </div>

      <style>{`
        .sc-wrap { container-type: inline-size; }
        .sc-face { box-shadow: 0 36px 60px -26px rgba(0,0,0,0.6), 0 12px 24px -14px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(43,15,31,0.08); }
        .sc-grain { position: absolute; inset: 0; opacity: 0.25; mix-blend-mode: soft-light; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E"); }
        .sc-sheen { position: absolute; inset: 0; pointer-events: none; mix-blend-mode: soft-light; background: radial-gradient(60% 80% at var(--sx, 50%) var(--sy, 50%), rgba(255,255,255,0.7), rgba(255,255,255,0) 70%); }
        .sc-slot { position: relative; width: 15.5%; aspect-ratio: 1; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgba(43,15,31,0.25); }
        .sc-slot[data-on="true"] { box-shadow: none; }
        .sc-ink { position: absolute; inset: -6%; transform: rotate(var(--r)); }
        @keyframes sc-press { 0% { opacity: 0; transform: rotate(var(--r)) scale(1.55); } 60% { opacity: 1; } 100% { opacity: 1; transform: rotate(var(--r)) scale(1); } }
        @keyframes sc-ring { from { opacity: 0.7; transform: scale(0.9); } to { opacity: 0; transform: scale(2.1); } }
        .sc-slot[data-fresh="true"] .sc-ink { animation: sc-press 240ms var(--ease-out) both; }
        .sc-ring { position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 2px #D6337F; animation: sc-ring 460ms var(--ease-out) both; }
      `}</style>
    </div>
  );
};

export default StampCard;

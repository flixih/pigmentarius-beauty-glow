import { ReactNode, useEffect, useRef } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { CONV } from "@/lib/club";

export const ClubShell = ({ title, accent, intro, children, footerBook = true }: { eyebrow?: string; title: string; accent: string; intro: string; children: ReactNode; footerBook?: boolean }) => (
  <div style={{ background: "var(--cream)", minHeight: "100vh" }}>
    <Navbar />
    <main id="main" className="pb-20 px-5" style={{ paddingTop: "calc(var(--nav-h) + 40px)" }}>
      <div className="max-w-xl mx-auto">
        <h1 className="display mb-5" style={{ fontSize: "clamp(2.75rem, 10vw, 4.5rem)" }}>
          {title} <em>{accent}</em>
        </h1>
        <p className="text-base leading-relaxed mb-10" style={{ color: "var(--ink-mid)" }}>{intro}</p>
        {children}
      </div>
    </main>
    <Footer book={footerBook} />
  </div>
);

export const PrefPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const { lang } = useLanguage();
  return (
    <div role="radiogroup" aria-label={lang === "es" ? "¿Durante tu cita prefieres…?" : "During your appointment you prefer…"}>
      <span className="club-label">{lang === "es" ? "¿Durante tu cita prefieres…?" : "During your appointment, do you prefer…?"}</span>
      <div className="space-y-2">
        {Object.entries(CONV).filter(([k]) => k !== "quiet").map(([k, c]) => (
          <button type="button" key={k} role="radio" aria-checked={value === k} className="club-option" onClick={() => onChange(k)}>
            <span aria-hidden="true" className="mr-2">{c.icon}</span>{lang === "es" ? c.long_es : c.long_en}
          </button>
        ))}
      </div>
    </div>
  );
};

/** The text-message consent box. `optional` (the card sign-up) leaves it unticked and not required. */
export const Consent = ({ checked, onChange, optional = false }: { checked: boolean; onChange: (v: boolean) => void; optional?: boolean }) => {
  const { lang } = useLanguage();
  const link = { color: "var(--pink-dark)", textDecoration: "underline" };
  return (
    <label className="flex items-start gap-3 text-xs leading-relaxed" style={{ color: "var(--ink-mid)" }}>
      <input type="checkbox" required={!optional} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
      {lang === "es" ? (
        <span>{optional && "(Opcional) "}Acepto recibir mensajes de texto de Pigmentarius Hair & Brow Salon sobre mis citas, recompensas y ofertas. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar o AYUDA para ayuda. El consentimiento no es condición de compra. Ver <a href="/privacidad" style={link}>Privacidad</a> y <a href="/terminos" style={link}>Términos</a>.</span>
      ) : (
        <span>{optional && "(Optional) "}I agree to receive text messages from Pigmentarius Hair & Brow Salon about my appointments, rewards and offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase. See <a href="/privacidad" style={link}>Privacy</a> and <a href="/terminos" style={link}>Terms</a>.</span>
      )}
    </label>
  );
};

/**
 * A form is replaced by its result while the page stays scrolled down at the old button, so on a phone the
 * result would sit above the screen with only the footer in view. Brings it to the top and gives it focus
 * (screen readers announce it). Put the returned ref on the result's heading.
 */
export function useShowResult<T extends HTMLElement>(shown: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!shown) return;
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, [shown]);
  return ref;
}

export const Done = ({ title, text }: { title: string; text: ReactNode }) => {
  const ref = useShowResult<HTMLParagraphElement>(true);
  return (
    <div className="club-card text-center py-10" role="status">
      <p ref={ref} tabIndex={-1} className="font-serif text-3xl mb-3 outline-none" style={{ color: "var(--ink)" }}>{title}</p>
      <p style={{ color: "var(--ink-mid)" }}>{text}</p>
    </div>
  );
};

/** The small red line under a field or above a button. */
export const FieldError = ({ id, children }: { id?: string; children: ReactNode }) => (
  <p id={id} role="alert" className="text-sm mt-2" style={{ color: "hsl(0 60% 40%)" }}>{children}</p>
);

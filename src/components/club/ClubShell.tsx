import { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { CONV } from "@/lib/club";

export const ClubShell = ({ eyebrow, title, accent, intro, children }: { eyebrow: string; title: string; accent: string; intro: string; children: ReactNode }) => (
  <div style={{ background: "var(--cream)", minHeight: "100vh" }}>
    <Navbar />
    <main id="main" className="pt-28 pb-20 px-6">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-px w-8" style={{ background: "var(--pink)" }} />
          <span className="text-xs tracking-[0.3em] uppercase" style={{ color: "var(--ink-light)" }}>{eyebrow}</span>
        </div>
        <h1 className="font-serif leading-none mb-5" style={{ fontSize: "clamp(2.5rem, 9vw, 4.2rem)", color: "var(--ink)", fontWeight: 300, letterSpacing: "-0.02em" }}>
          {title} <em style={{ fontStyle: "italic", color: "var(--pink)" }}>{accent}</em>
        </h1>
        <p className="text-base leading-relaxed mb-10" style={{ color: "var(--ink-mid)" }}>{intro}</p>
        {children}
      </div>
    </main>
    <Footer />
  </div>
);

export const PrefPicker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const { lang } = useLanguage();
  return (
    <div role="radiogroup" aria-label={lang === "es" ? "¿Durante tu cita prefieres…?" : "During your appointment you prefer…"}>
      <span className="club-label">{lang === "es" ? "¿Durante tu cita prefieres…?" : "During your appointment, do you prefer…?"}</span>
      <div className="space-y-2">
        {Object.entries(CONV).map(([k, c]) => (
          <button type="button" key={k} role="radio" aria-checked={value === k} className="club-option" onClick={() => onChange(k)}>
            <span aria-hidden="true" className="mr-2">{c.icon}</span>{lang === "es" ? c.long_es : c.long_en}
          </button>
        ))}
      </div>
    </div>
  );
};

export const Consent = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => {
  const { lang } = useLanguage();
  const link = { color: "var(--pink)", textDecoration: "underline" };
  return (
    <label className="flex items-start gap-3 text-sm leading-relaxed" style={{ color: "var(--ink-mid)" }}>
      <input type="checkbox" required checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
      {lang === "es" ? (
        <span>Acepto recibir mensajes de texto de Pigmentarius Hair & Brow Salon sobre mis citas, recompensas y ofertas. La frecuencia varía. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar o AYUDA para ayuda. El consentimiento no es condición de compra. Ver <a href="/privacidad" style={link}>Privacidad</a> y <a href="/terminos" style={link}>Términos</a>.</span>
      ) : (
        <span>I agree to receive text messages from Pigmentarius Hair & Brow Salon about my appointments, rewards and offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase. See <a href="/privacidad" style={link}>Privacy</a> and <a href="/terminos" style={link}>Terms</a>.</span>
      )}
    </label>
  );
};

export const Done = ({ title, text }: { title: string; text: string }) => (
  <div className="club-card text-center py-10" role="status">
    <p className="font-serif text-3xl mb-3" style={{ color: "var(--ink)" }}>{title}</p>
    <p style={{ color: "var(--ink-mid)" }}>{text}</p>
  </div>
);

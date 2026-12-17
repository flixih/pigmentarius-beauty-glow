import { FormEvent, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, Done } from "@/components/club/ClubShell";
import { callFn } from "@/lib/club";

const Club = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Club Pigmentarius | Sellos y recompensas", "Únete al Club Pigmentarius: un sello por visita, recompensas y recordatorios de tus citas por texto.", "/club");
  const [f, setF] = useState({ name: "", phone: "", language: lang as string, pref: "depends", month: "", consent: false, website: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await callFn("club-public", {
        action: "signup", name: f.name, phone: f.phone, language: f.language, wants_conversation: f.pref,
        birthday_month: f.month ? Number(f.month) : null, consent: f.consent, website: f.website,
      });
      setDone(true);
    } catch {
      setErr(es ? "No pudimos registrarte. Revisa tu nombre y teléfono, o llámanos al (787) 826-1684." : "We couldn't sign you up. Check your name and phone, or call us at (787) 826-1684.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ClubShell eyebrow="Pigmentarius Hair & Brow Salon" title="Club" accent="Pigmentarius"
      intro={es ? "Cada visita te da un sello. Junta tus sellos y gana recompensas, recibe un regalo en tu mes de cumpleaños y recordatorios de tus citas por texto." : "Every visit earns a stamp. Collect stamps for rewards, get a birthday-month treat and appointment reminders by text."}>
      {done ? (
        <Done title={es ? "¡Bienvenida al Club!" : "Welcome to the Club!"} text={es ? "Te enviaremos un texto con los detalles." : "We'll text you the details."} />
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <label className="block"><span className="club-label">{es ? "Nombre y apellido" : "Full name"}</span>
            <input className="club-input" required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Teléfono móvil" : "Mobile phone"}</span>
            <input className="club-input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="(787) 000-0000" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Idioma de tus mensajes" : "Language for your texts"}</span>
            <select className="club-input" value={f.language} onChange={(e) => set("language", e.target.value)}>
              <option value="es">Español</option><option value="en">English</option>
            </select></label>
          <PrefPicker value={f.pref} onChange={(v) => set("pref", v)} />
          <label className="block"><span className="club-label">{es ? "Mes de cumpleaños (opcional)" : "Birthday month (optional)"}</span>
            <select className="club-input" value={f.month} onChange={(e) => set("month", e.target.value)}>
              <option value="">—</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>{new Intl.DateTimeFormat(es ? "es" : "en", { month: "long" }).format(new Date(2024, i, 1))}</option>
              ))}
            </select></label>
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set("website", e.target.value)} style={{ position: "absolute", left: "-9999px" }} />
          <Consent checked={f.consent} onChange={(v) => set("consent", v)} />
          {err && <p role="alert" className="text-sm" style={{ color: "hsl(0 60% 40%)" }}>{err}</p>}
          <button className="club-btn w-full" disabled={busy}>{busy ? "…" : es ? "Unirme al Club" : "Join the Club"}</button>
        </form>
      )}
    </ClubShell>
  );
};

export default Club;

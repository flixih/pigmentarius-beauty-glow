import { FormEvent, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, Done } from "@/components/club/ClubShell";
import { callFn, todayPR, WINDOWS, Row } from "@/lib/club";
import { getAttribution } from "@/lib/attribution";

const Reservar = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Reservar cita | Pigmentarius Hair & Brow Salon", "Solicita tu cita en Pigmentarius Hair & Brow Salon, Añasco. Te confirmamos por texto.", "/reservar");
  const [services, setServices] = useState<Row[]>([]);
  const [f, setF] = useState({ name: "", phone: "", service_id: "", date: "", window: "morning", pref: "depends", consent: false, website: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Row | null>(null);
  const [openings, setOpenings] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    callFn("club-public", { action: "services" }).then((r) => {
      const list: Row[] = r.services ?? [];
      setServices(list);
      // A service row on the home page links here with ?cat=… so the form starts on that service.
      const cat = new URLSearchParams(window.location.search).get("cat");
      const match = cat ? list.find((s) => s.category === cat) : undefined;
      if (match) setF((p) => (p.service_id ? p : { ...p, service_id: match.id }));
    }).catch(() => setServices([]));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    const dow = new Date(`${f.date}T12:00:00`).getDay();
    if (dow === 0 || dow === 1) {
      setErr(es ? "Abrimos de martes a sábado. Elige otro día." : "We're open Tuesday to Saturday. Please pick another day.");
      return;
    }
    setBusy(true);
    try {
      const attribution = getAttribution();
      const ref = new URLSearchParams(window.location.search).get("ref") || attribution?.ref || "";
      const r = await callFn("club-public", {
        action: "booking", ref, attribution, name: f.name, phone: f.phone, language: lang, wants_conversation: f.pref, service_id: f.service_id,
        preferred_date: f.date, preferred_window: f.window, consent: f.consent, website: f.website,
      });
      setDone(r);
    } catch {
      setErr(es ? "No pudimos enviar tu solicitud. Revisa los datos o llámanos al (787) 826-1684." : "We couldn't send your request. Check your details or call us at (787) 826-1684.");
    } finally {
      setBusy(false);
    }
  };

  const toggleOpenings = async (on: boolean) => {
    setOpenings(on);
    try { await callFn("club-public", { action: "openings", appointment_id: done?.appointment_id, on }); } catch { setOpenings(!on); }
  };

  return (
    <ClubShell footerBook={false} eyebrow="Pigmentarius Hair & Brow Salon" title={es ? "Reserva tu" : "Book your"} accent={es ? "cita" : "appointment"}
      intro={es ? "Dinos qué servicio quieres y cuándo te conviene. Abrimos de martes a sábado, 9:00 AM a 5:00 PM." : "Tell us which service you'd like and when suits you. We're open Tuesday to Saturday, 9:00 AM to 5:00 PM."}>
      {done ? (
<div className="space-y-5">
          <Done title={es ? "¡Solicitud recibida!" : "Request received!"} text={es ? "Te confirmamos por texto." : "We'll confirm by text."} />
          {done.appointment_id && (
            <label className="flex items-start gap-3 text-sm leading-relaxed" style={{ color: "var(--ink-mid)" }}>
              <input type="checkbox" checked={openings} onChange={(e) => toggleOpenings(e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
              <span>{es ? "Avísame por texto si se abre un espacio antes" : "Text me if an earlier spot opens up"}</span>
            </label>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <label className="block"><span className="club-label">{es ? "Nombre y apellido" : "Full name"}</span>
            <input className="club-input" required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Teléfono móvil" : "Mobile phone"}</span>
            <input className="club-input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="(787) 000-0000" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Servicio" : "Service"}</span>
            <select className="club-input" required value={f.service_id} onChange={(e) => set("service_id", e.target.value)}>
              <option value="">{es ? "Elige un servicio" : "Choose a service"}</option>
              {services.map((s) => <option key={s.id} value={s.id}>{es ? s.name_es : s.name_en}</option>)}
            </select></label>
          <label className="block"><span className="club-label">{es ? "Día preferido" : "Preferred day"}</span>
            <input className="club-input" required type="date" min={todayPR()} value={f.date} onChange={(e) => set("date", e.target.value)} /></label>
          <div role="radiogroup" aria-label={es ? "Horario preferido" : "Preferred time"}>
            <span className="club-label">{es ? "Horario preferido" : "Preferred time"}</span>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(WINDOWS).map(([k, w]) => (
                <button type="button" key={k} role="radio" aria-checked={f.window === k} className="club-option text-center" style={{ padding: "12px 6px" }} onClick={() => set("window", k)}>
                  {es ? w.es : w.en}
                </button>
              ))}
            </div>
          </div>
          <PrefPicker value={f.pref} onChange={(v) => set("pref", v)} />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set("website", e.target.value)} style={{ position: "absolute", left: "-9999px" }} />
          <Consent checked={f.consent} onChange={(v) => set("consent", v)} />
          {err && <p role="alert" className="text-sm" style={{ color: "hsl(0 60% 40%)" }}>{err}</p>}
          <button className="club-btn w-full" disabled={busy}>{busy ? "…" : es ? "Solicitar cita" : "Request appointment"}</button>
        </form>
      )}
    </ClubShell>
  );
};

export default Reservar;

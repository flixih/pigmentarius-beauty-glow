import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Star } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, Done, FieldError } from "@/components/club/ClubShell";
import { callFn, todayPR, WINDOWS, Row, phoneOk, errorField } from "@/lib/club";
import { getAttribution } from "@/lib/attribution";
import { FACTS } from "@/lib/home-content";

const OPEN_DAYS = [2, 3, 4, 5, 6]; // Tuesday–Saturday
const dow = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
/** The next open days after today, as YYYY-MM-DD, so most people pick a day with one tap. */
const nextOpenDays = (n: number) => {
  const out: string[] = [];
  const d = new Date(`${todayPR()}T12:00:00Z`);
  while (out.length < n) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (OPEN_DAYS.includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
  }
  return out;
};
const dayLabel = (d: string, es: boolean) => {
  const t = new Intl.DateTimeFormat(es ? "es-PR" : "en-US", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const Reservar = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Reservar cita | Pigmentarius Hair & Brow Salon", "Solicita tu cita en Pigmentarius Hair & Brow Salon, Añasco. Te confirmamos por texto.", "/reservar");
  const [services, setServices] = useState<Row[]>([]);
  const [svcState, setSvcState] = useState<"loading" | "ok" | "failed">("loading");
  const [f, setF] = useState({ name: "", phone: "", service_id: "", date: "", window: "morning", pref: "depends", consent: false, website: "" });
  const [days] = useState(() => nextOpenDays(5));
  const [otherDay, setOtherDay] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [done, setDone] = useState<Row | null>(null);
  const [openings, setOpenings] = useState(false);
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const phoneRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLDivElement>(null);
  const set = (k: string, v: unknown) => {
    setF((p) => ({ ...p, [k]: v }));
    setFieldErr((p) => (p[k] ? { ...p, [k]: "" } : p));
  };

  const loadServices = useCallback(() => {
    setSvcState("loading");
    callFn("club-public", { action: "services" }).then((r) => {
      const list: Row[] = r.services ?? [];
      setServices(list);
      setSvcState(list.length ? "ok" : "failed");
      // A service row on the home page or a landing page links here with ?cat=… so the form starts on that service.
      const cat = new URLSearchParams(window.location.search).get("cat");
      const match = cat ? list.find((s) => s.category === cat) : undefined;
      if (match) setF((p) => (p.service_id ? p : { ...p, service_id: match.id }));
    }).catch(() => { setServices([]); setSvcState("failed"); });
  }, []);
  useEffect(loadServices, [loadServices]);

  const closedMsg = es ? "Abrimos de martes a sábado. Elige otro día." : "We're open Tuesday to Saturday. Please pick another day.";
  const phoneMsg = es ? "Escribe tu número de 10 dígitos, por ejemplo (787) 555-1234." : "Enter your 10-digit number, for example (787) 555-1234.";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return; // a second tap while the first is on its way
    setErr("");
    if (!phoneOk(f.phone)) { setFieldErr({ phone: phoneMsg }); phoneRef.current?.focus(); return; }
    if (!f.date) { setFieldErr({ date: es ? "Elige un día." : "Pick a day." }); dayRef.current?.scrollIntoView({ block: "center" }); return; }
    if (!OPEN_DAYS.includes(dow(f.date))) { setFieldErr({ date: closedMsg }); dayRef.current?.scrollIntoView({ block: "center" }); return; }
    sending.current = true;
    setBusy(true);
    try {
      const attribution = getAttribution();
      const ref = new URLSearchParams(window.location.search).get("ref") || attribution?.ref || "";
      const r = await callFn("club-public", {
        action: "booking", ref, attribution, name: f.name, phone: f.phone, language: lang, wants_conversation: f.pref, service_id: f.service_id,
        preferred_date: f.date, preferred_window: f.window, consent: f.consent, website: f.website,
      });
      setDone(r);
    } catch (e2) {
      const field = errorField(e2);
      if (field === "phone") { setFieldErr({ phone: phoneMsg }); phoneRef.current?.focus(); }
      else if (field === "preferred_date") setFieldErr({ date: es ? "Ese día ya pasó. Elige otro." : "That day has passed. Pick another." });
      else if (field === "name") setErr(es ? "Escribe tu nombre y apellido." : "Please enter your full name.");
      else setErr(es ? "No pudimos enviar tu solicitud. Intenta de nuevo o llámanos." : "We couldn't send your request. Try again or call us.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const toggleOpenings = async (on: boolean) => {
    setOpenings(on);
    try { await callFn("club-public", { action: "openings", appointment_id: done?.appointment_id, on }); } catch { setOpenings(!on); }
  };

  const svc = services.find((s) => s.id === f.service_id);
  const callLink = <a href={FACTS.tel} className="underline tnum" style={{ color: "var(--pink)" }}>{FACTS.phone}</a>;

  return (
    <ClubShell footerBook={false} eyebrow="Pigmentarius Hair & Brow Salon" title={es ? "Reserva tu" : "Book your"} accent={es ? "cita" : "appointment"}
      intro={es ? "Dinos qué servicio quieres y cuándo te conviene. Abrimos de martes a sábado, 9:00 AM a 5:00 PM." : "Tell us which service you'd like and when suits you. We're open Tuesday to Saturday, 9:00 AM to 5:00 PM."}>
      {done ? (
        <div className="space-y-6">
          <Done title={es ? "¡Solicitud recibida!" : "Request received!"}
            text={es ? <>Te confirmamos el día y la hora por texto al <span className="tnum">{f.phone}</span>.</> : <>We'll confirm the day and time by text to <span className="tnum">{f.phone}</span>.</>} />
          <dl className="club-card grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm" style={{ color: "var(--ink-mid)" }}>
            {svc && <><dt>{es ? "Servicio" : "Service"}</dt><dd style={{ color: "var(--ink)" }}>{es ? svc.name_es : svc.name_en}</dd></>}
            <dt>{es ? "Día" : "Day"}</dt><dd style={{ color: "var(--ink)" }}>{dayLabel(f.date, es)}</dd>
            <dt>{es ? "Horario" : "Time"}</dt><dd style={{ color: "var(--ink)" }}>{es ? WINDOWS[f.window].es : WINDOWS[f.window].en}</dd>
          </dl>
          {done.appointment_id && (
            <label className="flex items-start gap-3 text-sm leading-relaxed" style={{ color: "var(--ink-mid)" }}>
              <input type="checkbox" checked={openings} onChange={(e) => toggleOpenings(e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
              <span>{es ? "Avísame por texto si se abre un espacio antes" : "Text me if an earlier spot opens up"}</span>
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            <a href={FACTS.tel} className="club-btn club-btn-ghost" style={{ padding: "13px 10px" }}><Phone size={16} aria-hidden="true" />{es ? "Llamar" : "Call"}</a>
            <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="club-btn club-btn-ghost" style={{ padding: "13px 10px" }}><MapPin size={16} aria-hidden="true" />{es ? "Cómo llegar" : "Directions"}</a>
          </div>
          <p className="text-sm" style={{ color: "var(--ink-light)" }}>{FACTS.street}, {FACTS.city}</p>
          <Link to="/" className="block text-sm underline" style={{ color: "var(--ink-mid)" }}>{es ? "Volver al inicio" : "Back to home"}</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <label className="block"><span className="club-label">{es ? "Nombre y apellido" : "Full name"}</span>
            <input className="club-input" required minLength={2} maxLength={80} autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Teléfono móvil" : "Mobile phone"}</span>
            <input ref={phoneRef} className="club-input" required type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" placeholder="(787) 000-0000"
              aria-invalid={!!fieldErr.phone} aria-describedby={fieldErr.phone ? "err-phone" : undefined} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
            {fieldErr.phone && <FieldError id="err-phone">{fieldErr.phone}</FieldError>}
          </label>
          <label className="block"><span className="club-label">{es ? "Servicio" : "Service"}</span>
            <select className="club-input" required value={f.service_id} onChange={(e) => set("service_id", e.target.value)} disabled={svcState === "loading"}>
              <option value="">{svcState === "loading" ? (es ? "Cargando servicios…" : "Loading services…") : es ? "Elige un servicio" : "Choose a service"}</option>
              {services.map((s) => <option key={s.id} value={s.id}>{es ? s.name_es : s.name_en}</option>)}
            </select>
            {svcState === "failed" && (
              <FieldError>
                {es ? "No pudimos cargar los servicios. " : "We couldn't load the services. "}
                <button type="button" className="underline" onClick={loadServices}>{es ? "Intentar de nuevo" : "Try again"}</button>
                {es ? " o llámanos al " : " or call us at "}{callLink}.
              </FieldError>
            )}
          </label>
          <div ref={dayRef} role="radiogroup" aria-label={es ? "Día preferido" : "Preferred day"}>
            <span className="club-label">{es ? "Día preferido" : "Preferred day"}</span>
            <div className="grid grid-cols-3 gap-2">
              {days.map((d) => (
                <button type="button" key={d} data-day={d} role="radio" aria-checked={!otherDay && f.date === d} className="club-option text-center" style={{ padding: "12px 6px" }}
                  onClick={() => { setOtherDay(false); set("date", d); }}>
                  {dayLabel(d, es)}
                </button>
              ))}
              <button type="button" data-other-day role="radio" aria-checked={otherDay} className="club-option text-center" style={{ padding: "12px 6px" }}
                onClick={() => { setOtherDay(true); set("date", ""); }}>
                {es ? "Otra fecha" : "Other date"}
              </button>
            </div>
            {otherDay && (
              <input className="club-input mt-2" required type="date" min={todayPR()} aria-label={es ? "Elige la fecha" : "Pick the date"} value={f.date}
                onChange={(e) => { set("date", e.target.value); if (e.target.value && !OPEN_DAYS.includes(dow(e.target.value))) setFieldErr({ date: closedMsg }); }} />
            )}
            {fieldErr.date && <FieldError>{fieldErr.date}</FieldError>}
          </div>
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
          {err && <FieldError>{err} {es ? "Teléfono: " : "Phone: "}{callLink}</FieldError>}
          <div className="space-y-3">
            <button className="club-btn w-full" disabled={busy || svcState === "loading"}>{busy ? (es ? "Enviando…" : "Sending…") : es ? "Solicitar cita" : "Request appointment"}</button>
            <p className="text-sm text-center" style={{ color: "var(--ink-mid)" }}>
              {es ? "Es una solicitud: te confirmamos el día y la hora por texto." : "This is a request: we'll confirm the day and time by text."}
            </p>
            <p className="text-sm text-center flex flex-wrap items-center justify-center gap-x-2" style={{ color: "var(--ink-light)" }}>
              <span className="inline-flex items-center gap-1"><Star size={14} aria-hidden="true" fill="currentColor" style={{ color: "var(--gold-dark)" }} />
                {es ? `${FACTS.rating} en Google (${FACTS.reviews} reseñas)` : `${FACTS.rating} on Google (${FACTS.reviews} reviews)`}</span>
              <span aria-hidden="true">·</span>
              <span>Plaza del Valle Mall, Añasco</span>
            </p>
            <p className="text-sm text-center" style={{ color: "var(--ink-light)" }}>
              {es ? "¿Prefieres llamar? " : "Prefer to call? "}{callLink}
            </p>
          </div>
        </form>
      )}
    </ClubShell>
  );
};

export default Reservar;

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarCheck, CreditCard, MapPin, Phone, Smartphone, Star } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, FieldError, useShowResult } from "@/components/club/ClubShell";
import { callFn, CATEGORIES, fmtValue, todayPR, Row, phoneOk, errorField } from "@/lib/club";
import { getAttribution } from "@/lib/attribution";
import { promoDays } from "@/lib/promo";
import { FACTS, isOpenDate } from "@/lib/home-content";

/** The next open days from today on, as YYYY-MM-DD, so most people pick a day with one tap. */
const nextOpenDays = (n: number, closed: string[]) => {
  const out: string[] = [];
  const d = new Date(`${todayPR()}T12:00:00Z`);
  for (let i = 0; i < 90 && out.length < n; i++, d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10);
    if (isOpenDate(day) && !closed.includes(day)) out.push(day);
  }
  return out;
};
const dayLabel = (d: string, es: boolean, long = false) => {
  const t = new Intl.DateTimeFormat(es ? "es-PR" : "en-US", { timeZone: "UTC", weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" }).format(new Date(`${d}T12:00:00Z`));
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const timeLabel = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;
const howLong = (min: number, es: boolean) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} ${h === 1 ? (es ? "hora" : "hour") : es ? "horas" : "hours"}` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
};
const localOf = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3600e3).toISOString();

const callSalon = (es: boolean) => (es
  ? <>Llama al salón al <a href={FACTS.tel} className="underline tnum" style={{ color: "var(--pink)" }}>{FACTS.phone}</a> para confirmar que tu servicio quedó puesto.</>
  : <>Please call the salon at <a href={FACTS.tel} className="underline tnum" style={{ color: "var(--pink)" }}>{FACTS.phone}</a> to confirm your service is on the calendar.</>);

/** What to tell her about the code she typed, in her words. */
const promoMsg = (r: Row, es: boolean): string => {
  const p = r.promo;
  if (!r.problem) return es ? `Código ${p.code}: ${fmtValue(p.value, p.value_type)} menos. Se aplica al pagar en el salón.` : `Code ${p.code}: ${fmtValue(p.value, p.value_type)} off. Applied when you pay at the salon.`;
  if (r.problem === "day") return es ? `Ese código sirve solo los ${promoDays(p.days)}. Escoge uno de esos días.` : `That code only works on ${promoDays(p.days, false)}. Pick one of those days.`;
  if (r.problem === "service") return es ? "Ese código no aplica a este servicio." : "That code doesn't apply to this service.";
  if (r.problem === "expired") return es ? "Ese código ya venció para ese día." : "That code has expired for that day.";
  if (r.problem === "not_started") return es ? "Ese código todavía no ha empezado ese día." : "That code hasn't started by that day.";
  if (r.problem === "used") return es ? "Ya usaste ese código en otra cita." : "You already used that code for another visit.";
  return es ? "No encontramos ese código. Revisa cómo está escrito." : "We couldn't find that code. Check the spelling.";
};

/** The last screen: the time is hers (deposit paid) or waits for the salon to approve it. */
const Booked = ({ paid, service, start, es }: { paid: boolean; service: string; start: string; es: boolean }) => {
  const ref = useShowResult<HTMLHeadingElement>(true);
  const at = localOf(start);
  return (
    <div className="space-y-6">
      <div className="club-card text-center py-10" role="status">
        <CalendarCheck size={40} aria-hidden="true" className="mx-auto mb-4" style={{ color: "var(--pink)" }} />
        <h2 ref={ref} tabIndex={-1} className="font-serif text-3xl mb-3 outline-none" style={{ color: "var(--ink)" }}>
          {paid ? (es ? "Tu cita está reservada" : "Your appointment is booked") : es ? "Recibimos tu solicitud" : "We got your request"}
        </h2>
        <p style={{ color: "var(--ink)" }}><strong>{service}</strong><br />{dayLabel(at.slice(0, 10), es, true)}, {timeLabel(Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16)))}</p>
        {paid && <p className="mt-3 text-sm" style={{ color: "var(--ink-mid)" }}>{es ? "Recibimos tu depósito. Se descuenta del precio final." : "We received your deposit. It comes off the final price."}</p>}
      </div>
      <p className="text-center" style={{ color: "var(--ink)" }}>{callSalon(es)}</p>
      <div className="grid grid-cols-2 gap-2">
        <a href={FACTS.tel} className="club-btn" style={{ padding: "13px 10px" }}><Phone size={16} aria-hidden="true" />{es ? "Llamar" : "Call"}</a>
        <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="club-btn club-btn-ghost" style={{ padding: "13px 10px" }}><MapPin size={16} aria-hidden="true" />{es ? "Cómo llegar" : "Directions"}</a>
      </div>
      <p className="text-sm" style={{ color: "var(--ink-light)" }}>{FACTS.street}, {FACTS.city}</p>
      <Link to="/" className="block text-sm underline" style={{ color: "var(--ink-mid)" }}>{es ? "Volver al inicio" : "Back to home"}</Link>
    </div>
  );
};

/** Pays the deposit of a booking already made. The server checks each payment with the provider; this page only asks. */
const Pay = ({ bookingKey, phone: startPhone, onAgain }: { bookingKey: string; phone: string; onAgain: () => void }) => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const [st, setSt] = useState<Row | null>(null);
  const [phone, setPhone] = useState(startPhone);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const ask = useCallback(async () => {
    try { setSt(await callFn("pay", { action: "status", key: bookingKey })); setErr(""); } catch { setErr("load"); }
  }, [bookingKey]);
  useEffect(() => { ask(); }, [ask]);
  const waiting = st?.state === "waiting";
  useEffect(() => {
    if (!waiting) return;
    const t = window.setInterval(() => { if (document.visibilityState === "visible") ask(); }, 5000);
    const back = () => { if (document.visibilityState === "visible") ask(); };
    document.addEventListener("visibilitychange", back);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [waiting, ask]);

  const card = async () => {
    setBusy("card"); setErr("");
    try {
      const r = await callFn("pay", { action: "card", key: bookingKey });
      if (r.url) { window.location.assign(r.url); return; }
      setSt(r);
    } catch { setErr("pay"); }
    setBusy("");
  };
  const ath = async (e: FormEvent) => {
    e.preventDefault();
    if (!phoneOk(phone)) { setErr("phone"); return; }
    setBusy("ath"); setErr("");
    try { setSt(await callFn("pay", { action: "ath", key: bookingKey, phone })); } catch (x) { setErr((x as Error).message === "phone" ? "phone" : "pay"); }
    setBusy("");
  };

  if (!st) {
    return err
      ? <div className="club-card space-y-4" role="alert"><p>{es ? "No pudimos revisar tu pago. Revisa tu conexión." : "We couldn't check your payment. Check your connection."}</p><button className="club-btn" onClick={ask}>{es ? "Intentar de nuevo" : "Try again"}</button></div>
      : <p role="status" style={{ color: "var(--ink-light)" }}>{es ? "Revisando tu reserva…" : "Checking your booking…"}</p>;
  }
  if (st.state === "paid") return <Booked paid service={st.service} start={st.start_at} es={es} />;
  if (st.state === "requested") return <Booked paid={false} service={st.service} start={st.start_at} es={es} />;
  if (st.state === "gone") {
    return (
      <div className="club-card space-y-4" role="status">
        <p className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{es ? "Ese espacio se liberó" : "That time was released"}</p>
        <p style={{ color: "var(--ink-mid)" }}>{es ? "El depósito no llegó a tiempo, así que no se cobró nada. Escoge la hora otra vez." : "The deposit didn't arrive in time, so nothing was charged. Please pick a time again."}</p>
        <button className="club-btn" onClick={onAgain}>{es ? "Escoger otra hora" : "Pick another time"}</button>
      </div>
    );
  }
  const at = localOf(st.start_at);
  const wallet = waiting && st.provider === "athmovil";
  return (
    <div className="space-y-6">
      <div className="club-card">
        <p style={{ color: "var(--ink)" }}><strong>{st.service}</strong><br />{dayLabel(at.slice(0, 10), es, true)}, {timeLabel(Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16)))}</p>
        <p className="font-serif text-3xl mt-4 tnum" style={{ color: "var(--ink)" }}>{es ? "Depósito" : "Deposit"}: ${st.deposit}</p>
        <p className="text-sm mt-2" style={{ color: "var(--ink-mid)" }}>{es ? "Se descuenta del precio final. Se pierde si cancelas o no llegas." : "It comes off the final price. It is not returned if you cancel or don't show up."}</p>
      </div>
      {wallet ? (
        <div className="club-card space-y-3" role="status">
          <Smartphone size={32} aria-hidden="true" style={{ color: "var(--pink)" }} />
          <p className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{es ? "Abre tu app de ATH Móvil" : "Open your ATH Móvil app"}</p>
          <p style={{ color: "var(--ink-mid)" }}>{es ? "Te llegó el pago para que lo apruebes. Cuando lo apruebes, esta página te confirma sola." : "The payment is there for you to approve. Once you do, this page confirms by itself."}</p>
          <p className="text-sm" style={{ color: "var(--ink-light)" }}>{es ? "Esperando tu pago…" : "Waiting for your payment…"}</p>
        </div>
      ) : (
        <>
          {st.pay?.ath && (
            <form onSubmit={ath} className="club-card space-y-4">
              <label className="block"><span className="club-label">{es ? "Teléfono de tu ATH Móvil" : "Your ATH Móvil phone"}</span>
                <input className="club-input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="(787) 000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
              {err === "phone" && <FieldError>{es ? "Escribe el número de 10 dígitos." : "Enter the 10-digit number."}</FieldError>}
              <button className="club-btn w-full" disabled={!!busy}><Smartphone size={18} aria-hidden="true" />{busy === "ath" ? (es ? "Enviando…" : "Sending…") : es ? "Pagar con ATH Móvil" : "Pay with ATH Móvil"}</button>
            </form>
          )}
          {st.pay?.card && <button className={`club-btn w-full ${st.pay?.ath ? "club-btn-ghost" : ""}`} disabled={!!busy} onClick={card}><CreditCard size={18} aria-hidden="true" />{busy === "card" ? (es ? "Abriendo…" : "Opening…") : es ? "Pagar con tarjeta" : "Pay by card"}</button>}
        </>
      )}
      {wallet && st.pay?.card && <button className="club-btn club-btn-ghost w-full" disabled={!!busy} onClick={card}>{es ? "Mejor pagar con tarjeta" : "Pay by card instead"}</button>}
      {(err === "pay" || err === "load") && <FieldError>{es ? "No pudimos comunicarnos con el servicio de pago. No se te cobró. Intenta otra vez o llama al " : "We couldn't reach the payment service. You were not charged. Try again or call "}<a href={FACTS.tel} className="underline tnum">{FACTS.phone}</a>.</FieldError>}
      <p className="text-sm text-center" style={{ color: "var(--ink-light)" }}>{es ? "Te guardamos esta hora unos minutos mientras pagas." : "We're holding this time for a few minutes while you pay."}</p>
    </div>
  );
};

const Reservar = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Reservar cita | Pigmentarius Hair & Brow Salon", "Reserva tu cita en Pigmentarius Hair & Brow Salon, Añasco. Escoge el servicio, el día y la hora.", "/reservar");
  const [sp, setSp] = useSearchParams();
  const payKey = sp.get("pago") ?? "";
  const [services, setServices] = useState<Row[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [payCfg, setPayCfg] = useState<Row>({});
  const [svcState, setSvcState] = useState<"loading" | "ok" | "failed">("loading");
  const [f, setF] = useState({ name: "", phone: "", service_id: "", date: "", pref: "depends", consent: false, website: "" });
  const [time, setTime] = useState<number | null>(null);
  const [slots, setSlots] = useState<number[] | "loading" | "failed" | null>(null);
  const [slotTry, setSlotTry] = useState(0);
  const [otherDay, setOtherDay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [promo, setPromo] = useState(() => (new URLSearchParams(window.location.search).get("codigo") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16));
  const [promoOpen, setPromoOpen] = useState(!!promo);
  const [promoRes, setPromoRes] = useState<Row | null>(null);
  const sending = useRef(false);
  const [done, setDone] = useState<{ service: string; start: string } | null>(null);
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const phoneRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLDivElement>(null);
  const days = useMemo(() => nextOpenDays(5, closed), [closed]);
  const set = (k: string, v: unknown) => {
    setF((p) => ({ ...p, [k]: v }));
    setFieldErr((p) => (p[k] ? { ...p, [k]: "" } : p));
  };

  const loadServices = useCallback(() => {
    setSvcState("loading");
    callFn("club-public", { action: "services" }).then((r) => {
      const list: Row[] = r.services ?? [];
      setServices(list);
      setClosed((r.closed ?? []).map((x: string) => x.slice(0, 10)));
      setPayCfg(r.pay ?? {});
      setSvcState(list.length ? "ok" : "failed");
      // A service row on the home page or a landing page links here with ?cat=… so the form starts on that service.
      const cat = new URLSearchParams(window.location.search).get("cat");
      const match = cat ? list.find((s) => s.category === cat) : undefined;
      if (match) setF((p) => (p.service_id ? p : { ...p, service_id: match.id }));
    }).catch(() => { setServices([]); setSvcState("failed"); });
  }, []);
  useEffect(loadServices, [loadServices]);

  // The free times for this service and day.
  useEffect(() => {
    setTime(null);
    if (!f.service_id || !f.date) { setSlots(null); return; }
    let live = true;
    setSlots("loading");
    callFn("club-public", { action: "slots", service_id: f.service_id, date: f.date })
      .then((r) => { if (live) setSlots(r.times ?? []); }).catch(() => { if (live) setSlots("failed"); });
    return () => { live = false; };
  }, [f.service_id, f.date, slotTry]);

  // Checks the code again whenever the service or the day changes, since a promo can be for one day or one service.
  useEffect(() => {
    setPromoRes(null);
    if (promo.length < 3) return;
    let live = true;
    const t = window.setTimeout(() => {
      callFn("club-public", { action: "promo", code: promo, service_id: f.service_id, date: f.date }).then((r) => { if (live) setPromoRes(r); }).catch(() => { /* the booking checks it again */ });
    }, 400);
    return () => { live = false; window.clearTimeout(t); };
  }, [promo, f.service_id, f.date]);

  const phoneMsg = es ? "Escribe tu número de 10 dígitos, por ejemplo (787) 555-1234." : "Enter your 10-digit number, for example (787) 555-1234.";
  const svc = services.find((s) => s.id === f.service_id);
  const deposit = svc && (payCfg.card || payCfg.ath) ? Number(svc.deposit_amount) || 0 : 0;
  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    services.forEach((s) => m.set(s.category, [...(m.get(s.category) ?? []), s]));
    return [...m];
  }, [services]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return; // a second tap while the first is on its way
    setErr("");
    if (!f.date || time === null) { setFieldErr({ date: es ? "Escoge el día y la hora." : "Pick a day and time." }); dayRef.current?.scrollIntoView({ block: "center" }); return; }
    if (!phoneOk(f.phone)) { setFieldErr({ phone: phoneMsg }); phoneRef.current?.focus(); return; }
    sending.current = true;
    setBusy(true);
    try {
      const attribution = getAttribution();
      const ref = new URLSearchParams(window.location.search).get("ref") || attribution?.ref || "";
      const r = await callFn("club-public", {
        action: "book_slot", ref, attribution, name: f.name, phone: f.phone, language: lang, wants_conversation: f.pref,
        service_id: f.service_id, date: f.date, time, promo, consent: f.consent, website: f.website,
      });
      // The key in the address lets her come back to pay, or see the result, after leaving for the payment page.
      if (r.must_pay) { setSp({ pago: r.key }); window.scrollTo(0, 0); }
      else setDone({ service: (es ? svc?.name_es : svc?.name_en) ?? "", start: new Date(Date.parse(`${f.date}T00:00:00-04:00`) + time * 60e3).toISOString() });
    } catch (e2) {
      const m = (e2 as Error).message;
      const field = errorField(e2);
      if (m === "slot_taken") {
        setSlotTry((n) => n + 1);
        setFieldErr({ date: es ? "Esa hora se acaba de ocupar. Escoge otra." : "That time was just taken. Please pick another." });
        dayRef.current?.scrollIntoView({ block: "center" });
      } else if (m.startsWith("promo_")) setPromoRes((p) => ({ problem: m.slice(6), promo: p?.promo ?? { days: [] } }));
      else if (m === "too_many") setErr(es ? "Ya tienes varias solicitudes pendientes. Llámanos para ayudarte." : "You already have several pending requests. Please call us.");
      else if (field === "phone") { setFieldErr({ phone: phoneMsg }); phoneRef.current?.focus(); }
      else if (field === "name") setErr(es ? "Escribe tu nombre y apellido." : "Please enter your full name.");
      else setErr(es ? "No pudimos guardar tu cita. Intenta de nuevo o llámanos." : "We couldn't save your appointment. Try again or call us.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const callLink = <a href={FACTS.tel} className="underline tnum" style={{ color: "var(--pink)" }}>{FACTS.phone}</a>;
  const list = Array.isArray(slots) ? slots : [];
  const parts: [string, number[]][] = [
    [es ? "Por la mañana" : "Morning", list.filter((t) => t < 720)],
    [es ? "Por la tarde" : "Afternoon", list.filter((t) => t >= 720)],
  ];

  return (
    <ClubShell footerBook={false} title={es ? "Reserva tu" : "Book your"} accent={es ? "cita" : "appointment"}
      intro={payKey || done ? "" : es ? "Escoge el servicio, el día y la hora. Abrimos de martes a sábado, 9:00 AM a 5:00 PM." : "Pick the service, day and time. We're open Tuesday to Saturday, 9:00 AM to 5:00 PM."}>
      {payKey ? <Pay key={payKey} bookingKey={payKey} phone={f.phone} onAgain={() => { setSp({}); setSlotTry((n) => n + 1); }} /> : done ? (
        <Booked paid={false} service={done.service} start={done.start} es={es} />
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <label className="block"><span className="club-label">{es ? "Servicio" : "Service"}</span>
            <select className="club-input" required value={f.service_id} onChange={(e) => set("service_id", e.target.value)} disabled={svcState === "loading"}>
              <option value="">{svcState === "loading" ? (es ? "Cargando servicios…" : "Loading services…") : es ? "Elige un servicio" : "Choose a service"}</option>
              {groups.map(([cat, rows]) => (es
                ? <optgroup key={cat} label={CATEGORIES[cat] ?? cat}>{rows.map((s) => <option key={s.id} value={s.id}>{s.name_es}</option>)}</optgroup>
                : rows.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)))}
            </select>
            {svcState === "failed" && (
              <FieldError>
                {es ? "No pudimos cargar los servicios. " : "We couldn't load the services. "}
                <button type="button" className="underline" onClick={loadServices}>{es ? "Intentar de nuevo" : "Try again"}</button>
                {es ? " o llámanos al " : " or call us at "}{callLink}.
              </FieldError>
            )}
          </label>
          {svc && (
            <dl className="club-card flex flex-wrap gap-x-8 gap-y-3 text-sm" style={{ color: "var(--ink-mid)", marginTop: 12 }}>
              {svc.price_label && <div><dt>{es ? "Precio" : "Price"}</dt><dd className="text-base font-semibold tnum" style={{ color: "var(--ink)" }}>{es ? svc.price_label : String(svc.price_label).replace("Desde", "From")}</dd></div>}
              {svc.duration_min && <div><dt>{es ? "Dura" : "Takes about"}</dt><dd className="text-base font-semibold tnum" style={{ color: "var(--ink)" }}>{howLong(svc.duration_min, es)}</dd></div>}
              {deposit > 0 && <div><dt>{es ? "Depósito" : "Deposit"}</dt><dd className="text-base font-semibold tnum" style={{ color: "var(--ink)" }}>${deposit}</dd></div>}
            </dl>
          )}
          <div ref={dayRef} role="radiogroup" aria-label={es ? "Día" : "Day"}>
            <span className="club-label">{es ? "Día" : "Day"}</span>
            <div className="grid grid-cols-3 gap-2">
              {days.map((d) => (
                <button type="button" key={d} data-day={d} role="radio" aria-checked={!otherDay && f.date === d} className="club-option text-center" style={{ padding: "12px 6px", textAlign: "center" }}
                  onClick={() => { setOtherDay(false); set("date", d); }}>
                  {dayLabel(d, es)}
                </button>
              ))}
              <button type="button" data-other-day role="radio" aria-checked={otherDay} className="club-option text-center" style={{ padding: "12px 6px", textAlign: "center" }}
                onClick={() => { setOtherDay(true); set("date", ""); }}>
                {es ? "Otra fecha" : "Other date"}
              </button>
            </div>
            {otherDay && <input className="club-input mt-2" type="date" min={todayPR()} aria-label={es ? "Elige la fecha" : "Pick the date"} value={f.date} onChange={(e) => set("date", e.target.value)} />}
            {fieldErr.date && <FieldError>{fieldErr.date}</FieldError>}
          </div>
          <div aria-live="polite">
            <span className="club-label">{es ? "Hora" : "Time"}</span>
            {slots === null && <p className="text-sm" style={{ color: "var(--ink-light)" }}>{!f.service_id ? (es ? "Primero elige el servicio." : "Choose the service first.") : es ? "Elige el día para ver las horas libres." : "Pick a day to see open times."}</p>}
            {slots === "loading" && <p className="text-sm" style={{ color: "var(--ink-light)" }}>{es ? "Buscando horas libres…" : "Finding open times…"}</p>}
            {slots === "failed" && <FieldError>{es ? "No pudimos cargar las horas. " : "We couldn't load the times. "}<button type="button" className="underline" onClick={() => setSlotTry((n) => n + 1)}>{es ? "Intentar de nuevo" : "Try again"}</button></FieldError>}
            {Array.isArray(slots) && slots.length === 0 && <p className="club-card text-sm" style={{ color: "var(--ink)" }}>{es ? "No quedan horas ese día para este servicio. Prueba otro día o llama al " : "No times left that day for this service. Try another day or call "}{callLink}.</p>}
            {parts.map(([label, ts]) => ts.length > 0 && (
              <div key={label} role="radiogroup" aria-label={label} className="mb-3">
                <p className="text-sm mb-2" style={{ color: "var(--ink-mid)" }}>{label}</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {ts.map((t) => (
                    <button type="button" key={t} role="radio" aria-checked={time === t} className="club-option text-center tnum" style={{ padding: "12px 4px", textAlign: "center" }} onClick={() => { setTime(t); setFieldErr((p) => ({ ...p, date: "" })); }}>{timeLabel(t)}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <label className="block"><span className="club-label">{es ? "Nombre y apellido" : "Full name"}</span>
            <input className="club-input" required minLength={2} maxLength={80} autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Teléfono móvil" : "Mobile phone"}</span>
            <input ref={phoneRef} className="club-input" required type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" placeholder="(787) 000-0000"
              aria-invalid={!!fieldErr.phone} aria-describedby={fieldErr.phone ? "err-phone" : undefined} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
            {fieldErr.phone && <FieldError id="err-phone">{fieldErr.phone}</FieldError>}
          </label>
          <div aria-live="polite">
            {!promoOpen ? <button type="button" className="text-sm underline" style={{ color: "var(--ink-mid)", minHeight: 44 }} onClick={() => setPromoOpen(true)}>{es ? "¿Tienes un código de descuento?" : "Have a discount code?"}</button> : (
              <>
                <label className="block"><span className="club-label">{es ? "Código de descuento" : "Discount code"}</span>
                  <input className="club-input" autoCapitalize="characters" autoCorrect="off" autoComplete="off" maxLength={16} placeholder={es ? "Opcional" : "Optional"} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></label>
                {promoRes && (promoRes.problem ? <FieldError>{promoMsg(promoRes, es)}</FieldError> : <p className="text-sm mt-2 font-semibold" style={{ color: "var(--ink)" }}>{promoMsg(promoRes, es)}</p>)}
              </>
            )}
          </div>
          <PrefPicker value={f.pref} onChange={(v) => set("pref", v)} />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set("website", e.target.value)} style={{ position: "absolute", left: "-9999px" }} />
          <Consent optional checked={f.consent} onChange={(v) => set("consent", v)} />
          {err && <FieldError>{err} {es ? "Teléfono: " : "Phone: "}{callLink}</FieldError>}
          <div className="space-y-3">
            {deposit > 0 && <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{es ? `Este servicio pide un depósito de $${deposit}. Se descuenta del precio final y se pierde si cancelas o no llegas.` : `This service asks for a $${deposit} deposit. It comes off the final price and is not returned if you cancel or don't show up.`}</p>}
            <button className="club-btn w-full" disabled={busy || svcState === "loading"}>
              {busy ? (es ? "Guardando…" : "Saving…") : deposit > 0 ? (es ? `Seguir y pagar el depósito de $${deposit}` : `Continue and pay the $${deposit} deposit`) : es ? "Pedir esta cita" : "Request this appointment"}
            </button>
            <p className="text-sm text-center" style={{ color: "var(--ink-mid)" }}>{deposit > 0 ? (es ? "Al pagar, la hora queda reservada a tu nombre." : "Once paid, the time is reserved for you.") : es ? "El salón aprueba tu solicitud. Llama para confirmarla." : "The salon approves your request. Call to confirm it."}</p>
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

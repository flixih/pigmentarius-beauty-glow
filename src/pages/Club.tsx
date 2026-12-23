import { FormEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { withQuery } from "@/lib/query";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, Done, FieldError, useShowResult } from "@/components/club/ClubShell";
import { callFn, Row, phoneOk, errorField } from "@/lib/club";
import { FACTS } from "@/lib/home-content";
import WalletButtons from "@/components/club/WalletButtons";
import { getAttribution, saveCardToken } from "@/lib/attribution";

const REQ_KEY = "pig_card_req";

const Club = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Club Pigmentarius | Sellos y recompensas", "Únete al Club Pigmentarius: un sello por visita, recompensas y recordatorios de tus citas por texto.", "/club");
  const [f, setF] = useState({ name: "", phone: "", email: "", language: lang as string, pref: "depends", month: "", consent: false, website: "", openings: false });
  const [busy, setBusy] = useState(false);
  // The request left for the team to approve. Its secret stays on this phone so the page can come back to it.
  const [req, setReq] = useState(() => { try { return localStorage.getItem(REQ_KEY) || ""; } catch { return ""; } });
  const [ready, setReady] = useState<Row | null>(null);
  const [rejected, setRejected] = useState(false);
  const forget = () => { try { localStorage.removeItem(REQ_KEY); } catch { /* private mode */ } };
  // Asks every 3 seconds while she waits; react-query pauses it while the tab is hidden and asks again when it is back.
  const { data: status } = useQuery({
    queryKey: ["card-request", req],
    queryFn: () => callFn("club-public", { action: "request_status", request: req }),
    enabled: !!req && !ready && !rejected,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: false,
  });
  useEffect(() => {
    if (!status?.state || status.state === "pending") return;
    forget();
    if (status.state === "approved" && status.card_token) { saveCardToken(status.card_token); setReady(status); }
    else if (status.state === "rejected") setRejected(true);
    else setReq(""); // expired: back to the form
  }, [status]);
  const result = useShowResult<HTMLParagraphElement>(!!req || !!ready);
  // An invitation link (/club?ref=CODE), or one opened earlier on this phone.
  const [attr] = useState(getAttribution);
  const ref = new URLSearchParams(window.location.search).get("ref") || attr?.ref || "";
  const { data: invited } = useQuery({
    queryKey: ["ref", ref],
    queryFn: () => callFn("club-public", { action: "ref", code: ref }),
    enabled: !!ref,
    retry: false,
  });
  const [err, setErr] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const sending = useRef(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const set = (k: string, v: unknown) => { setF((p) => ({ ...p, [k]: v })); if (k === "phone") setPhoneErr(""); };
  const phoneMsg = es ? "Escribe tu número de 10 dígitos, por ejemplo (787) 555-1234." : "Enter your 10-digit number, for example (787) 555-1234.";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return; // a second tap while the first is on its way
    setErr("");
    if (!phoneOk(f.phone)) { setPhoneErr(phoneMsg); phoneRef.current?.focus(); return; }
    sending.current = true;
    setBusy(true);
    try {
      const r = await callFn("club-public", {
        action: "signup", ref, attribution: attr, wants_openings: f.openings, name: f.name, phone: f.phone, language: f.language, wants_conversation: f.pref,
        birthday_month: f.month ? Number(f.month) : null, consent: f.consent, website: f.website, email: f.email.trim(),
      });
      if (!r.request) throw new Error("no_request");
      try { localStorage.setItem(REQ_KEY, r.request); } catch { /* private mode: the page still waits while it stays open */ }
      setReq(r.request);
    } catch (e2) {
      if (errorField(e2) === "phone") { setPhoneErr(phoneMsg); phoneRef.current?.focus(); }
      else setErr(es ? "No pudimos registrarte. Intenta de nuevo o llámanos." : "We couldn't sign you up. Try again or call us.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <ClubShell eyebrow="Pigmentarius Hair & Brow Salon" title="Club" accent="Pigmentarius"
      intro={es ? "Cada visita te da un sello. Junta tus sellos y gana recompensas. Si aceptas mensajes de texto, también recibes un regalo en tu mes de cumpleaños y recordatorios de tus citas." : "Every visit earns a stamp. Collect stamps for rewards. If you accept text messages, you also get a birthday-month treat and appointment reminders."}>
      {ready ? (
        <div className="space-y-6" role="status">
          <p ref={result} tabIndex={-1} className="font-serif text-3xl outline-none" style={{ color: "var(--ink)" }}>
            {es ? `¡Tu tarjeta está lista, ${ready.first_name}!` : `Your card is ready, ${ready.first_name}!`}
          </p>
          <WalletButtons token={ready.card_token} apple={!!ready.apple} google={!!ready.wallet} />
          <Link to={`/t/${ready.card_token}`} className="club-btn club-btn-big w-full">{es ? "Abrir mi tarjeta" : "Open my card"}</Link>
          <Link to="/reservar" className="club-btn club-btn-ghost w-full">{es ? "Reservar mi próxima cita" : "Book my next visit"}</Link>
        </div>
      ) : rejected ? (
        <Done title={es ? "Lo sentimos" : "We're sorry"}
          text={es ? "No pudimos aprobar tu tarjeta. Pregunta en recepción." : "We couldn't approve your card. Please ask at the front desk."} />
      ) : req ? (
        <div className="club-card text-center py-10" role="status">
          <p ref={result} tabIndex={-1} className="font-serif text-3xl mb-3 outline-none" style={{ color: "var(--ink)" }}>{es ? "Casi lista" : "Almost ready"}</p>
          <p style={{ color: "var(--ink-mid)" }}>
            {es ? "Enséñale esta pantalla a la recepción para que aprueben tu tarjeta. Esta página se actualiza sola." : "Show this screen at the front desk so they can approve your card. This page updates by itself."}
          </p>
          <div className="club-spinner mx-auto mt-8" aria-hidden="true" />
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {invited?.valid && <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{es ? "Te invitó una clienta del Club." : "A Club member invited you."}</p>}
          <label className="block"><span className="club-label">{es ? "Nombre y apellido" : "Full name"}</span>
            <input className="club-input" required minLength={2} maxLength={80} autoComplete="name" autoCapitalize="words" enterKeyHint="next" value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Teléfono móvil" : "Mobile phone"}</span>
            <input ref={phoneRef} className="club-input" required type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" placeholder="(787) 000-0000"
              aria-invalid={!!phoneErr} aria-describedby={phoneErr ? "err-phone" : undefined} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
            {phoneErr && <FieldError id="err-phone">{phoneErr}</FieldError>}</label>
          <label className="block"><span className="club-label">{es ? "Email (opcional)" : "Email (optional)"}</span>
            <input className="club-input" type="email" inputMode="email" autoComplete="email" maxLength={200} enterKeyHint="next" value={f.email} onChange={(e) => set("email", e.target.value)} /></label>
          <label className="block"><span className="club-label">{es ? "Idioma" : "Language"}</span>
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
          <label className="flex items-start gap-3 text-xs leading-relaxed" style={{ color: "var(--ink-mid)" }}>
            <input type="checkbox" checked={f.openings} onChange={(e) => set("openings", e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
            <span>{es ? "Avísame por texto si se abre un espacio antes (necesita la casilla de mensajes de abajo)" : "Text me if an earlier spot opens up (needs the text-message box below)"}</span>
          </label>
          <Consent optional checked={f.consent} onChange={(v) => set("consent", v)} />
          <p className="text-xs leading-relaxed" style={{ color: "var(--ink-mid)" }}>
            {es ? "Usamos tu nombre y tu teléfono para crear tu tarjeta y registrar tus sellos. " : "We use your name and phone to create your card and record your stamps. "}
            <Link to="/privacidad" className="underline" style={{ color: "var(--pink-dark)" }}>{es ? "Política de privacidad" : "Privacy policy"}</Link>
          </p>
          {err && <FieldError>{err} {es ? "Teléfono: " : "Phone: "}<a href={FACTS.tel} className="underline tnum" style={{ color: "var(--pink)" }}>{FACTS.phone}</a></FieldError>}
          <button className="club-btn w-full" disabled={busy}>{busy ? (es ? "Enviando…" : "Sending…") : es ? "Unirme al Club" : "Join the Club"}</button>
        </form>
      )}
    </ClubShell>
  );
};

export default withQuery(Club);

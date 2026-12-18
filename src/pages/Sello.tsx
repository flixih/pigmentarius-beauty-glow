import { FormEvent, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { withQuery } from "@/lib/query";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell } from "@/components/club/ClubShell";
import { callFn } from "@/lib/club";
import { clearCardToken, getCardToken } from "@/lib/attribution";

// Opened by the NFC sticker or the printed QR in the salon: the client asks for today's stamp, staff approve it.
const Sello = () => {
  const [params] = useSearchParams();
  const k = params.get("k") ?? "";
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Tu sello de hoy | Club Pigmentarius", "Pide tu sello del Club Pigmentarius en el salón.", "/sello", { noindex: true });
  const [token, setToken] = useState(getCardToken);
  const [phone, setPhone] = useState("");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const sending = useRef(false);
  const { data: card, isLoading } = useQuery({
    queryKey: ["card", token],
    queryFn: () => callFn("club-public", { action: "card", token }),
    enabled: !!token,
    retry: false,
  });
  const known = !!token && !!card?.first_name;

  const ask = async (e?: FormEvent) => {
    e?.preventDefault();
    if (sending.current) return; // a second tap while the first is on its way
    sending.current = true;
    setErr("");
    setBusy(true);
    try {
      const r = await callFn("club-public", known ? { action: "checkin", k, token } : { action: "checkin", k, phone });
      if (r.state === "no_card") { clearCardToken(); setToken(""); }
      else setState(r.state);
    } catch (e2) {
      const m = (e2 as Error).message;
      setErr(m === "bad_key"
        ? (es ? "Este código ya no es válido. Pídele al equipo el código nuevo." : "This code is no longer valid. Ask the team for the new one.")
        : m === "phone"
          ? (es ? "Revisa tu número de teléfono." : "Please check your phone number.")
          : (es ? "No pudimos pedir tu sello. Avísale al equipo." : "We couldn't request your stamp. Please tell the team."));
    } finally { sending.current = false; setBusy(false); }
  };

  const MSG: Record<string, [string, string]> = {
    pending: ["Listo. Tu sello quedó pendiente; el equipo lo aprueba en un momento.", "Done. Your stamp is pending; the team will approve it in a moment."],
    already: ["Tu sello de hoy ya está pendiente. El equipo lo aprueba en un momento.", "Today's stamp is already pending. The team will approve it in a moment."],
    approved: ["Ya tienes tu sello de hoy.", "You already have today's stamp."],
    neutral: ["Si eres del Club, tu sello quedó pendiente.", "If you're a Club member, your stamp is now pending."],
  };

  return (
    <ClubShell title={es ? "Tu sello" : "Your stamp"} accent={es ? "de hoy" : "today"}
      intro={es ? "Pide tu sello aquí y el equipo del salón lo aprueba." : "Ask for your stamp here and the salon team approves it."}>
      {!k ? (
        <p role="alert" style={{ color: "var(--ink-mid)" }}>{es ? "Abre esta página acercando tu teléfono a la placa del salón o escaneando el código QR." : "Open this page by tapping your phone on the salon tag or scanning the QR code."}</p>
      ) : state ? (
        <div className="club-card text-center py-10 space-y-4" role="status">
          <p className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{es ? MSG[state]?.[0] : MSG[state]?.[1]}</p>
          {state === "neutral" ? (
            <p style={{ color: "var(--ink-mid)" }}>
              {es ? "¿Aún no eres del Club? " : "Not a Club member yet? "}
              <Link to="/club" style={{ color: "var(--pink-dark)", textDecoration: "underline" }}>{es ? "Únete aquí" : "Join here"}</Link>
            </p>
          ) : token ? (
            <Link to={`/t/${token}`} className="club-btn club-btn-ghost">{es ? "Ver mi tarjeta" : "See my card"}</Link>
          ) : null}
        </div>
      ) : token && isLoading ? (
        <p style={{ color: "var(--ink-light)" }}>{es ? "Cargando…" : "Loading…"}</p>
      ) : known ? (
        <div className="space-y-5">
          <p className="font-serif text-3xl" style={{ color: "var(--ink)" }}>{es ? `Hola, ${card.first_name}` : `Hi, ${card.first_name}`}</p>
          {err && <p role="alert" className="text-sm" style={{ color: "hsl(0 60% 40%)" }}>{err}</p>}
          <button className="club-btn w-full" disabled={busy} onClick={() => ask()}>{busy ? (es ? "Enviando…" : "Sending…") : es ? "Pedir mi sello" : "Ask for my stamp"}</button>
          <button type="button" className="block mx-auto text-sm underline" style={{ color: "var(--ink-light)" }} onClick={() => setToken("")}>
            {es ? `No soy ${card.first_name}` : `I'm not ${card.first_name}`}
          </button>
        </div>
      ) : (
        <form onSubmit={ask} className="space-y-5">
          <label className="block"><span className="club-label">{es ? "Tu teléfono móvil" : "Your mobile phone"}</span>
            <input className="club-input" required type="tel" inputMode="tel" autoComplete="tel" placeholder="(787) 000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          {err && <p role="alert" className="text-sm" style={{ color: "hsl(0 60% 40%)" }}>{err}</p>}
          <button className="club-btn w-full" disabled={busy}>{busy ? (es ? "Enviando…" : "Sending…") : es ? "Pedir mi sello" : "Ask for my stamp"}</button>
        </form>
      )}
    </ClubShell>
  );
};

export default withQuery(Sello);

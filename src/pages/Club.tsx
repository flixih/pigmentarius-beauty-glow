import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell, PrefPicker, Consent, Done, useShowResult } from "@/components/club/ClubShell";
import { callFn, Row } from "@/lib/club";
import StampCard from "@/components/club/StampCard";
import { getAttribution, saveCardToken } from "@/lib/attribution";

const Club = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Club Pigmentarius | Sellos y recompensas", "Únete al Club Pigmentarius: un sello por visita, recompensas y recordatorios de tus citas por texto.", "/club");
  const [f, setF] = useState({ name: "", phone: "", language: lang as string, pref: "depends", month: "", consent: false, website: "", openings: false });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Row | null>(null);
  const welcome = useShowResult<HTMLParagraphElement>(!!done?.card_token);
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
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const r = await callFn("club-public", {
        action: "signup", ref, attribution: attr, wants_openings: f.openings, name: f.name, phone: f.phone, language: f.language, wants_conversation: f.pref,
        birthday_month: f.month ? Number(f.month) : null, consent: f.consent, website: f.website,
      });
      if (r.card_token) saveCardToken(r.card_token);
      setDone(r);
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
done.card_token ? (
          <div className="space-y-6" role="status">
            <p ref={welcome} tabIndex={-1} className="font-serif text-3xl outline-none" style={{ color: "var(--ink)" }}>{es ? "¡Bienvenida al Club!" : "Welcome to the Club!"}</p>
            <StampCard name={done.first_name} stamps={0} total={done.stamps_goal} lang={lang} />
            <p style={{ color: "var(--ink-mid)" }}>{es ? "Esta es tu tarjeta. También te la enviamos por texto." : "This is your card. We also sent it to you by text."}</p>
            <Link to={`/t/${done.card_token}`} className="club-btn w-full">{es ? "Abrir mi tarjeta" : "Open my card"}</Link>
          </div>
        ) : (
          <Done title={es ? "¡Bienvenida al Club!" : "Welcome to the Club!"} text={es ? "Te enviamos el enlace de tu tarjeta por texto." : "We sent your card link by text."} />
        )
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {invited?.valid && <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{es ? "Te invitó una clienta del Club." : "A Club member invited you."}</p>}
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
          <label className="flex items-start gap-3 text-sm leading-relaxed" style={{ color: "var(--ink-mid)" }}>
            <input type="checkbox" checked={f.openings} onChange={(e) => set("openings", e.target.checked)} className="mt-1 w-5 h-5 flex-shrink-0" style={{ accentColor: "var(--pink)" }} />
            <span>{es ? "Avísame por texto si se abre un espacio antes" : "Text me if an earlier spot opens up"}</span>
          </label>
          <Consent checked={f.consent} onChange={(v) => set("consent", v)} />
          {err && <p role="alert" className="text-sm" style={{ color: "hsl(0 60% 40%)" }}>{err}</p>}
          <button className="club-btn w-full" disabled={busy}>{busy ? "…" : es ? "Unirme al Club" : "Join the Club"}</button>
        </form>
      )}
    </ClubShell>
  );
};

export default Club;

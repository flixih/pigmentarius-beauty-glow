import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { withQuery } from "@/lib/query";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";
import { ClubShell } from "@/components/club/ClubShell";
import StampCard from "@/components/club/StampCard";
import { callFn, fmtValue, Row } from "@/lib/club";
import { clearCardToken, getCardToken, saveCardToken } from "@/lib/attribution";

const SITE = "https://pigmentariuspr.com";

const Card = () => {
  const { token = "" } = useParams();
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Mi tarjeta | Club Pigmentarius", "Tu tarjeta de sellos del Club Pigmentarius.", "/club", { noindex: true });
  const { data, error, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["card", token],
    queryFn: () => callFn("club-public", { action: "card", token }),
    retry: false,
  });
  const [side, setSide] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);
  const [wallet, setWallet] = useState<"" | "busy" | "error">("");

  useEffect(() => {
    if (data?.first_name) saveCardToken(token);
    else if (error && (error as Error).message === "not_found" && getCardToken() === token) clearCardToken();
  }, [data, error, token]);

  if (isLoading) {
    return <ClubShell title={es ? "Tu" : "Your"} accent={es ? "tarjeta" : "card"} intro=""><p style={{ color: "var(--ink-light)" }}>{es ? "Cargando…" : "Loading…"}</p></ClubShell>;
  }
  if (!data?.first_name) {
    const missing = (error as Error | null)?.message === "not_found";
    return (
      <ClubShell title={es ? "Tarjeta no" : "Card not"} accent={es ? "encontrada" : "found"}
        intro={missing
          ? (es ? "Este enlace no corresponde a ninguna tarjeta del Club (error 404). Revisa el enlace que te llegó por texto." : "This link doesn't match any Club card (error 404). Check the link you got by text.")
          : (es ? "No pudimos cargar tu tarjeta ahora mismo. Intenta de nuevo en un momento." : "We couldn't load your card right now. Please try again in a moment.")}>
        {missing ? (
          <Link to="/club" className="club-btn w-full">{es ? "Unirme al Club" : "Join the Club"}</Link>
        ) : (
          <button type="button" className="club-btn w-full" disabled={isFetching} onClick={() => refetch()}>{isFetching ? (es ? "Cargando…" : "Loading…") : es ? "Intentar de nuevo" : "Try again"}</button>
        )}
      </ClubShell>
    );
  }

  const rewards: Row[] = data.rewards ?? [];
  // The server signs the pass for this card; the button only shows when Google Wallet is set up.
  const addToWallet = async () => {
    setWallet("busy");
    try {
      const r = await callFn("club-public", { action: "wallet", token });
      if (!r.url) throw new Error("off");
      window.location.href = r.url;
    } catch { setWallet("error"); }
  };
  const top = rewards[0];
  const hasReward = rewards.length > 0;
  const flipped = side ?? hasReward;
  const day = (iso: string) => new Intl.DateTimeFormat(es ? "es-PR" : "en-US", { timeZone: "America/Puerto_Rico", day: "numeric", month: "long" }).format(new Date(iso));
  const off = (r: Row) => (es ? `${fmtValue(r.value, r.value_type)} de descuento` : `${fmtValue(r.value, r.value_type)} off`);
  const invite = `${SITE}/club?ref=${data.referral_code}`;
  const shareText = es ? `Únete al Club Pigmentarius con mi invitación: ${invite}` : `Join Club Pigmentarius with my invitation: ${invite}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ text: shareText }); } catch { /* she closed the share sheet */ }
    } else window.open(wa, "_blank", "noopener");
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(shareText); setCopied(true); } catch { window.prompt(es ? "Copia tu invitación:" : "Copy your invitation:", shareText); }
  };

  return (
    <ClubShell title={es ? "Tu" : "Your"} accent={es ? "tarjeta" : "card"}
      intro={es ? `Hola ${data.first_name}. Cada visita te da un sello; con ${data.stamps_goal} te ganas una recompensa.` : `Hi ${data.first_name}. Every visit earns a stamp; ${data.stamps_goal} stamps earn you a reward.`}>
      <div className="space-y-8">
        <div>
          <StampCard name={data.first_name} stamps={data.stamps} total={data.stamps_goal} lang={lang} flipped={flipped}
            backTitle={es ? "¡Tienes una recompensa!" : "You have a reward!"}
            reward={top ? (es ? `${off(top)} · código ${top.code}` : `${off(top)} · code ${top.code}`) : undefined} />
          {hasReward && (
            <button type="button" className="block mx-auto mt-4 text-sm underline" style={{ color: "var(--ink-mid)" }} onClick={() => setSide(!flipped)}>
              {flipped ? (es ? "Ver mis sellos" : "See my stamps") : (es ? "Ver mi recompensa" : "See my reward")}
            </button>
          )}
        </div>

        {(data.wallet || data.apple) && (
          <div className="space-y-3">
            {data.apple && (
              <a href={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/apple-wallet/pass?t=${encodeURIComponent(token)}`} className="w-full flex items-center justify-center gap-3"
                style={{ minHeight: 52, padding: "0 24px", borderRadius: 12, background: "#000", border: "1px solid #A6A6A6", color: "#fff", fontSize: 16, fontWeight: 500 }}>
                <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true">
                  <rect x="1" y="1" width="28" height="22" rx="4" fill="#DEDBCE" />
                  <rect x="3" y="3" width="24" height="5" rx="1.5" fill="#40A5D9" />
                  <rect x="3" y="6" width="24" height="5" rx="1.5" fill="#FFB003" />
                  <rect x="3" y="9" width="24" height="5" rx="1.5" fill="#40C740" />
                  <rect x="3" y="12" width="24" height="5" rx="1.5" fill="#F26D5F" />
                  <path d="M1 14h8c1.2 0 1.6.6 2.1 1.6.8 1.5 2 2.4 3.9 2.4s3.1-.9 3.9-2.4c.5-1 .9-1.6 2.1-1.6h8v5a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4z" fill="#DEDBCE" />
                </svg>
                {es ? "Añadir a Apple Wallet" : "Add to Apple Wallet"}
              </a>
            )}
            {data.wallet && (
            <button type="button" onClick={addToWallet} disabled={wallet === "busy"} className="w-full flex items-center justify-center gap-3"
              style={{ minHeight: 52, padding: "0 24px", borderRadius: 999, background: "#1F1F1F", border: "1px solid #747775", color: "#fff", fontSize: 16, fontWeight: 500 }}>
              <svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true">
                <rect x="1" y="1" width="26" height="22" rx="5" fill="#34A853" />
                <rect x="1" y="5" width="26" height="18" rx="5" fill="#FBBC04" />
                <rect x="1" y="9" width="26" height="14" rx="5" fill="#EA4335" />
                <path d="M1 13c5 0 8 4 13 4s8-4 13-4v5a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5z" fill="#4285F4" />
              </svg>
              {wallet === "busy" ? (es ? "Abriendo…" : "Opening…") : es ? "Añadir a Google Wallet" : "Add to Google Wallet"}
            </button>
            )}
            {wallet === "error" && (
              <p role="alert" className="text-sm mt-2 text-center" style={{ color: "hsl(0 60% 40%)" }}>
                {es ? "No se pudo abrir Google Wallet. Intenta de nuevo en un momento." : "Google Wallet could not be opened. Please try again in a moment."}
              </p>
            )}
          </div>
        )}

        {hasReward && (
          <section>
            <span className="club-label">{es ? "Tus recompensas" : "Your rewards"}</span>
            <div className="space-y-2">
              {rewards.map((r) => (
                <div key={r.code} className="club-card flex items-center justify-between gap-3">
                  <div>
                    <p style={{ color: "var(--ink)" }}><strong>{off(r)}</strong></p>
                    <p className="text-sm" style={{ color: "var(--ink-light)" }}>
                      {r.expires_at ? (es ? `Válida hasta el ${day(r.expires_at)}` : `Valid until ${day(r.expires_at)}`) : (es ? "Sin fecha de vencimiento" : "No expiry date")}
                    </p>
                  </div>
                  <span className="club-chip club-chip-ok" style={{ fontSize: 14, fontWeight: 700 }}>{r.code}</span>
                </div>
              ))}
            </div>
            <p className="text-sm mt-2" style={{ color: "var(--ink-light)" }}>{es ? "Enseña el código en el salón al pagar." : "Show the code at the salon when you pay."}</p>
          </section>
        )}

        <Link to="/reservar" className="club-btn w-full">{es ? "Reservar cita" : "Book an appointment"}</Link>

        <section className="club-card space-y-3">
          <p className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{es ? "Trae a una amiga" : "Bring a friend"}</p>
          <p style={{ color: "var(--ink-mid)" }}>
            {es ? `Cuando venga por primera vez, te ganas ${data.referral_value} de descuento.` : `When she comes in for the first time, you earn ${data.referral_value} off.`}
          </p>
          <p className="text-sm" style={{ color: "var(--ink-light)" }}>{es ? "Tu código" : "Your code"}: <strong style={{ color: "var(--ink)" }}>{data.referral_code}</strong></p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="club-btn club-btn-sm" onClick={share}>{es ? "Compartir invitación" : "Share invitation"}</button>
            <a className="club-btn club-btn-sm club-btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={copy}>{copied ? (es ? "Copiada" : "Copied") : (es ? "Copiar" : "Copy")}</button>
          </div>
        </section>

        <section>
          <span className="club-label">{es ? "Guárdala en tu pantalla de inicio" : "Save it to your home screen"}</span>
          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-mid)" }}>
            {es ? "iPhone: toca Compartir y luego “Agregar a inicio”. Android: toca el menú ⋮ y luego “Agregar a pantalla principal”." : "iPhone: tap Share, then “Add to Home Screen”. Android: tap the ⋮ menu, then “Add to Home screen”."}
          </p>
        </section>
      </div>
    </ClubShell>
  );
};

export default withQuery(Card);

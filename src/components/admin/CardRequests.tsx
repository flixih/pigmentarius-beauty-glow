import { useContext, useEffect, useState } from "react";
import { callFn, db, fullName, q, Row } from "@/lib/club";
import { H, oops, ok, TeamMode, useAutoRefresh, useLoad } from "./ui";

const HOURS_12 = 12 * 3600e3;
const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60e3);
  if (m < 1) return "ahora mismo";
  if (m < 60) return `hace ${m} min`;
  return `hace ${Math.floor(m / 60)} h`;
};

/**
 * "Tarjetas por aprobar": Club cards asked for on /club that wait for the team. A card (and the client, when
 * she is new) exists only after "Aprobar". Checks for new requests every 5 seconds; shows nothing when empty.
 */
export default function CardRequests({ onCount, onChange }: { onCount?: (n: number) => void; onChange?: () => void }) {
  const team = useContext(TeamMode);
  const [busy, setBusy] = useState("");
  const { data, reload } = useLoad(() =>
    q(db.from("card_requests")
      .select("id, first_name, last_name, phone, created_at, existing_client_id, existing:clients!existing_client_id(first_name, last_name)")
      .eq("status", "pending").gte("created_at", new Date(Date.now() - HOURS_12).toISOString()).order("created_at").limit(100)));
  useAutoRefresh(reload, 5000);
  const list: Row[] = data ?? [];
  const n = list.length;
  useEffect(() => { onCount?.(n); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const decide = async (r: Row, action: "card_request_approve" | "card_request_reject") => {
    if (action === "card_request_reject" && !window.confirm(`¿Rechazar la tarjeta de ${fullName(r)}?`)) return;
    setBusy(r.id);
    try {
      await callFn("admin-api", { action, id: r.id });
      ok(action === "card_request_approve" ? "Tarjeta aprobada" : "Solicitud rechazada");
    } catch (e) { oops(e); } finally { setBusy(""); reload(); onChange?.(); }
  };

  if (!n) return null;
  return (
    <>
      {team ? <h3 className="team-sub">Tarjetas por aprobar<span className="team-count">{n}</span></h3> : <H>Tarjetas por aprobar</H>}
      <div className="space-y-3">
        {list.map((r) => (
          <div key={r.id} className="club-card">
            <p className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{fullName(r)}</p>
            <p className="text-sm mt-1 tnum" style={{ color: "var(--ink-mid)" }}>
              Teléfono termina en {String(r.phone ?? "").replace(/\D/g, "").slice(-4)} · {ago(r.created_at)}
            </p>
            {r.existing_client_id && (
              <p className="mt-2"><span className="club-chip club-chip-ok" style={{ fontSize: 14 }}>Ya es clienta: {r.existing ? fullName(r.existing) : "sí"}</span></p>
            )}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button className="club-btn club-btn-ok" style={{ minHeight: 56 }} disabled={busy === r.id} onClick={() => decide(r, "card_request_approve")}>Aprobar</button>
              <button className="club-btn club-btn-ghost" style={{ minHeight: 56 }} disabled={busy === r.id} onClick={() => decide(r, "card_request_reject")}>Rechazar</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

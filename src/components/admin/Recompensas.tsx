import { useContext, useState } from "react";
import { db, fmtDay, fmtValue, fullName, q, REWARD_TYPES, Row } from "@/lib/club";
import { redeem } from "./Clientes";
import { Empty, H, LoadState, TeamMode, oops, ok, useLoad } from "./ui";

const state = (r: Row) => (r.redeemed_at ? "redeemed" : r.expires_at && new Date(r.expires_at).getTime() < Date.now() ? "expired" : "active");
const TABS: [string, string][] = [["active", "Activas"], ["redeemed", "Canjeadas"], ["expired", "Vencidas"]];

export default function Recompensas() {
  const [tab, setTab] = useState("active");
  const [code, setCode] = useState("");
  const team = useContext(TeamMode);
  const { data, error, reload } = useLoad(() => q(db.from("rewards").select(team ? "*, clients:team_clients(first_name, last_name, phone)" : "*, clients(first_name, last_name, phone)").order("created_at", { ascending: false }).limit(500)));
  const term = code.trim().toUpperCase();
  const list = (data ?? []).filter((r: Row) => (term ? r.code.includes(term) : state(r) === tab));
  const doRedeem = async (id: string) => {
    try { await redeem(id); ok("Recompensa canjeada"); reload(); } catch (e) { oops(e); }
  };
  return (
    <div>
      <H>{team ? "Premios" : "Recompensas"}</H>
      <input className="club-input mb-3" autoCapitalize="characters" autoCorrect="off" aria-label="Buscar por código" placeholder="Buscar código (PIG-…)" value={code} onChange={(e) => setCode(e.target.value)} />
      {!term && (
        <div className="flex gap-1 mb-4" role="tablist">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className="club-tab" onClick={() => setTab(k)}>{l}</button>)}
        </div>
      )}
      <LoadState data={data} error={error} reload={reload}>
      {list.length === 0 ? <Empty>{term ? "Ningún premio con ese código." : "Nada aquí."}</Empty> : (
        <div className="space-y-2">
          {list.map((r: Row) => (
            <div key={r.id} className="club-card flex items-center justify-between gap-3">
              <div>
                <p style={{ color: "var(--ink)" }}><strong>{r.code}</strong> · {fmtValue(r.value, r.value_type)} · {REWARD_TYPES[r.type]}</p>
                <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{fullName(r.clients)}{r.clients?.phone ? ` · ${r.clients.phone}` : ""}</p>
                <p className="text-xs" style={{ color: "var(--ink-light)" }}>
                  {state(r) === "redeemed" ? `Canjeada ${fmtDay(r.redeemed_at)}` : state(r) === "expired" ? `Venció ${fmtDay(r.expires_at)}` : `Vence ${fmtDay(r.expires_at)}`}
                </p>
              </div>
              {state(r) === "active" && <button className="club-btn club-btn-sm" onClick={() => doRedeem(r.id)}>Canjear</button>}
            </div>
          ))}
        </div>
      )}
      </LoadState>
    </div>
  );
}

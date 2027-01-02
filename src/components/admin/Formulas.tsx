import { useState } from "react";
import { callFn, db, fmtDay, q, Row } from "@/lib/club";
import { Empty, oops, ok, useLoad } from "./ui";

/** Her colour and chemical formulas, newest first. Everyone on the team reads and adds; nobody has to look for a notebook. */
export default function Formulas({ clientId, limit = 50 }: { clientId: string; limit?: number }) {
  const { data, error, reload } = useLoad(() => q(db.from("client_formulas").select("id, body, created_by, created_at").eq("client_id", clientId).order("created_at", { ascending: false }).limit(limit)), [clientId]);
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await callFn("admin-api", { action: "formula_add", client_id: clientId, body: text });
      ok("Fórmula guardada");
      setText(null);
      reload();
    } catch (e) { oops(e); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      {error && !data && <Empty>No se pudieron cargar las fórmulas.</Empty>}
      {data?.length === 0 && text === null && <Empty>Todavía no tiene fórmulas guardadas.</Empty>}
      {data?.map((x: Row) => (
        <div key={x.id} className="club-card text-sm">
          <p className="whitespace-pre-wrap break-words" style={{ color: "var(--ink)" }}>{x.body}</p>
          <p className="text-xs mt-2" style={{ color: "var(--ink-light)" }}>{x.created_by === "Goldie" ? "Traída de Goldie" : `${fmtDay(x.created_at)}${x.created_by ? ` · ${x.created_by}` : ""}`}</p>
        </div>
      ))}
      {text === null ? (
        <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => setText("")}>+ Añadir fórmula</button>
      ) : (
        <div className="club-card space-y-3">
          <textarea className="club-input" autoFocus rows={4} maxLength={2000} aria-label="Fórmula nueva" placeholder="Ejemplo: 6N 20g + 6.3 20g, p20, 35 min" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-2">
            <button type="button" className="club-btn club-btn-sm" disabled={busy || !text.trim()} onClick={save}>{busy ? "Guardando…" : "Guardar fórmula"}</button>
            <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => setText(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

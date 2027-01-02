import { useState } from "react";
import { callFn, CATEGORIES, db, fmtDateTime, fullName, q, Row, todayPR } from "@/lib/club";
import { promoText } from "@/lib/promo";
import { Empty, Field, H, oops, ok, useLoad } from "./ui";

const TABS: [string, string][] = [["in", "Respuestas"], ["queued", "En cola"], ["log", "Registro"], ["campaign", "Campaña"], ["opening", "Espacio libre"]];

function Campaign() {
  const [f, setF] = useState<Row>({ date: "", message: "Hola {{name}}, este {{date}} tenemos espacios disponibles. Reserva: {{link}} -Pigmentarius", category: "", not_visited_days: "", visits: "" });
  const { data: promos } = useLoad(async () => {
    const [list, services] = await Promise.all([
      q(db.from("promos").select("*").eq("active", true).or(`ends_on.is.null,ends_on.gte.${todayPR()}`).order("code")),
      q(db.from("services").select("id, name_es")),
    ]);
    return list.map((p: Row) => ({ ...p, text: promoText(p, services.filter((s: Row) => p.service_ids.includes(s.id)).map((s: Row) => s.name_es)) }));
  });
  const [preview, setPreview] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setPreview(null); };
  const call = async (action: string) => {
    setBusy(true);
    try {
      const r = await callFn("admin-api", { action, ...f });
      if (action === "campaign_preview") setPreview(r);
      else {
        setPreview(null);
        ok(r.flush?.connected === false ? `${r.queued} textos en cola (Twilio aún no está conectado)` : r.flush?.waiting ? `${r.queued} textos saldrán en el próximo horario permitido` : `${r.queued} textos en camino`);
      }
    } catch (e) { oops(e); } finally { setBusy(false); }
  };
  return (
    <div className="club-card space-y-4">
      {(promos?.length ?? 0) > 0 && (
        <Field label="Usar una promoción"><select className="club-input" value="" onChange={(e) => { const p = promos?.find((x: Row) => x.id === e.target.value); if (p) set("message", p.text); }}>
          <option value="">Escoge para escribir el mensaje…</option>
          {promos?.map((p: Row) => <option key={p.id} value={p.id}>{p.code} · {p.title}</option>)}
        </select></Field>
      )}
      <Field label="Día de la oferta"><input className="club-input" type="date" value={f.date} onChange={(e) => set("date", e.target.value)} /></Field>
      <Field label="Mensaje"><textarea className="club-input" maxLength={500} value={f.message} onChange={(e) => set("message", e.target.value)} /></Field>
      <p className="text-xs" style={{ color: "var(--ink-light)" }}>Puedes usar {"{{name}}"}, {"{{date}}"}, {"{{link}}"} y {"{{phone}}"}. Se añade “Responde STOP…” al final.</p>
      <p className="text-xs" style={{ color: f.message.length > 115 ? "hsl(0 60% 40%)" : "var(--ink-light)" }}>{f.message.length} caracteres. Con menos de 115 cada clienta recibe un solo texto y cuesta la mitad. Al enviar se quitan los emojis y la tilde de á, í, ó, ú.</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Servicio (opcional)"><select className="club-input" value={f.category} onChange={(e) => set("category", e.target.value)}>
          <option value="">Todas</option>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></Field>
        <Field label="Sin visitar en (días)"><input className="club-input" type="number" min={0} value={f.not_visited_days} onChange={(e) => set("not_visited_days", e.target.value)} /></Field>
      </div>
      <Field label="¿Quiénes?"><select className="club-input" value={f.visits} onChange={(e) => set("visits", e.target.value)}><option value="">Todas las que aceptan textos</option><option value="once">Solo las que vinieron una vez</option></select></Field>
      <button className="club-btn club-btn-ghost w-full" disabled={busy} onClick={() => call("campaign_preview")}>Ver destinatarias</button>
      {preview && (
        <div className="space-y-3">
          <p style={{ color: "var(--ink)" }}><strong>{preview.count}</strong> clientas lo recibirán{preview.skipped ? ` · ${preview.skipped} se saltan por haber recibido una oferta en los últimos 7 días` : ""}.</p>
          {preview.names?.length > 0 && <p className="text-sm" style={{ color: "var(--ink-light)" }}>{preview.names.join(", ")}{preview.count > preview.names.length ? "…" : ""}</p>}
          {preview.sample && <p className="club-card text-sm" style={{ background: "var(--cream-alt)", color: "var(--ink)" }}>{preview.sample}</p>}
          <button className="club-btn w-full" disabled={busy || !preview.count} onClick={() => call("campaign_send")}>Enviar a {preview.count}</button>
        </div>
      )}
    </div>
  );
}

function Opening() {
  const [f, setF] = useState<Row>({ date: todayPR(), time: "", category: "" });
  const [preview, setPreview] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setPreview(null); };
  const call = async (action: string) => {
    setBusy(true);
    try {
      const r = await callFn("admin-api", { action, ...f });
      if (action === "opening_preview") setPreview(r);
      else {
        setPreview(null);
        ok(r.waiting ? `${r.queued} textos saldrán en el próximo horario permitido` : `${r.queued} textos enviados o en cola`);
      }
    } catch (e) { oops(e); } finally { setBusy(false); }
  };
  return (
    <div className="club-card space-y-4">
      <p className="text-sm" style={{ color: "var(--ink-light)" }}>Se cancela una cita y queda un espacio: avísale a las clientas que pidieron enterarse. Cada una recibe como mucho un aviso al día.</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Día"><input className="club-input" type="date" min={todayPR()} value={f.date} onChange={(e) => set("date", e.target.value)} /></Field>
        <Field label="Hora"><input className="club-input" placeholder="2:00 PM" maxLength={20} value={f.time} onChange={(e) => set("time", e.target.value)} /></Field>
      </div>
      <Field label="Servicio (opcional)"><select className="club-input" value={f.category} onChange={(e) => set("category", e.target.value)}>
        <option value="">Cualquiera</option>
        {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></Field>
      <button className="club-btn club-btn-ghost w-full" disabled={busy || !f.date || !f.time.trim()} onClick={() => call("opening_preview")}>Ver destinatarias</button>
      {preview && (
        <div className="space-y-3">
          <p style={{ color: "var(--ink)" }}><strong>{preview.count}</strong> clientas lo recibirán{preview.skipped ? ` · ${preview.skipped} ya recibieron un aviso hoy` : ""}.</p>
          {preview.names?.length > 0 && <p className="text-sm" style={{ color: "var(--ink-light)" }}>{preview.names.join(", ")}{preview.count > preview.names.length ? "…" : ""}</p>}
          {preview.sample && <p className="club-card text-sm" style={{ background: "var(--cream-alt)", color: "var(--ink)" }}>{preview.sample}</p>}
          <button className="club-btn w-full" disabled={busy || !preview.count} onClick={() => call("opening_send")}>Enviar a {preview.count}</button>
        </div>
      )}
    </div>
  );
}

export default function Mensajes() {
  const [tab, setTab] = useState("in");
  const { data, reload } = useLoad(async () => {
    if (tab === "campaign" || tab === "opening") return [];
    let qq = db.from("sms_messages").select("*, clients(first_name, last_name)").order("created_at", { ascending: false }).limit(200);
    if (tab === "in") qq = qq.eq("direction", "in");
    if (tab === "queued") qq = qq.eq("status", "queued");
    return q(qq);
  }, [tab]);
  const flush = async () => {
    try {
      const r = await callFn("send-sms", { action: "flush" });
      ok(r.connected === false ? "Twilio aún no está conectado; siguen en cola" : `${r.sent} enviados${r.failed ? ` · ${r.failed} fallaron` : ""}${r.quiet ? " · los de clientas esperan al horario permitido" : ""}`);
      reload();
    } catch (e) { oops(e); }
  };
  return (
    <div>
      <H right={tab === "queued" ? <button className="club-btn club-btn-sm" onClick={flush}>Enviar en cola</button> : undefined}>Mensajes</H>
      <div className="flex gap-1 mb-4 overflow-x-auto no-scroll" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className="club-tab" onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "campaign" ? <Campaign /> : tab === "opening" ? <Opening /> : !data ? <Empty>Cargando…</Empty> : data.length === 0 ? <Empty>Nada aquí.</Empty> : (
        <div className="space-y-2">
          {data.map((m: Row) => (
            <div key={m.id} className="club-card text-sm">
              <p className="text-xs mb-1" style={{ color: "var(--ink-light)" }}>
                {m.direction === "in" ? "De" : "Para"} {m.clients ? fullName(m.clients) : m.phone} · {fmtDateTime(m.created_at)} · {m.type} · {m.status}
                {m.send_after && m.status === "queued" ? ` · sale ${fmtDateTime(m.send_after)}` : ""}
              </p>
              <p style={{ color: "var(--ink)" }}>{m.body}</p>
              {m.error && <p className="text-xs mt-1" style={{ color: "hsl(0 60% 40%)" }}>{m.error === "twilio_not_connected" ? "Esperando a que conectes Twilio" : m.error}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

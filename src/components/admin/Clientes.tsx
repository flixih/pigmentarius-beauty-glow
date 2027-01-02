import { FormEvent, useContext, useState } from "react";
import { callFn, cleanSearch, CONV, db, fmtDateTime, fmtDay, fmtValue, fullName, q, REWARD_TYPES, Row, STATUS } from "@/lib/club";
import Formulas from "./Formulas";
import { ConvBadge, Empty, Field, H, LoadState, TeamMode, oops, ok, useAutoRefresh, useLoad } from "./ui";

const isActive = (r: Row) => !r.redeemed_at && (!r.expires_at || new Date(r.expires_at).getTime() > Date.now());
export const redeem = async (id: string) => {
  await callFn("admin-api", { action: "redeem_reward", id });
};

function Profile({ id, onBack }: { id: string; onBack: () => void }) {
  const team = useContext(TeamMode);
  const { data, error, reload } = useLoad(async () => {
    const [client, appts, rewards, sms, ctx] = await Promise.all([
      q<Row>(db.from(team ? "team_clients" : "clients").select("*").eq("id", id).single()),
      q(db.from("appointments").select(team ? "*, services(name_es), staff(name)" : "*, services(name_es), staff(name), price:appointment_prices(price)").eq("client_id", id).order("start_at", { ascending: false, nullsFirst: true }).limit(30)),
      q(db.from("rewards").select("*").eq("client_id", id).order("created_at", { ascending: false })),
      // Texts are for owners only; the team dashboard never asks for them.
      team ? Promise.resolve([] as Row[]) : q(db.from("sms_messages").select("*").eq("client_id", id).order("created_at", { ascending: false }).limit(40)),
      callFn("admin-api", { action: "team_context" }),
    ]);
    return { client, appts, rewards, sms, goal: ctx.stamps_for_reward, cardUrl: client.card_token ? `${ctx.origin}/t/${client.card_token}` : "" };
  }, [id]);
  useAutoRefresh(reload);
  const [edit, setEdit] = useState<Row | null>(null);
  const [text, setText] = useState("");
  const [gift, setGift] = useState<Row | null>(null);
  if (!data) {
    return (
      <div>
        <button className="text-sm underline mt-4" style={{ color: "var(--ink-light)" }} onClick={onBack}>← Clientas</button>
        <LoadState data={data} error={error} reload={reload}>{null}</LoadState>
      </div>
    );
  }
  const c = edit ?? data.client;
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); ok(msg); reload(); } catch (e) { oops(e); }
  };
  const save = () => run(async () => {
    const client: Row = {
      first_name: c.first_name, last_name: c.last_name ?? "", language: c.language, wants_conversation: c.wants_conversation,
    };
    if (!team) Object.assign(client, { email: c.email ?? "", notes: c.notes ?? "", birthday_month: c.birthday_month ? Number(c.birthday_month) : null });
    await callFn("admin-api", { action: "update_client", client_id: id, client });
    setEdit(null);
  }, "Guardado");
  const set = (k: string, v: unknown) => setEdit({ ...c, [k]: v });
  const addStamp = async () => {
    try {
      const r = await callFn("admin-api", { action: "manual_stamp", client_id: id });
      ok(r.already ? "Ya tenía su visita de hoy; no se añadió otro sello" : "Sello añadido");
      reload();
    } catch (e) { oops(e); }
  };
  const optedIn = data.client.sms_opt_in && !data.client.sms_opted_out_at;

  return (
    <div>
      <button className="text-sm underline mt-4" style={{ color: "var(--ink-light)" }} onClick={onBack}>← Clientas</button>
      <H>{fullName(data.client)}</H>
      <div className="flex flex-wrap gap-2 mb-4">
        <ConvBadge v={data.client.wants_conversation} />
        <span className="club-chip">⭐ {data.client.stamps} de {data.goal}</span>
        <span className="club-chip">{data.client.visit_count} visitas</span>
        <span className={`club-chip ${optedIn ? "club-chip-ok" : "club-chip-bad"}`}>{optedIn ? "Recibe textos" : "Sin textos"}</span>
        {data.client.phone && <a className="club-chip" href={`tel:${data.client.phone}`}>{data.client.phone}</a>}
        {data.client.referral_code && <span className="club-chip" title="Su código para invitar amigas">Invita con {data.client.referral_code}</span>}
        {data.client.wants_openings && <span className="club-chip">Quiere avisos de espacios</span>}
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className="club-btn club-btn-sm" onClick={addStamp}>Añadir sello</button>
        {data.cardUrl && (
          <>
            <button className="club-btn club-btn-sm club-btn-ghost" onClick={async () => {
              try { await navigator.clipboard.writeText(data.cardUrl); ok("Enlace copiado"); } catch { window.prompt("Copia el enlace:", data.cardUrl); }
            }}>Copiar enlace de su tarjeta</button>
            {optedIn && <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => run(() => callFn("admin-api", { action: "send_card", client_id: id }), "Tarjeta enviada o en cola")}>Enviarle su tarjeta por texto</button>}
          </>
        )}
      </div>

      <div className="club-card space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Nombre"><input className="club-input" value={c.first_name} onChange={(e) => set("first_name", e.target.value)} /></Field>
          <Field label="Apellido"><input className="club-input" value={c.last_name ?? ""} onChange={(e) => set("last_name", e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Preferencia"><select className="club-input" value={c.wants_conversation} onChange={(e) => set("wants_conversation", e.target.value)}>
            {Object.entries(CONV).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.es}</option>)}
          </select></Field>
          <Field label="Idioma"><select className="club-input" value={c.language} onChange={(e) => set("language", e.target.value)}>
            <option value="es">Español</option><option value="en">English</option>
          </select></Field>
        </div>
        {!team && <div className="grid grid-cols-2 gap-2">
          <Field label="Email"><input className="club-input" type="email" value={c.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Mes de cumpleaños"><input className="club-input" type="number" inputMode="numeric" min={1} max={12} value={c.birthday_month ?? ""} onChange={(e) => set("birthday_month", e.target.value)} /></Field>
        </div>}
        {!team && <Field label="Notas (solo las ves tú)"><textarea className="club-input" value={c.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></Field>}
        {edit && <button className="club-btn club-btn-sm" onClick={save}>Guardar cambios</button>}
      </div>

      <H>Fórmulas</H>
      <Formulas clientId={id} />

      <H right={!team && <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => setGift({ description: "", value: 10, value_type: "percent", valid_days: 30, notify: true })}>+ Regalo</button>}>{team ? "Premios" : "Recompensas"}</H>
      {gift && (
        <div className="club-card space-y-3 mb-3">
          <Field label="Motivo"><input className="club-input" value={gift.description} onChange={(e) => setGift({ ...gift, description: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Valor"><input className="club-input" type="number" min={1} value={gift.value} onChange={(e) => setGift({ ...gift, value: e.target.value })} /></Field>
            <Field label="Tipo"><select className="club-input" value={gift.value_type} onChange={(e) => setGift({ ...gift, value_type: e.target.value })}><option value="percent">%</option><option value="amount">$</option></select></Field>
            <Field label="Días"><input className="club-input" type="number" min={1} value={gift.valid_days} onChange={(e) => setGift({ ...gift, valid_days: e.target.value })} /></Field>
          </div>
          <label className="flex gap-2 text-sm" style={{ color: "var(--ink-mid)" }}><input type="checkbox" checked={gift.notify} onChange={(e) => setGift({ ...gift, notify: e.target.checked })} /> Enviarle el código por texto</label>
          <div className="flex gap-2">
            <button className="club-btn club-btn-sm" onClick={() => run(async () => { await callFn("admin-api", { action: "manual_reward", client_id: id, ...gift }); setGift(null); }, "Recompensa creada")}>Crear</button>
            <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => setGift(null)}>Cerrar</button>
          </div>
        </div>
      )}
      {data.rewards.length === 0 ? <Empty>Sin recompensas.</Empty> : (
        <div className="space-y-2">
          {data.rewards.map((r: Row) => (
            <div key={r.id} className="club-card flex items-center justify-between gap-3">
              <div>
                <p style={{ color: "var(--ink)" }}><strong>{r.code}</strong> · {fmtValue(r.value, r.value_type)} · {REWARD_TYPES[r.type]}</p>
                <p className="text-xs" style={{ color: "var(--ink-light)" }}>{r.redeemed_at ? `Canjeada ${fmtDay(r.redeemed_at)}` : isActive(r) ? `Vence ${fmtDay(r.expires_at)}` : "Vencida"}</p>
              </div>
              {isActive(r) && <button className="club-btn club-btn-sm" onClick={() => run(() => redeem(r.id), "Canjeada")}>Canjear</button>}
            </div>
          ))}
        </div>
      )}

      <H>Visitas</H>
      {data.appts.length === 0 ? <Empty>Sin citas.</Empty> : (
        <div className="space-y-2">
          {data.appts.map((a: Row) => (
            <div key={a.id} className="club-card text-sm" style={{ color: "var(--ink-mid)" }}>
              {a.start_at ? fmtDateTime(a.start_at) : `Pidió ${a.preferred_date ?? ""}`} · {a.services?.name_es ?? "—"} · {a.staff?.name ?? "—"} · {STATUS[a.status]}{a.price?.price ? ` · $${Number(a.price.price)}` : ""}
            </div>
          ))}
        </div>
      )}

      {!team && <H>Textos</H>}
      {!team && optedIn && (
        <div className="flex gap-2 mb-3">
          <input className="club-input" placeholder="Escribe un texto…" maxLength={320} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="club-btn" disabled={!text.trim()} onClick={() => run(async () => { await callFn("send-sms", { action: "send", client_id: id, body: text }); setText(""); }, "Texto enviado o en cola")}>Enviar</button>
        </div>
      )}
      {team ? null : data.sms.length === 0 ? <Empty>Sin mensajes.</Empty> : (
        <div className="space-y-2">
          {data.sms.map((m: Row) => (
            <div key={m.id} className="club-card text-sm" style={{ marginLeft: m.direction === "out" ? "12%" : 0, marginRight: m.direction === "in" ? "12%" : 0, background: m.direction === "in" ? "var(--cream-alt)" : "var(--white)" }}>
              <p style={{ color: "var(--ink)" }}>{m.body}</p>
              <p className="text-xs mt-1" style={{ color: "var(--ink-light)" }}>{fmtDateTime(m.created_at)} · {m.status}{m.error ? ` · ${m.error}` : ""}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Clientes({ initialSearch = "", initialId = "" }: { initialSearch?: string; initialId?: string }) {
  const team = useContext(TeamMode);
  const [term, setTerm] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [sel, setSel] = useState<string | null>(initialId || null);
  const [add, setAdd] = useState<Row | null>(null);
  // The owner asked for a list of clients who haven't come in a while, to write to them.
  const [view, setView] = useState<"" | "away" | "once">("");
  const away = view !== "";
  const { data, error, reload } = useLoad(async () => {
    const s = cleanSearch(search);
    let qq = view === "once"
      ? db.from("clients").select("*").eq("visit_count", 1).order("last_visit_at", { ascending: false }).limit(500)
      : view === "away" ? db.from("clients").select("*").lt("last_visit_at", new Date(Date.now() - 60 * 864e5).toISOString()).order("last_visit_at", { ascending: false }).limit(300)
      : db.from(team ? "team_clients" : "clients").select("*").order("last_visit_at", { ascending: false, nullsFirst: false }).limit(50);
    if (s) qq = qq.or(`first_name.ilike.%${s}%,last_name.ilike.%${s}%,phone.ilike.%${s}%`);
    return q(qq);
  }, [search, view]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const r = await callFn("admin-api", { action: "create_client", client: add });
      ok("Clienta guardada");
      setAdd(null);
      reload();
      setSel(r.client.id);
    } catch (err) { oops(err); }
  };

  if (sel) return <Profile id={sel} onBack={() => { setSel(null); reload(); }} />;
  return (
    <div>
      <H right={<button className="club-btn club-btn-sm" onClick={() => setAdd({ first_name: "", last_name: "", phone: "", wants_conversation: "depends", source: "walk-in", sms_opt_in: false })}>{team ? "+ Clienta nueva" : "+ Walk-in"}</button>}>Clientas</H>
      {add && (
        <form onSubmit={create} className="club-card space-y-3 mb-4">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Nombre"><input className="club-input" required value={add.first_name} onChange={(e) => setAdd({ ...add, first_name: e.target.value })} /></Field>
            <Field label="Apellido"><input className="club-input" value={add.last_name} onChange={(e) => setAdd({ ...add, last_name: e.target.value })} /></Field>
          </div>
          <Field label="Teléfono"><input className="club-input" required type="tel" value={add.phone} onChange={(e) => setAdd({ ...add, phone: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Preferencia"><select className="club-input" value={add.wants_conversation} onChange={(e) => setAdd({ ...add, wants_conversation: e.target.value })}>
              {Object.entries(CONV).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.es}</option>)}
            </select></Field>
            <Field label="Cómo llegó"><select className="club-input" value={add.source} onChange={(e) => setAdd({ ...add, source: e.target.value })}>
              <option value="walk-in">Walk-in</option><option value="referral">Referida</option><option value="instagram">Instagram</option><option value="website">Página web</option>
            </select></Field>
          </div>
          <label className="flex items-start gap-2 text-sm" style={{ color: "var(--ink-mid)" }}>
            <input type="checkbox" className="mt-1" checked={add.sms_opt_in} onChange={(e) => setAdd({ ...add, sms_opt_in: e.target.checked })} />
            La clienta dio su consentimiento verbal para recibir textos
          </label>
          <div className="flex gap-2"><button className="club-btn club-btn-sm">Guardar</button><button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => setAdd(null)}>Cerrar</button></div>
        </form>
      )}
      <form className="flex gap-2 mb-4" onSubmit={(e) => { e.preventDefault(); setSearch(term); }}>
        <input className="club-input" aria-label="Buscar clienta" placeholder={team ? "Nombre" : "Nombre o teléfono"} value={term} onChange={(e) => setTerm(e.target.value)} />
        <button className="club-btn club-btn-ghost">Buscar</button>
      </form>
      {!team && (
        <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Qué clientas ver">
          <button className={`club-btn club-btn-sm${away ? " club-btn-ghost" : ""}`} aria-pressed={!away} onClick={() => setView("")}>Todas</button>
          <button className={`club-btn club-btn-sm${view === "once" ? "" : " club-btn-ghost"}`} aria-pressed={view === "once"} onClick={() => setView("once")}>Vinieron una sola vez</button>
          <button className={`club-btn club-btn-sm${view === "away" ? "" : " club-btn-ghost"}`} aria-pressed={view === "away"} onClick={() => setView("away")}>Hace más de 60 días que no vienen</button>
        </div>
      )}
      {away && <p className="text-sm mb-3" style={{ color: "var(--ink-mid)" }}>Las más recientes primero. Toca una para ver su teléfono y escribirle.</p>}
      <LoadState data={data} error={error} reload={reload}>
        {data?.length === 0 ? <Empty>{away ? "No hay clientas en esta lista." : search ? "No aparece ninguna clienta con ese nombre o teléfono." : "No hay clientas."}</Empty> : (
          <div className="space-y-2">
            {data?.map((c: Row) => (
              <button key={c.id} className="club-option flex items-center justify-between gap-3" onClick={() => setSel(c.id)}>
                <span><span style={{ color: "var(--ink)" }}>{fullName(c)}</span><br /><span className="text-sm" style={{ color: "var(--ink-light)" }}>{c.phone ? `${c.phone} · ` : ""}{c.visit_count} visitas · ⭐ {c.stamps}{away && c.last_visit_at ? ` · última: ${fmtDay(c.last_visit_at)}` : ""}</span></span>
                <ConvBadge v={c.wants_conversation} />
              </button>
            ))}
          </div>
        )}
      </LoadState>
    </div>
  );
}

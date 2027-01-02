import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { callFn, CATEGORIES, db, q, Row } from "@/lib/club";
import { Empty, Field, H, oops, ok, useLoad } from "./ui";
import IntakeBlock from "./Intake";
import AppleWalletBlock from "./AppleWallet";

const FIELDS: [string, string, string][] = [
  ["texts_enabled", "Textos a las clientas (todos)", "bool"], ["promos_enabled", "Ofertas y descuentos por texto", "bool"],
  ["second_visit_enabled", "Premio por la 2ª visita", "bool"], ["review_ask_enabled", "Pedir reseña una hora después de la cita", "bool"],
  ["capacity_week", "Clientas a la vez · martes a jueves", "number"], ["capacity_weekend", "Clientas a la vez · viernes y sábado", "number"],
  ["second_visit_value", "2ª visita · valor", "number"], ["second_visit_value_type", "2ª visita · tipo", "vt"], ["second_visit_valid_days", "2ª visita · días válidos", "number"],
  ["stamps_for_reward", "Sellos para recompensa", "number"], ["loyalty_reward_value", "Sellos · valor", "number"], ["loyalty_reward_value_type", "Sellos · tipo", "vt"], ["loyalty_valid_days", "Sellos · días válidos", "number"],
  ["birthday_reward_value", "Cumpleaños · valor", "number"], ["birthday_reward_value_type", "Cumpleaños · tipo", "vt"],
  ["winback_after_days", "Te extrañamos · tras días sin visita", "number"], ["winback_value", "Te extrañamos · valor", "number"], ["winback_value_type", "Te extrañamos · tipo", "vt"], ["winback_valid_days", "Te extrañamos · días válidos", "number"],
  ["referral_value", "Trae a una amiga · valor", "number"], ["referral_value_type", "Trae a una amiga · tipo", "vt"], ["referral_valid_days", "Trae a una amiga · días válidos", "number"],
  ["quiet_hours_start", "Enviar textos desde", "time"], ["quiet_hours_end", "Enviar textos hasta", "time"],
  ["owner_alert_phone", "Celular de la dueña para alertas (+1787…)", "tel"], ["sms_from_number", "Número de Twilio que envía (+1…)", "tel"],
  ["google_review_url", "Enlace de reseñas de Google", "text"], ["salon_phone", "Teléfono del salón", "text"], ["salon_address", "Dirección en los textos", "text"], ["booking_link", "Enlace para reservar", "text"],
];

function useRow(init: Row) {
  const [r, setR] = useState<Row>(init);
  useEffect(() => setR(init), [init]);
  return [r, (k: string, v: unknown) => setR((p) => ({ ...p, [k]: v }))] as const;
}
const save = async (table: string, key: string, row: Row, patch: Row, reload?: () => void) => {
  try { await q(db.from(table).update(patch).eq(key, row[key])); ok("Guardado"); reload?.(); } catch (e) { oops(e); }
};

function SettingsForm({ init }: { init: Row }) {
  const [s, set] = useRow(init);
  const submit = () => {
    const patch: Row = {};
    FIELDS.forEach(([k, , t]) => { patch[k] = t === "number" ? Number(s[k]) : s[k] === "" ? null : s[k]; });
    save("settings", "id", s, patch);
  };
  const hook = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/sms-inbound?token=${s.inbound_webhook_token}`;
  return (
    <div className="club-card space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {FIELDS.map(([k, label, t]) => (
          <Field key={k} label={label}>
            {t === "bool" ? (
              <select className="club-input" value={s[k] ? "1" : "0"} onChange={(e) => set(k, e.target.value === "1")}><option value="0">Apagado</option><option value="1">Prendido</option></select>
            ) : t === "vt" ? (
              <select className="club-input" value={s[k]} onChange={(e) => set(k, e.target.value)}><option value="percent">% de descuento</option><option value="amount">$ de descuento</option></select>
            ) : (
              <input className="club-input" type={t} value={s[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
            )}
          </Field>
        ))}
      </div>
      <button className="club-btn" onClick={submit}>Guardar ajustes</button>
      <Field label="Dirección para las respuestas (pégala en Twilio → “A message comes in”)">
        <input className="club-input" readOnly value={hook} onFocus={(e) => e.target.select()} />
      </Field>
    </div>
  );
}

/** Days the salon is closed: online booking skips them. */
function ClosedDates({ init, reload }: { init: Row; reload: () => void }) {
  const [d, setD] = useState("");
  const dates: string[] = [...(init.closed_dates ?? [])].map((x: string) => x.slice(0, 10)).sort();
  const put = (closed_dates: string[]) => save("settings", "id", init, { closed_dates }, reload);
  const label = (x: string) => new Intl.DateTimeFormat("es-PR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${x}T12:00:00Z`));
  return (
    <div className="club-card space-y-3">
      <div className="flex flex-wrap gap-2">
        {dates.length === 0 && <Empty>No hay días cerrados.</Empty>}
        {dates.map((x) => <button key={x} type="button" className="club-chip" aria-label={`Quitar ${label(x)}`} onClick={() => put(dates.filter((y) => y !== x))}>{label(x)} ✕</button>)}
      </div>
      <div className="flex gap-2">
        <input className="club-input" type="date" aria-label="Día cerrado" value={d} onChange={(e) => setD(e.target.value)} />
        <button className="club-btn" disabled={!d} onClick={() => { put([...new Set([...dates, d])]); setD(""); }}>Añadir</button>
      </div>
    </div>
  );
}

function NfcBlock({ init }: { init: string }) {
  const [key, setKey] = useState(init);
  const [qr, setQr] = useState("");
  const url = `https://pigmentariuspr.com/sello?k=${key}`;
  useEffect(() => {
    QRCode.toDataURL(url, { width: 900, margin: 2, errorCorrectionLevel: "M" }).then(setQr).catch(oops);
  }, [url]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); ok("Enlace copiado"); } catch { window.prompt("Copia el enlace:", url); }
  };
  const rotate = async () => {
    if (!window.confirm("¿Cambiar la clave? Las placas NFC y los códigos QR que ya tienes dejarán de funcionar y tendrás que imprimir y grabar los nuevos.")) return;
    try { const r = await callFn("admin-api", { action: "rotate_tag_key" }); setKey(r.key); ok("Clave nueva lista"); } catch (e) { oops(e); }
  };
  return (
    <div className="club-card space-y-3">
      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>La clienta acerca su teléfono a la placa o escanea el código, pide su sello y tú lo apruebas en “Hoy”.</p>
      <Field label="Enlace de la placa y del código QR"><input className="club-input" readOnly value={url} onFocus={(e) => e.target.select()} /></Field>
      {qr && <img src={qr} alt="Código QR para pedir el sello en el salón" width={220} height={220} style={{ border: "1px solid hsl(var(--border))", borderRadius: 8 }} />}
      <div className="flex flex-wrap gap-2">
        {qr && <a className="club-btn club-btn-sm" href={qr} download="pigmentarius-sello-qr.png">Descargar QR (PNG)</a>}
        <button className="club-btn club-btn-sm club-btn-ghost" onClick={copy}>Copiar enlace</button>
        <button className="club-btn club-btn-sm club-btn-ghost" onClick={rotate}>Cambiar clave</button>
      </div>
      <p className="text-xs" style={{ color: "var(--ink-light)" }}>Para la placa NFC: copia el enlace y grábalo en la calcomanía con la app gratuita NFC Tools (Escribir → Añadir registro → URL).</p>
    </div>
  );
}

function StaffRow({ init, reload }: { init: Row; reload: () => void }) {
  const [r, set] = useRow(init);
  const toggle = (c: string) => set("services", r.services.includes(c) ? r.services.filter((x: string) => x !== c) : [...r.services, c]);
  return (
    <div className="club-card space-y-3">
      <div className="flex gap-2 items-center">
        <input className="club-input" value={r.name} onChange={(e) => set("name", e.target.value)} />
        <label className="flex items-center gap-1 text-sm whitespace-nowrap" style={{ color: "var(--ink-mid)" }}><input type="checkbox" checked={r.active} onChange={(e) => set("active", e.target.checked)} /> Activa</label>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={r.services.includes(k)} className={`club-chip ${r.services.includes(k) ? "club-chip-ok" : ""}`} onClick={() => toggle(k)}>{v}</button>
        ))}
      </div>
      <button className="club-btn club-btn-sm" onClick={() => save("staff", "id", r, { name: r.name, active: r.active, services: r.services }, reload)}>Guardar</button>
    </div>
  );
}

function ServiceRow({ init, reload }: { init: Row; reload: () => void }) {
  const [r, set] = useRow(init);
  return (
    <div className="club-card space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input className="club-input" aria-label="Nombre en español" value={r.name_es} onChange={(e) => set("name_es", e.target.value)} />
        <input className="club-input" aria-label="Nombre en inglés" value={r.name_en} onChange={(e) => set("name_en", e.target.value)} />
      </div>
      <div className="grid grid-cols-3 gap-2 items-end">
        <Field label="Categoría"><select className="club-input" value={r.category} onChange={(e) => set("category", e.target.value)}>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></Field>
        <Field label="Volver en (días)"><input className="club-input" type="number" min={1} value={r.rebook_after_days} onChange={(e) => set("rebook_after_days", e.target.value)} /></Field>
        <label className="flex items-center gap-1 text-sm pb-3" style={{ color: "var(--ink-mid)" }}><input type="checkbox" checked={r.active} onChange={(e) => set("active", e.target.checked)} /> Activo</label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
        <Field label="Dura (minutos)"><input className="club-input" type="number" min={5} max={480} step={5} value={r.duration_min ?? ""} onChange={(e) => set("duration_min", e.target.value)} /></Field>
        <Field label="Depósito ($)"><input className="club-input" type="number" min={0} step={1} value={r.deposit_amount ?? 0} onChange={(e) => set("deposit_amount", e.target.value)} /></Field>
        <Field label="Precio que se ve"><input className="club-input" placeholder="Desde $65" value={r.price_label ?? ""} onChange={(e) => set("price_label", e.target.value)} /></Field>
        <label className="flex items-center gap-1 text-sm pb-3" style={{ color: "var(--ink-mid)" }}><input type="checkbox" checked={!!r.online} onChange={(e) => set("online", e.target.checked)} /> Se reserva en la página</label>
      </div>
      <button className="club-btn club-btn-sm" onClick={() => save("services", "id", r, { duration_min: r.duration_min ? Number(r.duration_min) : null, deposit_amount: Number(r.deposit_amount) || 0, price_label: String(r.price_label ?? "").trim() || null, online: !!r.online, name_es: r.name_es, name_en: r.name_en, category: r.category, rebook_after_days: Number(r.rebook_after_days), active: r.active }, reload)}>Guardar</button>
    </div>
  );
}

function TemplateRow({ init }: { init: Row }) {
  const [r, set] = useRow(init);
  return (
    <div className="club-card space-y-2">
      <p className="club-label">{r.key}</p>
      <textarea className="club-input" aria-label={`${r.key} en español`} value={r.body_es} onChange={(e) => set("body_es", e.target.value)} />
      <textarea className="club-input" aria-label={`${r.key} en inglés`} value={r.body_en} onChange={(e) => set("body_en", e.target.value)} />
      <button className="club-btn club-btn-sm" onClick={() => save("sms_templates", "key", r, { body_es: r.body_es, body_en: r.body_en, updated_at: new Date().toISOString() })}>Guardar</button>
    </div>
  );
}

const ROLES: Record<string, string> = { owner: "Dueña", staff: "Empleada" };
const TEAM_URL = "https://pigmentariuspr.com/equipo";

/** Who can sign in: owners use this panel and /equipo; employees only /equipo. The database keeps at least one owner. */
function TeamAccounts({ admins, reload }: { admins: Row[]; reload: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const owners = admins.filter((a) => a.role === "owner").length;
  const run = async (p: PromiseLike<{ data: unknown; error: { message: string } | null }>, msg: string) => {
    try { await q(p); ok(msg); } catch (e) { oops(e); }
    reload();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(TEAM_URL); ok("Enlace copiado"); } catch { window.prompt("Copia el enlace:", TEAM_URL); }
  };
  return (
    <div className="space-y-2">
      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
        La dueña entra a este panel y al del equipo. La empleada solo entra al panel del equipo: ve las citas, los nombres, las fórmulas y los premios, pero no ve teléfonos, precios, ajustes ni textos.
      </p>
      {admins.map((a) => {
        const lastOwner = a.role === "owner" && owners <= 1;
        return (
          <div key={a.email} className="club-card flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="min-w-0 break-all" style={{ color: "var(--ink)" }}>{a.email}</span>
            <span className="flex items-center gap-3">
              <select className="club-input" style={{ width: "auto" }} aria-label={`Rol de ${a.email}`} value={a.role} disabled={lastOwner}
                onChange={(e) => run(db.from("admins").update({ role: e.target.value }).eq("email", a.email), "Guardado")}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {lastOwner ? <span style={{ color: "var(--ink-light)" }}>Única dueña</span> : (
                <button className="underline" style={{ color: "var(--ink-light)" }} onClick={() => {
                  if (window.confirm(`¿Quitar el acceso de ${a.email}?`)) run(db.from("admins").delete().eq("email", a.email), "Acceso quitado");
                }}>Quitar</button>
              )}
            </span>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <input className="club-input" style={{ flex: "1 1 220px", width: "auto" }} type="email" aria-label="Correo de la persona" placeholder="correo@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select className="club-input" style={{ width: "auto" }} aria-label="Rol" value={role} onChange={(e) => setRole(e.target.value)}>
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="club-btn" disabled={!email.includes("@")} onClick={() => { run(db.from("admins").insert({ email: email.trim().toLowerCase(), role }), "Persona añadida"); setEmail(""); }}>Añadir</button>
      </div>
      <Field label="Enlace del panel del equipo (ábrelo en el iPad del salón)">
        <input className="club-input" readOnly value={TEAM_URL} onFocus={(e) => e.target.select()} />
      </Field>
      <button className="club-btn club-btn-sm club-btn-ghost" onClick={copy}>Copiar enlace</button>
      <p className="text-xs" style={{ color: "var(--ink-light)" }}>Cada persona crea su cuenta en ese enlace con el mismo correo que añadiste aquí y confirma el correo que le llega.</p>
    </div>
  );
}

export default function Ajustes() {
  const { data, reload } = useLoad(async () => {
    const [settings, staff, services, templates, admins] = await Promise.all([
      q<Row>(db.from("settings").select("*").single()),
      q(db.from("staff").select("*").order("created_at")),
      q(db.from("services").select("*").order("sort_order")),
      q(db.from("sms_templates").select("*").order("key")),
      q(db.from("admins").select("*").order("created_at")),
    ]);
    return { settings, staff, services, templates, admins };
  });
  const [name, setName] = useState("");
  const [open, setOpen] = useState("");
  if (!data) return <Empty>Cargando…</Empty>;
  const run = async (p: PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
    try { await q(p); reload(); } catch (e) { oops(e); }
  };
  const Fold = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
    <>
      <H right={<button className="text-sm underline" style={{ color: "var(--ink-light)" }} onClick={() => setOpen(open === id ? "" : id)}>{open === id ? "Cerrar" : "Abrir"}</button>}>{title}</H>
      {open === id && children}
    </>
  );
  return (
    <div>
      <H>Ajustes</H>
      <SettingsForm init={data.settings} />

      <H>Días cerrados</H>
      <ClosedDates init={data.settings} reload={reload} />

      <H>Placa NFC y código QR</H>
      <NfcBlock init={data.settings.stamp_tag_key} />

      <H>Formulario de la dueña</H>
      <IntakeBlock token={data.settings.intake_token} />

      <AppleWalletBlock />

      <H>Equipo</H>
      <TeamAccounts admins={data.admins} reload={reload} />

      <H>Estilistas</H>
      <div className="space-y-3">
        {data.staff.map((s: Row) => <StaffRow key={s.id} init={s} reload={reload} />)}
        <div className="flex gap-2">
          <input className="club-input" placeholder="Nombre de la estilista" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="club-btn" disabled={!name.trim()} onClick={() => { run(db.from("staff").insert({ name: name.trim() })); setName(""); }}>Añadir</button>
        </div>
      </div>

      <Fold id="services" title="Servicios, duración y depósitos">
        <div className="space-y-3">
          {data.services.map((s: Row) => <ServiceRow key={s.id} init={s} reload={reload} />)}
          <button className="club-btn club-btn-ghost" onClick={() => run(db.from("services").insert({ name_es: "Nuevo servicio", name_en: "New service", category: "cut", sort_order: data.services.length + 1 }))}>+ Añadir servicio</button>
        </div>
      </Fold>

      <Fold id="templates" title="Textos">
        <p className="text-sm mb-3" style={{ color: "var(--ink-light)" }}>Arriba español, abajo inglés. Deja las palabras entre llaves como están: se cambian solas por el nombre, la fecha o el código.</p>
        <div className="space-y-3">{data.templates.map((t: Row) => <TemplateRow key={t.key} init={t} />)}</div>
      </Fold>
    </div>
  );
}

import { FormEvent, useContext, useState } from "react";
import { apptsOverlap, askedFor, callFn, cleanSearch, CONV, dayRange, db, fmtDay, fmtTime, fmtValue, fromLocalInput, fullName, prDate, q, Row, STATUS, todayPR, toLocalInput } from "@/lib/club";
import { ChevronRight, UserRound, X } from "lucide-react";
import { inkOn, svcColor, svcMinutes } from "@/lib/look";
import { dayWarnings } from "@/lib/limits";
import { ConvBadge, Field, StatusChip, TeamMode, oops, ok, useLoad } from "./ui";

const HOUR: Record<string, string> = { morning: "09:00", midday: "12:00", afternoon: "14:00" };

// Steps that are hard to take back ask first.
const ASK: Record<string, string> = { no_show: "¿Marcar que la clienta no vino?", cancelled: "¿Cancelar esta cita?" };

export const ApptCard = ({ a, onChange, onEdit, showDay, clash }: { a: Row; onChange: () => void; onEdit: (a: Row) => void; showDay?: boolean; clash?: boolean }) => {
  const team = useContext(TeamMode);
  const [busy, setBusy] = useState(false);
  const act = async (status: string) => {
    if (ASK[status] && !window.confirm(ASK[status])) return;
    setBusy(true);
    try {
      await callFn("admin-api", { action: "set_status", id: a.id, status });
      onChange();
    } catch (e) { oops(e); } finally { setBusy(false); }
  };
  const open = ["confirmed", "arrived", "rescheduling"].includes(a.status);
  const unconfirmed = a.status === "confirmed" && !a.confirmed_by_client;
  const urgent = unconfirmed && a.reminder_sent_at && a.start_at && new Date(a.start_at).getTime() - Date.now() < 3 * 3600e3;
  return (
    <div className={`club-card ${urgent || a.status === "rescheduling" ? "club-card-alert" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-serif text-xl leading-tight" style={{ color: "var(--ink)" }}>
            {showDay ? `${fmtDay(a.start_at)} · ` : ""}{fmtTime(a.start_at)} · {fullName(a.clients)}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>
            {a.services?.name_es ?? "Sin servicio"} · {a.staff?.name ?? "Sin asignar"}{a.clients?.phone && <> · <a href={`tel:${a.clients.phone}`} style={{ color: "var(--pink)" }}>{a.clients.phone}</a></>}{a.price?.price ? ` · $${Number(a.price.price)}` : ""}
          </p>
        </div>
        <button className={team ? "club-btn club-btn-sm club-btn-ghost flex-shrink-0" : "text-xs underline flex-shrink-0"} style={{ color: "var(--ink-light)" }} onClick={() => onEdit(a)}>Editar</button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        <ConvBadge v={a.clients?.wants_conversation} />
        <StatusChip s={a.status} />
        {a.payments?.[0] && <span className="club-chip club-chip-ok">Depósito pagado{a.payments[0].amount ? ` · $${Number(a.payments[0].amount)}` : ""} · {a.payments[0].provider === "stripe" ? "tarjeta" : "ATH Móvil"}</span>}
        {a.promo && <span className="club-chip club-chip-ok">Código {a.promo.code} · {fmtValue(a.promo.value, a.promo.value_type)} menos</span>}
        {clash && <span className="club-chip club-chip-bad">Se cruza con otra cita</span>}
        {a.status === "confirmed" && (
          <span className={`club-chip ${a.confirmed_by_client ? "club-chip-ok" : urgent ? "club-chip-bad" : ""}`}>
            {a.confirmed_by_client ? "Clienta confirmó" : urgent ? "Sin confirmar · llamar" : "Sin confirmar"}
          </span>
        )}
      </div>
      {a.notes && <p className="text-sm mt-2" style={{ color: "var(--ink-mid)" }}>{a.notes}</p>}
      {open && (
        <div className={team ? "team-actions mt-4" : "flex flex-wrap gap-2 mt-4"}>
          {a.status !== "arrived" && <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => act("arrived")}>Llegó</button>}
          <button className="club-btn club-btn-sm" disabled={busy} onClick={() => act("completed")}>Completada</button>
          <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => act("no_show")}>{team ? "No vino" : "No-show"}</button>
          <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => act("cancelled")}>Cancelar</button>
        </div>
      )}
    </div>
  );
};

/** `walkIn`: the client is in the salon without an appointment; it is saved as arrived, starting now. */
export default function AppointmentForm({ appt, date, time, staffId, walkIn, onDone, onCancel }: { appt?: Row | null; date?: string; time?: string; staffId?: string; walkIn?: boolean; onDone: () => void; onCancel: () => void }) {
  const { data: opts } = useLoad(async () => ({
    services: await q(db.from("services").select("*").eq("active", true).order("sort_order")),
    staff: await q(db.from("staff").select("*").eq("active", true).order("name")),
    promos: await q(db.from("promos").select("*").eq("active", true).or(`ends_on.is.null,ends_on.gte.${todayPR()}`).order("code")),
  }));
  const [client, setClient] = useState<Row | null>(appt?.clients ?? null);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<Row[] | null>(null);
  const [nc, setNc] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<Row>({
    service_id: appt?.service_id ?? "", staff_id: appt?.staff_id ?? staffId ?? "", notes: appt?.notes ?? "", promo_code: appt?.promo?.code ?? "",
    start: walkIn ? toLocalInput(new Date().toISOString()) : appt?.start_at ? toLocalInput(appt.start_at) : appt?.preferred_date ? `${appt.preferred_date}T${HOUR[appt.preferred_window] ?? "09:00"}` : `${date ?? todayPR()}T${time ?? "09:00"}`,
    duration: appt?.start_at && appt?.end_at ? Math.round((new Date(appt.end_at).getTime() - new Date(appt.start_at).getTime()) / 60000) : svcMinutes(appt?.service_id) ?? 60,
    status: walkIn ? "arrived" : appt && appt.status !== "requested" ? appt.status : "confirmed",
  });
  // Warns (never blocks) when the chosen stylist already has someone at that time.
  const day = String(f.start).slice(0, 10);
  const { data: sameDay } = useLoad<Row[]>(async () => {
    if (!f.staff_id || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
    const [a, b] = dayRange(day);
    return q(db.from("appointments").select("id, start_at, end_at, clients(first_name, last_name)").eq("staff_id", f.staff_id)
      .in("status", ["confirmed", "arrived", "rescheduling"]).gte("start_at", a).lte("start_at", b).order("start_at"));
  }, [f.staff_id, day]);
  const mine = (() => {
    const s = Date.parse(`${f.start}:00-04:00`);
    if (isNaN(s)) return null;
    return { start_at: new Date(s).toISOString(), end_at: new Date(s + Number(f.duration || 60) * 60000).toISOString() };
  })();
  const clashes = mine && f.staff_id && ["confirmed", "arrived", "rescheduling"].includes(f.status)
    ? (sameDay ?? []).filter((o) => o.id !== appt?.id && apptsOverlap(mine, o)) : [];
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));
  // Picking a service fills in its usual length, as Goldie does.
  const pickService = (id: string) => setF((p) => ({ ...p, service_id: id, duration: (!appt?.start_at && (opts?.services.find((s: Row) => s.id === id)?.duration_min ?? svcMinutes(id))) || p.duration }));
  const [adding, setAdding] = useState(false);
  const endLabel = (() => {
    const s = Date.parse(`${f.start}:00-04:00`);
    return isNaN(s) ? "" : fmtTime(new Date(s + Number(f.duration || 60) * 60000).toISOString());
  })();
  const color = svcColor(f.service_id);

  const doSearch = async () => {
    const s = cleanSearch(search);
    if (!s) return;
    try {
      setFound(await q(db.from("team_clients").select("*").or(`first_name.ilike.%${s}%,last_name.ilike.%${s}%,phone.ilike.%${s}%`).limit(8)));
    } catch (e) { oops(e); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!client && !nc) return oops(new Error("Elige o crea una clienta"));
    setBusy(true);
    try {
      const start_at = walkIn ? new Date().toISOString() : fromLocalInput(f.start);
      const end_at = new Date(new Date(start_at).getTime() + Number(f.duration || 60) * 60000).toISOString();
      // The owner's limits (brows per day, latest start, rest time): warn, and let the person decide.
      if (!walkIn) {
        const [from, to] = dayRange(prDate(start_at));
        const [day, off] = await Promise.all([
          q(db.from("appointments").select("id, service_id, staff_id, start_at, end_at, status").gte("start_at", from).lte("start_at", to).limit(300)),
          q(db.from("time_off").select("staff_id").lt("start_at", end_at).gt("end_at", start_at).limit(50)),
        ]);
        const warn = dayWarnings({ id: appt?.id, service_id: f.service_id || null, staff_id: f.staff_id || null, start_at, end_at }, day as Row[]);
        if ((off as Row[]).some((o) => !o.staff_id)) warn.push("El salón está marcado como cerrado a esa hora.");
        else if (f.staff_id && (off as Row[]).some((o) => o.staff_id === f.staff_id)) warn.push("Esa estilista tiene tiempo libre a esa hora.");
        if (warn.length && !window.confirm(`${warn.join("\n")}\n\n¿Guardar la cita de todos modos?`)) { setBusy(false); return; }
      }
      await callFn("admin-api", {
        action: "save_appointment", id: appt?.id, client_id: client?.id, new_client: client ? null : nc,
        service_id: f.service_id || null, staff_id: f.staff_id || null, start_at, end_at, status: f.status, notes: f.notes, promo_code: f.promo_code,
      });
      ok(walkIn ? "Visita guardada" : f.status === "confirmed" ? "Cita guardada. Se envía la confirmación por texto." : "Cita guardada");
      onDone();
    } catch (err) { oops(err); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="club-card space-y-4 g-form">
      <div className="g-form-head">
        <button type="button" className="g-icon" aria-label="Cerrar" onClick={onCancel}><X size={24} /></button>
        <p className="g-form-title">{walkIn ? "Llegó sin cita" : appt ? (appt.status === "requested" ? "Confirmar solicitud" : "Editar cita") : "Nueva cita"}</p>
        <button className="g-save" disabled={busy}>{busy ? "…" : "Guardar"}</button>
      </div>
      <p className="g-sec">Clienta</p>
      {appt?.status === "requested" && (
        <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
          Pidió: {askedFor(appt)}
        </p>
      )}
      {client ? (
        <div className="flex items-center justify-between gap-3">
          <div><p style={{ color: "var(--ink)" }}>{fullName(client)}</p><p className="text-sm" style={{ color: "var(--ink-light)" }}>{client.phone}</p></div>
          {!appt && <button type="button" className="text-xs underline" style={{ color: "var(--ink-light)" }} onClick={() => setClient(null)}>Cambiar</button>}
        </div>
      ) : nc ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Nombre"><input className="club-input" required value={nc.first_name} onChange={(e) => setNc({ ...nc, first_name: e.target.value })} /></Field>
            <Field label="Apellido"><input className="club-input" value={nc.last_name} onChange={(e) => setNc({ ...nc, last_name: e.target.value })} /></Field>
          </div>
          <Field label="Teléfono"><input className="club-input" required type="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></Field>
          <Field label="Preferencia"><select className="club-input" value={nc.wants_conversation} onChange={(e) => setNc({ ...nc, wants_conversation: e.target.value })}>
            {Object.entries(CONV).map(([k, c]) => <option key={k} value={k}>{c.icon} {c.es}</option>)}
          </select></Field>
          <label className="flex items-start gap-2 text-sm" style={{ color: "var(--ink-mid)" }}>
            <input type="checkbox" className="mt-1" checked={!!nc.sms_opt_in} onChange={(e) => setNc({ ...nc, sms_opt_in: e.target.checked })} />
            La clienta dio su consentimiento verbal para recibir textos
          </label>
          <button type="button" className="text-xs underline" style={{ color: "var(--ink-light)" }} onClick={() => setNc(null)}>Buscar clienta existente</button>
        </div>
      ) : !adding ? (
        <button type="button" className="g-row" onClick={() => setAdding(true)}>
          <UserRound size={22} aria-hidden="true" /> <span>Añadir clienta</span> <ChevronRight size={20} aria-hidden="true" />
        </button>
      ) : (
        <div className="space-y-2">
          <Field label="Buscar clienta">
            <div className="flex gap-2">
              <input className="club-input" autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); doSearch(); } }} />
              <button type="button" className="club-btn club-btn-ghost" onClick={doSearch}>Buscar</button>
            </div>
          </Field>
          {found?.map((c) => (
            <button type="button" key={c.id} className="club-option" onClick={() => setClient(c)}>{fullName(c)}{c.phone ? ` · ${c.phone}` : c.last_visit_at ? ` · última visita ${fmtDay(c.last_visit_at)}` : ""}</button>
          ))}
          {found && found.length === 0 && <p className="text-sm" style={{ color: "var(--ink-light)" }}>No aparece.</p>}
          <button type="button" className="text-sm underline" style={{ color: "var(--pink)" }}
            onClick={() => setNc({ first_name: "", last_name: "", phone: /\d{3}/.test(search) ? search : "", wants_conversation: "depends", sms_opt_in: false, source: "walk-in" })}>
            + Crear clienta nueva
          </button>
        </div>
      )}
      <p className="g-sec">Servicio</p>
      <div className="g-svc" style={{ background: f.service_id ? color : undefined, color: f.service_id ? inkOn(color) : undefined }}>
        <select className="club-input" aria-label="Servicio" value={f.service_id} onChange={(e) => pickService(e.target.value)}>
          <option value="">Elegir servicio…</option>
          {opts?.services.map((s: Row) => <option key={s.id} value={s.id}>{s.name_es}</option>)}
        </select>
        {f.service_id && <span className="g-svc-min">{f.duration} min</span>}
      </div>
      <Field label="Estilista"><select className="club-input" value={f.staff_id} onChange={(e) => set("staff_id", e.target.value)}>
        <option value="">Sin asignar</option>
        {opts?.staff.map((s: Row) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select></Field>
      {walkIn ? (
        <Field label="Minutos"><input className="club-input" type="number" inputMode="numeric" min={15} step={15} value={f.duration} onChange={(e) => set("duration", e.target.value)} /></Field>
      ) : (
        <>
          <p className="g-sec">Fecha y hora</p>
          <div className="g-when">
            <input className="club-input" required type="date" aria-label="Fecha" value={String(f.start).slice(0, 10)} onChange={(e) => e.target.value && set("start", `${e.target.value}T${String(f.start).slice(11, 16) || "09:00"}`)} />
            <input className="club-input" required type="time" step={900} aria-label="Hora" value={String(f.start).slice(11, 16)} onChange={(e) => e.target.value && set("start", `${String(f.start).slice(0, 10)}T${e.target.value}`)} />
            <span className="g-when-end" aria-label={`Termina a las ${endLabel}`}>→ {endLabel}</span>
          </div>
          <Field label="Minutos"><input className="club-input" type="number" inputMode="numeric" min={15} step={15} value={f.duration} onChange={(e) => set("duration", e.target.value)} /></Field>
          <Field label="Estado"><select className="club-input" value={f.status} onChange={(e) => set("status", e.target.value)}>
            {Object.entries(STATUS).filter(([k]) => k !== "requested").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></Field>
        </>
      )}
      {clashes.length > 0 && (
        <p role="status" className="club-card club-card-alert text-sm" style={{ color: "var(--ink)" }}>
          Ojo: esta estilista ya tiene a {clashes.map((o) => `${fullName(o.clients)} a las ${fmtTime(o.start_at)}`).join(", ")}. Puedes guardarla igual.
        </p>
      )}
      {((opts?.promos.length ?? 0) > 0 || f.promo_code) && (
        <Field label="Código de promoción"><select className="club-input" value={f.promo_code} onChange={(e) => set("promo_code", e.target.value)}>
          <option value="">Ninguno</option>
          {f.promo_code && !opts?.promos.some((p: Row) => p.code === f.promo_code) && <option value={f.promo_code}>{f.promo_code}</option>}
          {opts?.promos.map((p: Row) => <option key={p.id} value={p.code}>{p.code} · {fmtValue(p.value, p.value_type)} menos · {p.title}</option>)}
        </select></Field>
      )}
      <p className="g-sec">Notas</p>
      <textarea className="club-input" aria-label="Notas" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      <button className="club-btn w-full" disabled={busy}>{busy ? "…" : "Guardar"}</button>
    </form>
  );
}

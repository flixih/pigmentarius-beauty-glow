import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import { addDays, callFn, Row } from "@/lib/club";
import { Field, oops, ok } from "@/components/admin/ui";

/** Blocks time on the calendar, like Goldie's "Time off" and "Personal event". Online booking respects it. */
export default function TiempoLibre({ kind, date, staff, onDone, onCancel }: { kind: "time_off" | "personal"; date: string; staff: Row[]; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState({ staff_id: kind === "personal" ? staff.find((s) => s.name === "Windy")?.id ?? "" : "", from: date, to: date, all: kind === "time_off", start: "12:00", end: "13:00", note: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const to = f.to < f.from ? f.from : f.to;
    setBusy(true);
    try {
      await callFn("admin-api", {
        action: "time_off_save", kind, staff_id: f.staff_id || null, note: f.note,
        start_at: `${f.from}T${f.all ? "00:00" : f.start}:00-04:00`, end_at: f.all ? `${addDays(to, 1)}T00:00:00-04:00` : `${f.from}T${f.end}:00-04:00`,
      });
      ok(kind === "personal" ? "Evento guardado" : "Tiempo libre guardado");
      onDone();
    } catch (err) { oops(err); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="club-card space-y-4 g-form">
      <div className="g-form-head">
        <button type="button" className="g-icon" aria-label="Cerrar" onClick={onCancel}><X size={24} /></button>
        <p className="g-form-title">{kind === "personal" ? "Evento personal" : "Tiempo libre"}</p>
        <button className="g-save" disabled={busy}>{busy ? "…" : "Guardar"}</button>
      </div>
      {kind === "personal" && <Field label="¿Qué es?"><input className="club-input" required maxLength={200} placeholder="Ejemplo: cita médica" value={f.note} onChange={(e) => set("note", e.target.value)} /></Field>}
      <Field label="¿Para quién?"><select className="club-input" value={f.staff_id} onChange={(e) => set("staff_id", e.target.value)}>
        <option value="">Todo el salón (cerrado)</option>
        {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select></Field>
      <label className="flex items-center gap-3" style={{ color: "var(--ink)", minHeight: 44 }}>
        <input type="checkbox" className="w-5 h-5" checked={f.all} onChange={(e) => set("all", e.target.checked)} /> Todo el día
      </label>
      {f.all ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Desde"><input className="club-input" required type="date" value={f.from} onChange={(e) => { set("from", e.target.value); if (f.to < e.target.value) set("to", e.target.value); }} /></Field>
          <Field label="Hasta"><input className="club-input" required type="date" min={f.from} value={f.to} onChange={(e) => set("to", e.target.value)} /></Field>
        </div>
      ) : (
        <>
          <Field label="Día"><input className="club-input" required type="date" value={f.from} onChange={(e) => set("from", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Empieza"><input className="club-input" required type="time" step={900} value={f.start} onChange={(e) => set("start", e.target.value)} /></Field>
            <Field label="Termina"><input className="club-input" required type="time" step={900} value={f.end} onChange={(e) => set("end", e.target.value)} /></Field>
          </div>
        </>
      )}
      {kind === "time_off" && <Field label="Nota (opcional)"><input className="club-input" maxLength={200} value={f.note} onChange={(e) => set("note", e.target.value)} /></Field>}
      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Las clientas no podrán reservar en ese tiempo por la página. Las citas que ya están puestas no se mueven.</p>
      <button className="club-btn w-full" disabled={busy}>{busy ? "…" : "Guardar"}</button>
    </form>
  );
}

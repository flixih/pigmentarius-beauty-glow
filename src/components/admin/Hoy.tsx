import { useState } from "react";
import { callFn, dayRange, db, fmtDateTime, fullName, q, Row, todayPR, WINDOWS } from "@/lib/club";
import AppointmentForm, { ApptCard } from "./AppointmentForm";
import { ConvBadge, Empty, H, oops, useLoad } from "./ui";

const SEL = "*, clients(*), services(*), staff(*)";

export default function Hoy() {
  const [edit, setEdit] = useState<Row | null>(null);
  const { data, reload } = useLoad(async () => {
    const [a, b] = dayRange(todayPR());
    const [requests, today, moving, low] = await Promise.all([
      q(db.from("appointments").select(SEL).eq("status", "requested").order("created_at")),
      q(db.from("appointments").select(SEL).neq("status", "requested").gte("start_at", a).lte("start_at", b).order("start_at")),
      q(db.from("appointments").select(SEL).eq("status", "rescheduling").order("start_at")),
      q(db.from("feedback").select("*, clients(*)").lte("rating", 3).eq("owner_followed_up", false).order("created_at", { ascending: false })),
    ]);
    return { requests, today, moving: moving.filter((m: Row) => !today.some((t: Row) => t.id === m.id)), low };
  });
  const done = () => { setEdit(null); reload(); };
  const reject = async (id: string) => {
    try { await callFn("admin-api", { action: "set_status", id, status: "cancelled" }); reload(); } catch (e) { oops(e); }
  };
  const followed = async (id: string) => {
    try { await q(db.from("feedback").update({ owner_followed_up: true }).eq("id", id)); reload(); } catch (e) { oops(e); }
  };

  if (edit) return <AppointmentForm appt={edit} onDone={done} onCancel={() => setEdit(null)} />;
  if (!data) return <Empty>Cargando…</Empty>;

  return (
    <div>
      {data.low.length > 0 && (
        <>
          <H>Llamar hoy · calificación baja</H>
          <div className="space-y-3">
            {data.low.map((fb: Row) => (
              <div key={fb.id} className="club-card club-card-alert">
                <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(fb.clients)} · {fb.rating} de 5</p>
                <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>
                  <a href={`tel:${fb.clients?.phone}`} style={{ color: "var(--pink)" }}>{fb.clients?.phone}</a> · {fmtDateTime(fb.created_at)}
                </p>
                {fb.comment && <p className="text-sm mt-2" style={{ color: "var(--ink-mid)" }}>“{fb.comment}”</p>}
                <button className="club-btn club-btn-sm mt-3" onClick={() => followed(fb.id)}>Ya la llamé</button>
              </div>
            ))}
          </div>
        </>
      )}

      {data.moving.length > 0 && (
        <>
          <H>Quieren cambiar su cita</H>
          <div className="space-y-3">{data.moving.map((a: Row) => <ApptCard key={a.id} a={a} showDay onChange={reload} onEdit={setEdit} />)}</div>
        </>
      )}

      <H>Solicitudes pendientes</H>
      {data.requests.length === 0 ? <Empty>No hay solicitudes.</Empty> : (
        <div className="space-y-3">
          {data.requests.map((a: Row) => (
            <div key={a.id} className="club-card">
              <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(a.clients)}</p>
              <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>
                {a.services?.name_es ?? "—"} · {a.preferred_date ?? "—"} · {WINDOWS[a.preferred_window]?.es ?? "—"} · <a href={`tel:${a.clients?.phone}`} style={{ color: "var(--pink)" }}>{a.clients?.phone}</a>
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <ConvBadge v={a.clients?.wants_conversation} />
                <button className="club-btn club-btn-sm" onClick={() => setEdit(a)}>Confirmar</button>
                <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => reject(a.id)}>Rechazar</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <H>Citas de hoy</H>
      {data.today.length === 0 ? <Empty>No hay citas hoy.</Empty> : (
        <div className="space-y-3">{data.today.map((a: Row) => <ApptCard key={a.id} a={a} onChange={reload} onEdit={setEdit} />)}</div>
      )}
    </div>
  );
}

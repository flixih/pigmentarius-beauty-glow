import { useState } from "react";
import { callFn, dayRange, db, fmtDateTime, fmtTime, fullName, q, Row, todayPR, WINDOWS } from "@/lib/club";
import AppointmentForm, { ApptCard } from "./AppointmentForm";
import { ConvBadge, Empty, H, oops, ok, useLoad } from "./ui";
import CardRequests from "./CardRequests";

const SEL = "*, clients(*), services(*), staff(*)";

export default function Hoy() {
  const [edit, setEdit] = useState<Row | null>(null);
  const { data, reload } = useLoad(async () => {
    const [a, b] = dayRange(todayPR());
    const [requests, today, moving, low, checkins] = await Promise.all([
      q(db.from("appointments").select(SEL).eq("status", "requested").order("created_at")),
      q(db.from("appointments").select(SEL).neq("status", "requested").gte("start_at", a).lte("start_at", b).order("start_at")),
      q(db.from("appointments").select(SEL).eq("status", "rescheduling").order("start_at")),
      q(db.from("feedback").select("*, clients(*)").lte("rating", 3).eq("owner_followed_up", false).order("created_at", { ascending: false })),
      q(db.from("checkins").select("*, clients(first_name, last_name, stamps)").eq("status", "pending").order("created_at")),
    ]);
    return { requests, today, moving: moving.filter((m: Row) => !today.some((t: Row) => t.id === m.id)), low, checkins };
  });
  const done = () => { setEdit(null); reload(); };
  const reject = async (id: string) => {
    try { await callFn("admin-api", { action: "set_status", id, status: "cancelled" }); reload(); } catch (e) { oops(e); }
  };
  const [busy, setBusy] = useState("");
  const decide = async (id: string, action: "checkin_approve" | "checkin_reject") => {
    setBusy(id);
    try {
      const r = await callFn("admin-api", { action, id });
      ok(action === "checkin_reject" ? "Sello rechazado" : r.already ? "Ya tenía su visita de hoy; no se añadió otro sello" : "Sello aprobado");
      reload();
    } catch (e) { oops(e); reload(); } finally { setBusy(""); }
  };
  const followed = async (id: string) => {
    try { await callFn("admin-api", { action: "feedback_followed_up", id }); reload(); } catch (e) { oops(e); }
  };

  if (edit) return <AppointmentForm appt={edit} onDone={done} onCancel={() => setEdit(null)} />;
  if (!data) return <Empty>Cargando…</Empty>;

  return (
    <div>
      <CardRequests />
      {data.checkins.length > 0 && (
        <>
          <H>Sellos pendientes</H>
          <div className="space-y-3">
            {data.checkins.map((ck: Row) => (
              <div key={ck.id} className="club-card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(ck.clients)}</p>
                  <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Pidió su sello a las {fmtTime(ck.created_at)}</p>
                </div>
                <div className="flex gap-2">
                  <button className="club-btn club-btn-sm" disabled={busy === ck.id} onClick={() => decide(ck.id, "checkin_approve")}>Aprobar</button>
                  <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy === ck.id} onClick={() => decide(ck.id, "checkin_reject")}>Rechazar</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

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

      <H>Solicitudes nuevas</H>
      {data.requests.length === 0 ? <Empty>No hay solicitudes nuevas.</Empty> : (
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

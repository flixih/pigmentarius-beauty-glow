import { useState } from "react";
import { askedFor, callFn, dayRange, db, fmtDateTime, fmtTime, fullName, overlapIds, q, Row, TEAM_APPT_SEL as SEL, todayPR } from "@/lib/club";
import { ApptCard } from "@/components/admin/AppointmentForm";
import { ConvBadge, Empty, LoadState, oops, ok, useAutoRefresh, useLoad } from "@/components/admin/ui";
import CardRequests from "@/components/admin/CardRequests";
import { useTeamUI } from "./context";

const Title = ({ children, n }: { children: string; n?: number }) => (
  <h3 className="team-sub">{children}{n ? <span className="team-count">{n}</span> : null}</h3>
);

export default function TeamHoy() {
  const { openAppt, tick, bump, fresh } = useTeamUI();
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState("");
  const [cards, setCards] = useState(0);
  const { data, error, reload } = useLoad(async () => {
    const [a, b] = dayRange(todayPR());
    const [requests, today, moving, low, checkins, staff] = await Promise.all([
      q(db.from("appointments").select(SEL).eq("status", "requested").is("hold_until", null).order("created_at")),
      q(db.from("appointments").select(SEL).neq("status", "requested").gte("start_at", a).lte("start_at", b).order("start_at")),
      q(db.from("appointments").select(SEL).eq("status", "rescheduling").order("start_at")),
      q(db.from("feedback").select("*, clients:team_clients(*)").lte("rating", 3).eq("owner_followed_up", false).order("created_at", { ascending: false })),
      q(db.from("checkins").select("*, clients:team_clients(first_name, last_name, stamps)").eq("status", "pending").order("created_at")),
      q(db.from("staff").select("id, name").eq("active", true).order("name")),
    ]);
    return { requests, today, moving, low, checkins, staff };
  }, [tick]);
  useAutoRefresh(reload);

  const run = async (id: string, fn: () => Promise<unknown>, msg?: (r: Row) => string) => {
    setBusy(id);
    try { const r = (await fn()) as Row; if (msg) ok(msg(r)); } catch (e) { oops(e); } finally { setBusy(""); bump(); }
  };
  const reject = (a: Row) => {
    if (!window.confirm(`¿Rechazar la solicitud de ${fullName(a.clients)}?`)) return;
    run(a.id, () => callFn("admin-api", { action: "set_status", id: a.id, status: "cancelled" }), () => "Solicitud rechazada");
  };
  const decide = (id: string, action: "checkin_approve" | "checkin_reject") =>
    run(id, () => callFn("admin-api", { action, id }),
      (r) => (action === "checkin_reject" ? "Sello rechazado" : r.already ? "Ya tenía su visita de hoy; no se añadió otro sello" : "Sello aprobado"));
  const called = (id: string) => run(id, () => callFn("admin-api", { action: "feedback_followed_up", id }), () => "Anotado");

  const d = data;
  const todo = d ? cards + d.requests.length + d.checkins.length + d.moving.length + d.low.length : 0;
  const clash = overlapIds(d?.today ?? []);
  const list = (d?.today ?? []).filter((a: Row) => (who === "" ? true : who === "none" ? !a.staff_id : a.staff_id === who));

  return (
    <LoadState data={data} error={error} reload={reload}>
      {d && (
        <div className="team-cols">
          <section aria-label="Por atender">
            <h2 className="team-h">Por atender{todo > 0 && <span className="team-count">{todo}</span>}</h2>
            <CardRequests onCount={setCards} onChange={bump} />
            {todo === 0 && <Empty>Nada pendiente. Las tarjetas, las solicitudes y los sellos nuevos aparecen aquí solos.</Empty>}

            {d.requests.length > 0 && (
              <>
                <Title n={d.requests.length}>Solicitudes nuevas</Title>
                <div className="space-y-3">
                  {d.requests.map((a: Row) => (
                    <div key={a.id} className={`club-card ${fresh.has(a.id) ? "team-new" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(a.clients)}</p>
                        {fresh.has(a.id) && <span className="club-chip team-new-chip">Nueva</span>}
                      </div>
                      <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>
                        {a.services?.name_es ?? "Sin servicio"} · {askedFor(a)}
                      </p>
                      {a.notes && <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>{a.notes}</p>}
                      <div className="mt-2"><ConvBadge v={a.clients?.wants_conversation} /></div>
                      <div className={`team-actions ${a.clients?.phone ? "team-actions-3" : ""} mt-3`}>
                        <button className="club-btn club-btn-sm" disabled={busy === a.id} onClick={() => openAppt({ appt: a })}>Confirmar</button>
                        <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy === a.id} onClick={() => reject(a)}>Rechazar</button>
                        {a.clients?.phone && <a className="club-btn club-btn-sm club-btn-ghost" href={`tel:${a.clients.phone}`} aria-label={`Llamar a ${fullName(a.clients)}, ${a.clients.phone}`}>Llamar</a>}
                      </div>
                      {a.clients?.phone && <p className="text-sm mt-2" style={{ color: "var(--ink-light)" }}>{a.clients.phone}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}

            {d.checkins.length > 0 && (
              <>
                <Title n={d.checkins.length}>Sellos pendientes</Title>
                <div className="space-y-3">
                  {d.checkins.map((ck: Row) => (
                    <div key={ck.id} className={`club-card ${fresh.has(ck.id) ? "team-new" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(ck.clients)}</p>
                        {fresh.has(ck.id) && <span className="club-chip team-new-chip">Nuevo</span>}
                      </div>
                      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Pidió su sello a las {fmtTime(ck.created_at)}</p>
                      <div className="team-actions mt-3">
                        <button className="club-btn club-btn-sm" disabled={busy === ck.id} onClick={() => decide(ck.id, "checkin_approve")}>Aprobar</button>
                        <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy === ck.id} onClick={() => decide(ck.id, "checkin_reject")}>Rechazar</button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {d.moving.length > 0 && (
              <>
                <Title n={d.moving.length}>Quieren cambiar su cita</Title>
                <div className="space-y-3">{d.moving.map((a: Row) => <ApptCard key={a.id} a={a} showDay onChange={bump} onEdit={(x) => openAppt({ appt: x })} />)}</div>
              </>
            )}

            {d.low.length > 0 && (
              <>
                <Title n={d.low.length}>Llamar hoy</Title>
                <div className="space-y-3">
                  {d.low.map((fb: Row) => (
                    <div key={fb.id} className="club-card club-card-alert">
                      <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{fullName(fb.clients)} · {fb.rating} de 5</p>
                      <p className="text-sm mt-1" style={{ color: "var(--ink-mid)" }}>Calificación baja · {fmtDateTime(fb.created_at)}</p>
                      {fb.comment && <p className="text-sm mt-2" style={{ color: "var(--ink-mid)" }}>“{fb.comment}”</p>}
                      <div className="team-actions mt-3">
                        {fb.clients?.phone && <a className="club-btn club-btn-sm" href={`tel:${fb.clients.phone}`}>Llamar {fb.clients.phone}</a>}
                        <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy === fb.id} onClick={() => called(fb.id)}>Ya la llamé</button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <section aria-label="Citas de hoy">
            <h2 className="team-h">Citas de hoy{d.today.length > 0 && <span className="team-count">{d.today.length}</span>}</h2>
            {d.staff.length > 0 && (
              <div className="team-pills mb-3" role="group" aria-label="Filtrar por estilista">
                <button className="team-pill" aria-pressed={who === ""} onClick={() => setWho("")}>Todas</button>
                {d.staff.map((s: Row) => <button key={s.id} className="team-pill" aria-pressed={who === s.id} onClick={() => setWho(s.id)}>{s.name}</button>)}
                <button className="team-pill" aria-pressed={who === "none"} onClick={() => setWho("none")}>Sin asignar</button>
              </div>
            )}
            {list.length === 0 ? (
              <div className="club-card">
                <p style={{ color: "var(--ink-mid)" }}>{d.today.length === 0 ? "No hay citas hoy." : "Esta estilista no tiene citas hoy."}</p>
                <div className="team-actions mt-3">
                  <button className="club-btn club-btn-sm" onClick={() => openAppt({ date: todayPR() })}>+ Cita</button>
                  <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => openAppt({ walkIn: true })}>Llegó sin cita</button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">{list.map((a: Row) => <ApptCard key={a.id} a={a} clash={clash.has(a.id)} onChange={bump} onEdit={(x) => openAppt({ appt: x })} />)}</div>
            )}
          </section>
        </div>
      )}
    </LoadState>
  );
}

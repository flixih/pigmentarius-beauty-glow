import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { addDays, dayRange, db, fmtTime, fullName, overlapIds, prDate, q, Row, todayPR, weekStart } from "@/lib/club";
import { ApptCard } from "@/components/admin/AppointmentForm";
import { LoadState, useAutoRefresh, useLoad } from "@/components/admin/ui";
import { useTeamUI } from "./context";

const noon = (d: string) => new Date(`${d}T12:00:00-04:00`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PR", { timeZone: "America/Puerto_Rico", ...o }).format(noon(d));
const HIDE = ["cancelled", "no_show"];

export default function Agenda() {
  const { openAppt, tick, bump } = useTeamUI();
  const [sp, setSp] = useSearchParams();
  const [who, setWho] = useState("");
  const today = todayPR();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.get("d") ?? "") ? (sp.get("d") as string) : today;
  const week = sp.get("v") === "semana";
  const from = week ? weekStart(date) : date;
  const to = week ? addDays(from, 6) : date;
  const set = (patch: Record<string, string>) => setSp((p) => {
    const n = new URLSearchParams(p);
    Object.entries(patch).forEach(([k, v]) => n.set(k, v));
    return n;
  });

  const { data, error, reload } = useLoad(async () => {
    const [appts, staff] = await Promise.all([
      q(db.from("appointments").select("*, clients(*), services(*), staff(*)").gte("start_at", dayRange(from)[0]).lte("start_at", dayRange(to)[1]).order("start_at").limit(1000)),
      q(db.from("staff").select("id, name").eq("active", true).order("name")),
    ]);
    return { appts, staff };
  }, [from, to, tick]);
  useAutoRefresh(reload);

  const clash = overlapIds(data?.appts ?? []);
  const mine = (a: Row) => (who === "" ? true : who === "none" ? !a.staff_id : a.staff_id === who);
  const on = (d: string) => (data?.appts ?? []).filter((a: Row) => prDate(a.start_at) === d && mine(a));
  const step = week ? 7 : 1;
  const title = week
    ? `${fmt(from, { day: "numeric", month: "short" })} – ${fmt(to, { day: "numeric", month: "short" })}`
    : fmt(date, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <div className="team-bar">
        <h2 className="team-h team-h-flat" style={{ textTransform: "capitalize" }}>{title}</h2>
        <div className="team-pills" role="group" aria-label="Vista">
          <button className="team-pill" aria-pressed={!week} onClick={() => set({ v: "dia" })}>Día</button>
          <button className="team-pill" aria-pressed={week} onClick={() => set({ v: "semana" })}>Semana</button>
        </div>
      </div>
      <div className="team-bar">
        <div className="team-pills" role="group" aria-label="Cambiar de fecha">
          <button className="team-pill" onClick={() => set({ d: addDays(date, -step) })} aria-label={week ? "Semana anterior" : "Día anterior"}>‹ Anterior</button>
          <button className="team-pill" aria-pressed={date === today} onClick={() => set({ d: today })}>Hoy</button>
          <button className="team-pill" onClick={() => set({ d: addDays(date, step) })} aria-label={week ? "Semana siguiente" : "Día siguiente"}>Siguiente ›</button>
        </div>
        <input type="date" className="club-input team-date" aria-label="Ir a una fecha" value={date} onChange={(e) => e.target.value && set({ d: e.target.value })} />
      </div>
      {(data?.staff.length ?? 0) > 0 && (
        <div className="team-pills mb-4" role="group" aria-label="Filtrar por estilista">
          <button className="team-pill" aria-pressed={who === ""} onClick={() => setWho("")}>Todas</button>
          {data?.staff.map((s: Row) => <button key={s.id} className="team-pill" aria-pressed={who === s.id} onClick={() => setWho(s.id)}>{s.name}</button>)}
          <button className="team-pill" aria-pressed={who === "none"} onClick={() => setWho("none")}>Sin asignar</button>
        </div>
      )}

      <LoadState data={data} error={error} reload={reload}>
        {week ? (
          <div className="team-week">
            {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
              const list = on(d).filter((a: Row) => !HIDE.includes(a.status));
              return (
                <section key={d} className="team-day" data-today={d === today || undefined}>
                  <button className="team-day-head" onClick={() => set({ d, v: "dia" })} aria-label={`Ver ${fmt(d, { weekday: "long", day: "numeric", month: "long" })}`}>
                    <span style={{ textTransform: "capitalize" }}>{fmt(d, { weekday: "short" })}</span> <strong>{fmt(d, { day: "numeric" })}</strong>
                  </button>
                  {list.map((a: Row) => (
                    <button key={a.id} className="team-slot" data-clash={clash.has(a.id) || undefined} onClick={() => openAppt({ appt: a })}>
                      <strong>{fmtTime(a.start_at)}</strong> {fullName(a.clients)}
                      <span>{a.services?.name_es ?? "Sin servicio"} · {a.staff?.name ?? "Sin asignar"}{clash.has(a.id) ? " · se cruza" : ""}</span>
                    </button>
                  ))}
                  <button className="team-day-add" onClick={() => openAppt({ date: d })} aria-label={`Crear cita el ${fmt(d, { weekday: "long", day: "numeric", month: "long" })}`}>
                    {list.length === 0 ? "Libre · + Cita" : "+ Cita"}
                  </button>
                </section>
              );
            })}
          </div>
        ) : on(date).length === 0 ? (
          <button className="team-day-add team-day-add-big" onClick={() => openAppt({ date })}>No hay citas este día. Toca aquí para crear una.</button>
        ) : (
          <div className="space-y-3">
            {on(date).map((a: Row) => <ApptCard key={a.id} a={a} clash={clash.has(a.id)} onChange={bump} onEdit={(x) => openAppt({ appt: x })} />)}
            <button className="team-day-add" onClick={() => openAppt({ date })}>+ Cita este día</button>
          </div>
        )}
      </LoadState>
    </div>
  );
}

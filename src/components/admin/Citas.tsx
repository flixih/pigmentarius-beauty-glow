import { useState } from "react";
import { APPT_SEL, dayRange, db, q, Row, todayPR } from "@/lib/club";
import AppointmentForm, { ApptCard } from "./AppointmentForm";
import { Empty, H, useLoad } from "./ui";

export default function Citas() {
  const [date, setDate] = useState(todayPR());
  const [edit, setEdit] = useState<Row | null | "new">(null);
  const { data, reload } = useLoad(async () => {
    const [a, b] = dayRange(date);
    return q(db.from("appointments").select(APPT_SEL).gte("start_at", a).lte("start_at", b).is("hold_until", null).order("start_at"));
  }, [date]);

  if (edit) return <AppointmentForm appt={edit === "new" ? null : edit} date={date} onDone={() => { setEdit(null); reload(); }} onCancel={() => setEdit(null)} />;
  return (
    <div>
      <H right={<button className="club-btn club-btn-sm" onClick={() => setEdit("new")}>+ Nueva cita</button>}>Citas</H>
      <input type="date" className="club-input mb-4" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      {!data ? <Empty>Cargando…</Empty> : data.length === 0 ? <Empty>No hay citas este día.</Empty> : (
        <div className="space-y-3">{data.map((a: Row) => <ApptCard key={a.id} a={a} onChange={reload} onEdit={setEdit} />)}</div>
      )}
    </div>
  );
}

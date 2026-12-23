import { CSSProperties, ReactNode, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { addDays, callFn, dayRange, db, fmtTime, fullName, overlapIds, prDate, q, Row, todayPR, toLocalInput, WINDOWS } from "@/lib/club";
import { ApptCard } from "@/components/admin/AppointmentForm";
import { LoadState, oops, useAutoRefresh, useLoad } from "@/components/admin/ui";
import { useTeamUI } from "./context";

// Every date here is a Puerto Rico calendar day (UTC-4 all year).
const noon = (d: string) => new Date(`${d}T12:00:00-04:00`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PR", { timeZone: "America/Puerto_Rico", ...o }).format(noon(d));
const long = (d: string) => fmt(d, { weekday: "long", day: "numeric", month: "long" });
const HIDE = ["cancelled", "no_show"];
const VIEWS = [["mes", "Mes"], ["semana", "Semana"], ["dia", "Día"]] as const;
const DOW = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const SEL = "*, clients(*), services(*), staff(*)";

const dow = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const sunday = (d: string) => addDays(d, -dow(d));
const shiftMonth = (d: string, n: number) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 10);
const monthEnd = (d: string) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).toISOString().slice(0, 10);
/** Minutes after midnight, Puerto Rico time. */
const mins = (iso: string) => { const t = toLocalInput(iso); return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); };
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const clock = (m: number) => new Intl.DateTimeFormat("es-PR", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, 0, m)));
/** "9a", "2:30p": fits a month cell. */
const short = (iso: string) => { const m = mins(iso); const h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}${h < 12 ? "a" : "p"}`; };
const dayOf = (a: Row): string => (a.start_at ? prDate(a.start_at) : a.preferred_date);
const endMin = (a: Row, s: number) => Math.max(s + 15, !a.end_at ? s + 60 : prDate(a.end_at) === prDate(a.start_at) ? mins(a.end_at) : 24 * 60);

// One colour per stylist, in the order of the stylist list; grey when nobody is assigned.
const HUES = [330, 205, 150, 35, 265, 12, 180, 95];
const tint = (i: number) => (i < 0
  ? { "--c": "var(--ink-light)", "--cb": "var(--cream-alt)" }
  : { "--c": `hsl(${HUES[i % HUES.length]} 55% 42%)`, "--cb": `hsl(${HUES[i % HUES.length]} 70% 93%)` }) as CSSProperties;

type Col = { key: string; head: ReactNode; label: string; onHead?: () => void; date: string; staffId?: string; today?: boolean; list: Row[] };

/** Appointments that share time sit side by side. */
function place(list: Row[]) {
  const ends: number[] = [];
  const items = [...list].sort((a, b) => mins(a.start_at) - mins(b.start_at)).map((a) => {
    const s = mins(a.start_at);
    const e = endMin(a, s);
    let lane = ends.findIndex((x) => x <= s);
    if (lane < 0) { lane = ends.length; ends.push(0); }
    ends[lane] = e;
    return { a, s, e, lane };
  });
  return { items, lanes: Math.max(1, ends.length) };
}

function TimeGrid({ cols, slotMin, slotPx, colMin, onSlot, onPick, clash, tintOf }: {
  cols: Col[]; slotMin: number; slotPx: number; colMin: number;
  onSlot: (c: Col, time: string) => void; onPick: (a: Row) => void; clash: Set<string>; tintOf: (a: Row) => CSSProperties;
}) {
  let startH = 8;
  let endH = 19;
  cols.forEach((c) => c.list.forEach((a) => {
    if (!a.start_at) return;
    const s = mins(a.start_at);
    startH = Math.min(startH, Math.floor(s / 60));
    endH = Math.min(24, Math.max(endH, Math.ceil(endMin(a, s) / 60)));
  }));
  const ppm = slotPx / slotMin;
  const height = (endH - startH) * 60 * ppm;
  const slots = Array.from({ length: ((endH - startH) * 60) / slotMin }, (_, i) => startH * 60 + i * slotMin);
  const anyReq = cols.some((c) => c.list.some((a) => !a.start_at));
  return (
    <div className="cal-scroll">
      <div className="cal-grid" style={{ "--cols": cols.length, "--colw": `${colMin}px` } as CSSProperties}>
        <div className="cal-corner" />
        {cols.map((c) => (c.onHead
          ? <button key={c.key} className="cal-colhead" data-today={c.today || undefined} onClick={c.onHead} aria-label={`Ver ${c.label}`}>{c.head}</button>
          : <div key={c.key} className="cal-colhead" data-today={c.today || undefined}>{c.head}</div>))}
        {anyReq && (
          <>
            <div className="cal-corner cal-reqlabel">Por confirmar</div>
            {cols.map((c) => (
              <div key={c.key} className="cal-reqs">
                {c.list.filter((a) => !a.start_at).map((a) => (
                  <button key={a.id} className="cal-req" onClick={() => onPick(a)}>
                    <strong>Solicitud</strong> {a.clients?.first_name}
                    <span>{WINDOWS[a.preferred_window]?.es ?? ""}</span>
                  </button>
                ))}
              </div>
            ))}
          </>
        )}
        <div className="cal-hours" style={{ height }}>
          {Array.from({ length: endH - startH }, (_, i) => <span key={i} className="cal-hour" style={{ top: i * 60 * ppm }}>{clock((startH + i) * 60).replace(":00", "")}</span>)}
        </div>
        {cols.map((c) => {
          const { items, lanes } = place(c.list.filter((a) => a.start_at));
          return (
            <div key={c.key} className="cal-col" data-today={c.today || undefined} style={{ height }}>
              {slots.map((m) => (
                <button key={m} className="cal-slotbtn" data-hour={m % 60 === 0 || undefined} style={{ height: slotPx }}
                  aria-label={`Crear cita: ${c.label}, ${clock(m)}`} onClick={() => onSlot(c, hhmm(m))} />
              ))}
              {items.map(({ a, s, e, lane }) => (
                <button key={a.id} className="cal-ev" data-req={a.status === "requested" || undefined} data-clash={clash.has(a.id) || undefined}
                  data-done={a.status === "completed" || undefined}
                  style={{ ...tintOf(a), top: (s - startH * 60) * ppm + 1, height: Math.max(30, (Math.min(e, endH * 60) - s) * ppm - 2),
                    left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}
                  onClick={() => onPick(a)}>
                  <strong>{fmtTime(a.start_at)}</strong> {a.clients?.first_name}
                  <span>{a.services?.name_es ?? "Sin servicio"}{clash.has(a.id) ? " · se cruza" : ""}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Agenda() {
  const { openAppt, tick, bump } = useTeamUI();
  const [sp, setSp] = useSearchParams();
  const [who, setWho] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayPR();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.get("d") ?? "") ? (sp.get("d") as string) : today;
  const view = VIEWS.some(([k]) => k === sp.get("v")) ? (sp.get("v") as string) : "mes";
  const first = `${date.slice(0, 7)}-01`;
  const last = monthEnd(date);
  const from = view === "mes" ? sunday(first) : view === "semana" ? sunday(date) : date;
  const to = view === "mes" ? addDays(last, 6 - dow(last)) : view === "semana" ? addDays(from, 6) : date;
  const set = (patch: Record<string, string>) => setSp((p) => {
    const n = new URLSearchParams(p);
    Object.entries(patch).forEach(([k, v]) => n.set(k, v));
    return n;
  });
  const move = (n: number) => set({ d: view === "mes" ? shiftMonth(date, n) : addDays(date, view === "semana" ? 7 * n : n) });

  const { data, error, reload } = useLoad(async () => {
    const [timed, asked, staff] = await Promise.all([
      q(db.from("appointments").select(SEL).not("start_at", "is", null).gte("start_at", dayRange(from)[0]).lte("start_at", dayRange(to)[1]).order("start_at").limit(1000)),
      // Website requests have a preferred day but no time yet.
      q(db.from("appointments").select(SEL).eq("status", "requested").is("start_at", null).gte("preferred_date", from).lte("preferred_date", to).order("created_at").limit(300)),
      q(db.from("staff").select("id, name").eq("active", true).order("name")),
    ]);
    return { appts: [...asked, ...timed] as Row[], staff: staff as Row[] };
  }, [from, to, tick]);
  useAutoRefresh(reload);

  useEffect(() => {
    if (!pick) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPick(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick]);

  const all = data?.appts ?? [];
  const staff = data?.staff ?? [];
  const index = new Map(staff.map((s, i) => [s.id as string, i]));
  const tintOf = (a: Row) => tint(index.get(a.staff_id) ?? -1);
  const clash = overlapIds(all);
  const mine = (a: Row) => (who === "" ? true : who === "none" ? !a.staff_id : a.staff_id === who);
  const on = (d: string) => all.filter((a) => dayOf(a) === d && mine(a) && !HIDE.includes(a.status));
  const picked = pick ? all.find((a) => a.id === pick) ?? null : null;
  const newAt = (c: Col, time: string) => openAppt({ date: c.date, time, staffId: c.staffId });

  const title = view === "mes"
    ? fmt(date, { month: "long", year: "numeric" })
    : view === "semana"
      ? `${fmt(from, { day: "numeric", month: "short" })} – ${fmt(to, { day: "numeric", month: "short", year: "numeric" })}`
      : fmt(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const unit = view === "mes" ? "Mes" : view === "semana" ? "Semana" : "Día";
  const isNow = view === "mes" ? date.slice(0, 7) === today.slice(0, 7) : view === "semana" ? sunday(date) === sunday(today) : date === today;

  const reject = async (a: Row) => {
    if (!window.confirm(`¿Rechazar la solicitud de ${fullName(a.clients)}?`)) return;
    setBusy(true);
    try {
      await callFn("admin-api", { action: "set_status", id: a.id, status: "cancelled" });
      setPick(null);
      bump();
    } catch (e) { oops(e); } finally { setBusy(false); }
  };

  const dayCols = (): Col[] => {
    const list = on(date);
    const cols: Col[] = staff.filter((s) => who === "" || who === s.id).map((s) => ({
      key: s.id, label: `${s.name}, ${long(date)}`, date, staffId: s.id, today: date === today,
      head: <><i className="cal-dot" style={tint(index.get(s.id) ?? -1)} /> {s.name}</>,
      list: list.filter((a) => a.staff_id === s.id),
    }));
    const rest = list.filter((a) => !a.staff_id || !index.has(a.staff_id));
    if ((who === "" || who === "none") && (rest.length > 0 || cols.length === 0)) {
      cols.push({ key: "none", label: `${staff.length ? "sin asignar" : "citas"}, ${long(date)}`, date, today: date === today, head: staff.length ? "Sin asignar" : "Citas", list: rest });
    }
    if (cols.length === 0) cols.push({ key: "none", label: long(date), date, today: date === today, head: "Sin asignar", list: [] });
    return cols;
  };
  const off = view === "dia" ? all.filter((a) => dayOf(a) === date && mine(a) && HIDE.includes(a.status)) : [];

  return (
    <div>
      <div className="team-bar">
        <h2 className="team-h team-h-flat cal-title">{title}</h2>
        <div className="team-pills" role="group" aria-label="Vista">
          {VIEWS.map(([k, label]) => <button key={k} className="team-pill" aria-pressed={view === k} onClick={() => set({ v: k })}>{label}</button>)}
        </div>
      </div>
      <div className="team-bar">
        <div className="team-pills" role="group" aria-label="Cambiar de fecha">
          <button className="team-pill cal-arrow" onClick={() => move(-1)} aria-label={`${unit} anterior`}>‹</button>
          <button className="team-pill" aria-pressed={isNow} onClick={() => set({ d: today })}>Hoy</button>
          <button className="team-pill cal-arrow" onClick={() => move(1)} aria-label={`${unit} siguiente`}>›</button>
        </div>
        <input type="date" className="club-input team-date" aria-label="Ir a una fecha" value={date} onChange={(e) => e.target.value && set({ d: e.target.value })} />
      </div>
      {staff.length > 0 && (
        <div className="team-pills mb-4" role="group" aria-label="Filtrar por estilista">
          <button className="team-pill" aria-pressed={who === ""} onClick={() => setWho("")}>Todas</button>
          {staff.map((s) => (
            <button key={s.id} className="team-pill" aria-pressed={who === s.id} onClick={() => setWho(s.id)}>
              <i className="cal-dot" style={tint(index.get(s.id) ?? -1)} /> {s.name}
            </button>
          ))}
          <button className="team-pill" aria-pressed={who === "none"} onClick={() => setWho("none")}><i className="cal-dot" style={tint(-1)} /> Sin asignar</button>
        </div>
      )}

      <LoadState data={data} error={error} reload={reload}>
        {view === "mes" && (
          <div className="cal-month">
            {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
            {Array.from({ length: (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400e3 + 1 }, (_, i) => addDays(from, i)).map((d) => {
              const list = on(d);
              const n = list.length;
              return (
                <button key={d} className="cal-cell" data-out={d.slice(0, 7) !== date.slice(0, 7) || undefined} data-today={d === today || undefined}
                  onClick={() => set({ d, v: "dia" })} aria-label={`${long(d)}: ${n === 0 ? "sin citas" : n === 1 ? "1 cita" : `${n} citas`}`}>
                  <span className="cal-num"><span>{Number(d.slice(8))}</span>{n > 0 && <span className="cal-n">{n}</span>}</span>
                  <span className="cal-dots" aria-hidden="true">
                    {list.slice(0, 8).map((a) => <i key={a.id} className="cal-dot" data-req={a.status === "requested" || undefined} style={tintOf(a)} />)}
                  </span>
                  {list.slice(0, 3).map((a) => (
                    <span key={a.id} className="cal-entry" data-req={a.status === "requested" || undefined} style={tintOf(a)}>
                      {a.start_at ? short(a.start_at) : "Solicitud"} {a.clients?.first_name}
                    </span>
                  ))}
                  {n > 3 && <span className="cal-more">+{n - 3} más</span>}
                </button>
              );
            })}
          </div>
        )}

        {view === "semana" && (
          <TimeGrid slotMin={60} slotPx={56} colMin={104} clash={clash} tintOf={tintOf} onPick={(a) => setPick(a.id)} onSlot={newAt}
            cols={Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => ({
              key: d, date: d, label: long(d), today: d === today, list: on(d), onHead: () => set({ d, v: "dia" }),
              head: <><span>{DOW[dow(d)]}</span> <strong>{Number(d.slice(8))}</strong></>,
            }))} />
        )}

        {view === "dia" && (
          <>
            <TimeGrid slotMin={30} slotPx={48} colMin={150} clash={clash} tintOf={tintOf} onPick={(a) => setPick(a.id)} onSlot={newAt} cols={dayCols()} />
            {off.length > 0 && (
              <div className="mt-4">
                <p className="team-sub">Canceladas y no vino <span className="team-count">{off.length}</span></p>
                <div className="space-y-2">
                  {off.map((a) => (
                    <button key={a.id} className="team-slot" onClick={() => setPick(a.id)}>
                      <strong>{fmtTime(a.start_at)}</strong> {fullName(a.clients)}
                      <span>{a.services?.name_es ?? "Sin servicio"} · {a.status === "cancelled" ? "Cancelada" : "No vino"}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <p className="cal-legend"><span className="cal-entry cal-entry-show" data-req>Solicitud</span> = pedida por la web, falta confirmarla. Toca un espacio vacío para crear una cita.</p>
      </LoadState>

      {picked && (
        <div className="team-sheet" role="dialog" aria-modal="true" aria-label="Cita" onClick={(e) => { if (e.target === e.currentTarget) setPick(null); }}>
          <div className="team-sheet-box space-y-3">
            {picked.status === "requested" ? (
              <div className="club-card space-y-3">
                <p className="font-serif text-xl leading-tight" style={{ color: "var(--ink)" }}>Solicitud · {fullName(picked.clients)}</p>
                <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
                  {picked.services?.name_es ?? "Sin servicio"} · pidió {picked.preferred_date ? long(picked.preferred_date) : "—"}{picked.preferred_window ? `, ${WINDOWS[picked.preferred_window]?.es?.toLowerCase() ?? ""}` : ""}
                </p>
                <p><a href={`tel:${picked.clients?.phone}`} style={{ color: "var(--pink-dark)" }}>Llamar: {picked.clients?.phone}</a></p>
                <div className="team-actions">
                  <button className="club-btn club-btn-sm" disabled={busy} onClick={() => { setPick(null); openAppt({ appt: picked }); }}>Confirmar</button>
                  <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => reject(picked)}>Rechazar</button>
                </div>
              </div>
            ) : (
              <ApptCard a={picked} showDay clash={clash.has(picked.id)} onChange={bump} onEdit={(x) => { setPick(null); openAppt({ appt: x }); }} />
            )}
            <button className="club-btn club-btn-ghost w-full" onClick={() => setPick(null)}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

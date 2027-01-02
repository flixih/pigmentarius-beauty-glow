// The team's home screen, laid out like Goldie (the app the salon used before) so nobody has to relearn it:
// ☰ menu, month at the top, stylists across, hours down, coloured blocks, "Hoy" and a round "+" at the bottom.
import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bell, Check, CircleDollarSign, Tag, ChevronDown, ChevronLeft, ChevronRight, Gift, Menu, Plus, Search, SlidersHorizontal, StickyNote, UserX, X } from "lucide-react";
import { addDays, askedFor, callFn, dayRange, db, fmtDateTime, fmtTime, fullName, prDate, q, Row, TEAM_APPT_SEL as SEL, todayPR, toLocalInput, WINDOWS } from "@/lib/club";
import { inkOn, svcColor } from "@/lib/look";
import { ApptCard } from "@/components/admin/AppointmentForm";
import { LoadState, oops, useAutoRefresh, useLoad } from "@/components/admin/ui";
import Formulas from "@/components/admin/Formulas";
import { useTeamUI } from "./context";
import TiempoLibre from "./TiempoLibre";

const noon = (d: string) => new Date(`${d}T12:00:00-04:00`);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PR", { timeZone: "America/Puerto_Rico", ...o }).format(noon(d));
const long = (d: string) => fmt(d, { weekday: "long", day: "numeric", month: "long" });
const DOW = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const VIEWS = [["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]] as const;
const OFF = ["cancelled", "no_show"];
const RING = [330, 205, 150, 35, 265, 12, 180, 95];

const dow = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const monday = (d: string) => addDays(d, -((dow(d) + 6) % 7));
const shiftMonth = (d: string, n: number) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 10);
const monthEnd = (d: string) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).toISOString().slice(0, 10);
const mins = (iso: string) => { const t = toLocalInput(iso); return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); };
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00`;
const ampm = (h: number) => (h < 12 ? "AM" : "PM");
const dayOf = (a: Row): string => (a.start_at ? prDate(a.start_at) : a.preferred_date);
const endMin = (a: Row, s: number) => Math.max(s + 15, !a.end_at ? s + 60 : prDate(a.end_at) === prDate(a.start_at) ? mins(a.end_at) : 24 * 60);
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
/** Imported Goldie notes start with the service list; only a real note (a second line, or no Goldie header) gets the note icon. */
const hasNote = (a: Row) => !!a.notes && (!String(a.notes).startsWith("Goldie:") || String(a.notes).includes("\n"));
const nowMin = () => { const t = toLocalInput(new Date().toISOString()); return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); };

// Where the hours were scrolled, so the next day opens at the same time of day.
let lastTop = -1;

/**
 * Swipe sideways to go to the next or previous day (week or month in those views), like flipping pages in Goldie.
 * A swipe counts only when it is clearly sideways, quick, and the grid itself has nothing left to scroll that way.
 */
function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number; t: number; left: number; el: HTMLElement } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      if (e.touches.length !== 1) { start.current = null; return; }
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY, t: Date.now(), left: e.currentTarget.scrollLeft, el: e.currentTarget };
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - s.t > 700) return;
      const el = s.el;
      const max = el.scrollWidth - el.clientWidth;
      // When the columns are wider than the screen, a sideways swipe first scrolls them; only at the edge does it change the day.
      if (max > 2) {
        if (dx < 0 && s.left < max - 2) return;
        if (dx > 0 && s.left > 2) return;
      }
      onSwipe(dx < 0 ? 1 : -1);
    },
  };
}

type Col = { key: string; date: string; staffId?: string; label: string; head: ReactNode; onHead?: () => void; today: boolean; list: Row[]; off: Row[] };

const offLabel = (o: Row) => o.note || (o.kind === "personal" ? "Evento personal" : o.staff_id ? "Tiempo libre" : "Salón cerrado");
/** The part of a time-off block that falls on this day, in minutes, or null. */
const offSpan = (o: Row, d: string): [number, number] | null => {
  const [a, b] = dayRange(d).map((x) => new Date(x).getTime());
  const s = new Date(o.start_at).getTime();
  const e = new Date(o.end_at).getTime();
  return s > b || e <= a ? null : [s <= a ? 0 : mins(o.start_at), e > b ? 24 * 60 : mins(o.end_at)];
};

/** Appointments that share time sit side by side, like in Goldie. */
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

function Block({ a, style, gift, onPick }: { a: Row; style: CSSProperties; gift: boolean; onPick: () => void }) {
  const color = svcColor(a.service_id);
  const off = OFF.includes(a.status);
  const past = a.end_at && new Date(a.end_at).getTime() < Date.now();
  const look = off ? { borderColor: color, color: "var(--ink)" } : { background: color, color: inkOn(color) };
  const name = a.clients ? fullName(a.clients) : "Sin clienta";
  return (
    <button className="g-ev" data-off={off || undefined} data-past={past || undefined} data-req={a.status === "requested" || undefined}
      style={{ ...style, ...look }} onClick={onPick}
      aria-label={`${fmtTime(a.start_at)}, ${name}, ${a.services?.name_es ?? "sin servicio"}${off ? (a.status === "cancelled" ? ", cancelada" : ", no vino") : ""}`}>
      <span className="g-ev-icons" aria-hidden="true">
        {a.status === "requested" && <span className="g-new">{a.hold_until ? "PAGANDO" : "NUEVA"}</span>}
        {a.promo && <Tag size={14} />}
        {a.payments?.length > 0 && <CircleDollarSign size={14} />}
        {a.status === "cancelled" && <X size={14} />}
        {a.status === "no_show" && <UserX size={14} />}
        {a.confirmed_by_client && !off && <Check size={14} />}
        {gift && <Gift size={14} />}
        {hasNote(a) && <StickyNote size={14} />}
      </span>
      <strong>{name}</strong>
      <span>{a.services?.name_es ?? "Sin servicio"}</span>
    </button>
  );
}

function Grid({ cols, ppm, gifts, onSlot, onPick, onOff, corner, swipe }: { cols: Col[]; ppm: number; gifts: Set<string>; corner?: ReactNode; swipe: ReturnType<typeof useSwipe>; onSlot: (c: Col, t: string) => void; onPick: (a: Row) => void; onOff: (o: Row) => void }) {
  let startH = 8;
  let endH = 18;
  cols.forEach((c) => c.list.forEach((a) => {
    if (!a.start_at) return;
    const s = mins(a.start_at);
    startH = Math.min(startH, Math.floor(s / 60));
    endH = Math.min(24, Math.max(endH, Math.ceil(endMin(a, s) / 60)));
  }));
  const height = (endH - startH) * 60 * ppm;
  const slots = Array.from({ length: (endH - startH) * 2 }, (_, i) => startH * 60 + i * 30);
  const [now, setNow] = useState(nowMin);
  useEffect(() => { const t = setInterval(() => setNow(nowMin()), 60e3); return () => clearInterval(t); }, []);
  const scroller = useRef<HTMLDivElement>(null);
  // Opens near the current hour on today, like Goldie.
  useEffect(() => {
    if (!scroller.current) return;
    if (lastTop >= 0) { scroller.current.scrollTop = lastTop; return; }
    if (!cols.some((c) => c.today)) return;
    scroller.current.scrollTop = Math.max(0, (now - startH * 60 - 60) * ppm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cols.length, cols[0]?.date]);
  const reqs = cols.some((c) => c.list.some((a) => !a.start_at));
  return (
    <div className="g-scroll" ref={scroller} {...swipe} onScroll={(e) => { lastTop = e.currentTarget.scrollTop; }}>
      <div className="g-grid" style={{ "--cols": cols.length } as CSSProperties}>
        <div className="g-head g-corner">{corner}</div>
        {cols.map((c) => (c.onHead
          ? <button key={c.key} className="g-head" data-today={c.today || undefined} onClick={c.onHead} aria-label={`Ver ${c.label}`}>{c.head}</button>
          : <div key={c.key} className="g-head" data-today={c.today || undefined}>{c.head}</div>))}
        {reqs && (
          <>
            <div className="g-reqlabel">Por confirmar</div>
            {cols.map((c) => (
              <div key={c.key} className="g-reqs">
                {c.list.filter((a) => !a.start_at).map((a) => (
                  <button key={a.id} className="g-req" onClick={() => onPick(a)}>
                    <span className="g-new">NUEVA</span> {a.clients?.first_name} <span>{WINDOWS[a.preferred_window]?.es ?? ""}</span>
                  </button>
                ))}
              </div>
            ))}
          </>
        )}
        <div className="g-hours" style={{ height }}>
          {Array.from({ length: endH - startH }, (_, i) => (
            <span key={i} className="g-hour" style={{ top: i * 60 * ppm }}>{hourLabel(startH + i)}<small>{ampm(startH + i)}</small></span>
          ))}
        </div>
        {cols.map((c) => {
          const { items, lanes } = place(c.list.filter((a) => a.start_at));
          return (
            <div key={c.key} className="g-col" style={{ height }}>
              {slots.map((m) => (
                <button key={m} className="g-slot" data-hour={m % 60 === 0 || undefined} style={{ height: 30 * ppm }}
                  aria-label={`Nueva cita: ${c.label}, ${hhmm(m)}`} onClick={() => onSlot(c, hhmm(m))} />
              ))}
              {c.off.map((o) => {
                const span = offSpan(o, c.date);
                if (!span) return null;
                const s = Math.max(span[0], startH * 60);
                const e = Math.min(span[1], endH * 60);
                if (e <= s) return null;
                return (
                  <button key={o.id} className="g-off" data-part={(o.staff_id && !c.staffId) || undefined} style={{ top: (s - startH * 60) * ppm, height: (e - s) * ppm }} onClick={() => onOff(o)}
                    aria-label={`${offLabel(o)}${o.staff?.name ? `, ${o.staff.name}` : ""}, ${c.label}`}>
                    <span>{o.staff?.name && !c.staffId ? `${o.staff.name} · ` : ""}{offLabel(o)}</span>
                  </button>
                );
              })}
              {items.map(({ a, s, e, lane }) => (
                <Block key={a.id} a={a} gift={gifts.has(a.client_id)} onPick={() => onPick(a)} style={{
                  top: (s - startH * 60) * ppm + 1, height: Math.max(26, (Math.min(e, endH * 60) - s) * ppm - 2),
                  left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)`,
                }} />
              ))}
              {c.today && now >= startH * 60 && now <= endH * 60 && <i className="g-now" style={{ top: (now - startH * 60) * ppm }} aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendario({ onMenu, onBell, onSearch, bell }: { onMenu: () => void; onBell: () => void; onSearch: () => void; bell: number }) {
  const { openAppt, tick, bump } = useTeamUI();
  const [sp, setSp] = useSearchParams();
  const [pick, setPick] = useState<string | null>(null);
  const [offPick, setOffPick] = useState<Row | null>(null);
  const [block, setBlock] = useState<"time_off" | "personal" | null>(null);
  const [pop, setPop] = useState<"view" | "add" | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayPR();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.get("d") ?? "") ? (sp.get("d") as string) : today;
  // Opens on the week: the owner's choice in the questionnaire.
  const view = VIEWS.some(([k]) => k === sp.get("v")) ? (sp.get("v") as string) : "semana";
  const who = sp.get("who") ?? "";
  const first = `${date.slice(0, 7)}-01`;
  const from = view === "mes" ? monday(first) : view === "semana" ? monday(date) : date;
  const to = view === "mes" ? addDays(monday(monthEnd(date)), 6) : view === "semana" ? addDays(from, 6) : date;
  const set = (patch: Record<string, string>) => setSp((p) => {
    const n = new URLSearchParams(p);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    return n;
  });
  const [dir, setDir] = useState(0);
  const move = (n: number) => { setDir(n > 0 ? 1 : -1); set({ d: view === "mes" ? shiftMonth(date, n) : addDays(date, view === "semana" ? 7 * n : n) }); };
  const swipe = useSwipe((n) => move(n));

  const { data, error, reload } = useLoad(async () => {
    const [timed, asked, staff, gifts, off] = await Promise.all([
      q(db.from("appointments").select(SEL).not("start_at", "is", null).gte("start_at", dayRange(from)[0]).lte("start_at", dayRange(to)[1]).order("start_at").limit(1500)),
      q(db.from("appointments").select(SEL).eq("status", "requested").is("start_at", null).gte("preferred_date", from).lte("preferred_date", to).order("created_at").limit(300)),
      q(db.from("staff").select("id, name").eq("active", true).order("name")),
      // Clients with a Club reward waiting: a gift icon on their block, so it gets used at the visit.
      q(db.from("rewards").select("client_id").is("redeemed_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).limit(2000)),
      q(db.from("time_off").select("*, staff(name)").lte("start_at", dayRange(to)[1]).gt("end_at", dayRange(from)[0]).order("start_at").limit(300)),
    ]);
    // A booking nobody paid for in time no longer holds its place.
    const live = (timed as Row[]).filter((a) => !a.hold_until || new Date(a.hold_until).getTime() > Date.now());
    return { appts: [...asked, ...live] as Row[], off: off as Row[], staff: staff as Row[], gifts: new Set((gifts as Row[]).map((r) => r.client_id as string)) };
  }, [from, to, tick]);
  useAutoRefresh(reload);

  useEffect(() => {
    if (!pick && !pop && !offPick && !block) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setPick(null); setPop(null); setOffPick(null); setBlock(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, pop, offPick, block]);

  const all = data?.appts ?? [];
  const staff = data?.staff ?? [];
  const gifts = data?.gifts ?? new Set<string>();
  const ring = new Map(staff.map((s, i) => [s.id as string, RING[i % RING.length]]));
  const mine = (a: Row) => (who === "" ? true : who === "none" ? !a.staff_id : a.staff_id === who);
  const on = (d: string) => all.filter((a) => dayOf(a) === d && mine(a));
  const offs = (d: string) => (data?.off ?? []).filter((o) => offSpan(o, d) && (!o.staff_id || who === "" || o.staff_id === who));
  const picked = pick ? all.find((a) => a.id === pick) ?? null : null;
  const newAt = (c: Col, time: string) => openAppt({ date: c.date, time, staffId: c.staffId });

  const dayCols = (): Col[] => {
    const list = on(date);
    const isToday = date === today;
    const cols: Col[] = staff.filter((s) => who === "" || who === s.id).map((s) => ({
      key: s.id, date, staffId: s.id, label: `${s.name}, ${long(date)}`, today: isToday, list: list.filter((a) => a.staff_id === s.id), off: offs(date).filter((o) => !o.staff_id || o.staff_id === s.id),
      head: <><span className="g-avatar" style={{ "--h": ring.get(s.id) } as CSSProperties}>{initials(s.name)}</span><span className="g-name">{s.name}</span></>,
    }));
    const rest = list.filter((a) => !a.staff_id || !ring.has(a.staff_id));
    if ((who === "" || who === "none") && (rest.length > 0 || cols.length === 0)) {
      cols.push({ key: "none", date, label: `sin asignar, ${long(date)}`, today: isToday, list: rest, off: offs(date).filter((o) => !o.staff_id),
        head: <><span className="g-avatar g-avatar-none">?</span><span className="g-name">Sin asignar</span></> });
    }
    return cols;
  };
  const weekCols = (): Col[] => Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => ({
    key: d, date: d, label: long(d), today: d === today, list: on(d), off: offs(d), onHead: () => set({ d, v: "dia" }),
    head: <><strong className="g-daynum">{Number(d.slice(8))}</strong><span className="g-dow">{DOW[dow(d)]}</span></>,
  }));

  const reject = async (a: Row) => {
    if (!window.confirm(`¿Rechazar la solicitud de ${fullName(a.clients)}?`)) return;
    setBusy(true);
    try {
      await callFn("admin-api", { action: "set_status", id: a.id, status: "cancelled" });
      setPick(null);
      bump();
    } catch (e) { oops(e); } finally { setBusy(false); }
  };

  const dropOff = async (o: Row) => {
    setBusy(true);
    try {
      await callFn("admin-api", { action: "time_off_delete", id: o.id });
      setOffPick(null);
      bump();
    } catch (e) { oops(e); } finally { setBusy(false); }
  };

  const monthName = fmt(date, { month: "long" });
  const year = date.slice(0, 4) !== today.slice(0, 4) ? ` ${date.slice(0, 4)}` : "";

  return (
    <div className="g">
      <header className="g-top">
        <button className="g-icon" aria-label="Menú" onClick={onMenu}><Menu size={26} /></button>
        <label className="g-month">
          <span>{monthName}{year}</span> <ChevronDown size={20} aria-hidden="true" />
          <input type="date" aria-label="Ir a una fecha" value={date} onChange={(e) => e.target.value && set({ d: e.target.value })} />
        </label>
        <div className="g-top-right">
          <button className="g-icon" aria-label="Buscar clienta" onClick={onSearch}><Search size={24} /></button>
          <button className="g-icon" aria-label={bell ? `Por atender: ${bell}` : "Por atender"} onClick={onBell}>
            <Bell size={24} />{bell > 0 && <span className="g-badge">{bell > 99 ? "99+" : bell}</span>}
          </button>
          <button className="g-icon" aria-label="Vista y estilistas" aria-expanded={pop === "view"} onClick={() => setPop(pop === "view" ? null : "view")}><SlidersHorizontal size={24} /></button>
        </div>
        {pop === "view" && (
          <div className="g-pop g-pop-right" role="dialog" aria-label="Vista">
            <p className="g-pop-label">Ver</p>
            <div className="g-seg">
              {VIEWS.map(([k, label]) => <button key={k} aria-pressed={view === k} onClick={() => { set({ v: k }); setPop(null); }}>{label}</button>)}
            </div>
            {staff.length > 0 && (
              <>
                <p className="g-pop-label">Estilista</p>
                <button className="g-pop-row" aria-pressed={who === ""} onClick={() => { set({ who: "" }); setPop(null); }}>Todas</button>
                {staff.map((s) => (
                  <button key={s.id} className="g-pop-row" aria-pressed={who === s.id} onClick={() => { set({ who: s.id }); setPop(null); }}>
                    <span className="g-avatar g-avatar-sm" style={{ "--h": ring.get(s.id) } as CSSProperties}>{initials(s.name)}</span> {s.name}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </header>

      <div key={`${view}|${date}`} className="g-page" data-dir={dir || undefined}>
      <LoadState data={data} error={error} reload={reload}>
        {view === "dia" && <Grid swipe={swipe} ppm={1.6} corner={<span className="g-datechip" data-today={date === today || undefined}><strong>{Number(date.slice(8))}</strong>{DOW[dow(date)]}</span>} gifts={gifts} onPick={(a) => setPick(a.id)} onOff={setOffPick} onSlot={newAt} cols={dayCols()} />}
        {view === "semana" && <Grid swipe={swipe} ppm={1.1} gifts={gifts} onPick={(a) => setPick(a.id)} onOff={setOffPick} onSlot={newAt} cols={weekCols()} />}
        {view === "mes" && (
          <div className="g-month-grid" {...swipe}>
            {["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"].map((d) => <div key={d} className="g-mdow">{d}</div>)}
            {Array.from({ length: Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400e3) + 1 }, (_, i) => addDays(from, i)).map((d) => {
              const list = on(d).filter((a) => !OFF.includes(a.status));
              return (
                <button key={d} className="g-mcell" data-out={d.slice(0, 7) !== date.slice(0, 7) || undefined} data-today={d === today || undefined}
                  onClick={() => set({ d, v: "dia" })} aria-label={`${long(d)}: ${list.length === 1 ? "1 cita" : `${list.length} citas`}`}>
                  <span className="g-mnum">{Number(d.slice(8))}</span>
                  {offs(d).slice(0, 2).map((o) => <span key={o.id} className="g-mbar g-moff">{o.staff?.name ? `${o.staff.name}: ` : ""}{offLabel(o)}</span>)}
                  {list.slice(0, 4).map((a) => {
                    const c = svcColor(a.service_id);
                    return <span key={a.id} className="g-mbar" style={{ background: c, color: inkOn(c) }}>{a.clients?.first_name ?? "Cita"}</span>;
                  })}
                  {list.length > 4 && <span className="g-mmore">+{list.length - 4}</span>}
                </button>
              );
            })}
          </div>
        )}
      </LoadState>
      </div>

      <div className="g-float-left">
        <button className="g-round" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft size={22} /></button>
        <button className="g-today" onClick={() => set({ d: today })}>Hoy</button>
        <button className="g-round" aria-label="Siguiente" onClick={() => move(1)}><ChevronRight size={22} /></button>
      </div>
      <div className="g-float-right">
        {pop === "add" && (
          <div className="g-pop g-pop-add" role="menu">
            <button role="menuitem" className="g-pop-row" onClick={() => { setPop(null); openAppt({ date: view === "dia" ? date : today }); }}>Cita</button>
            <button role="menuitem" className="g-pop-row" onClick={() => { setPop(null); openAppt({ walkIn: true }); }}>Llegó sin cita</button>
            <button role="menuitem" className="g-pop-row" onClick={() => { setPop(null); setBlock("time_off"); }}>Tiempo libre</button>
            <button role="menuitem" className="g-pop-row" onClick={() => { setPop(null); setBlock("personal"); }}>Evento personal</button>
          </div>
        )}
        <button className="g-plus" aria-label="Añadir" aria-expanded={pop === "add"} onClick={() => setPop(pop === "add" ? null : "add")}><Plus size={30} /></button>
      </div>
      {pop && <div className="g-scrim" onClick={() => setPop(null)} aria-hidden="true" />}

      {picked && (
        <div className="team-sheet" role="dialog" aria-modal="true" aria-label="Cita" onClick={(e) => { if (e.target === e.currentTarget) setPick(null); }}>
          <div className="team-sheet-box space-y-3">
            {picked.status === "requested" ? (
              <div className="club-card space-y-3">
                <p className="font-serif text-xl leading-tight" style={{ color: "var(--ink)" }}>Solicitud · {fullName(picked.clients)}</p>
                <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
                  {picked.services?.name_es ?? "Sin servicio"} · pidió {askedFor(picked)}
                </p>
                {picked.clients?.phone && <p><a href={`tel:${picked.clients.phone}`} style={{ color: "var(--pink-dark)" }}>Llamar: {picked.clients.phone}</a></p>}
                {picked.hold_until ? <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Está pagando el depósito ahora. Si no paga, el espacio se libera solo en unos minutos.</p> : <div className="team-actions">
                  <button className="club-btn club-btn-sm" disabled={busy} onClick={() => { setPick(null); openAppt({ appt: picked }); }}>Confirmar</button>
                  <button className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => reject(picked)}>Rechazar</button>
                </div>}
              </div>
            ) : (
              <>
                <ApptCard a={picked} showDay onChange={bump} onEdit={(x) => { setPick(null); openAppt({ appt: x }); }} />
                {gifts.has(picked.client_id) && <p className="club-card text-sm" style={{ color: "var(--ink)" }}><Gift size={16} className="inline mr-1" aria-hidden="true" />Tiene un premio del Club sin usar. {picked.promo ? "Ya usa un código en esta cita: es un descuento por visita." : "Búscalo en su perfil para aplicarlo hoy."}</p>}
                {OFF.includes(picked.status) && (
                  <button className="club-btn club-btn-ghost w-full" onClick={() => { setPick(null); openAppt({ date: prDate(picked.start_at), time: hhmm(mins(picked.start_at)), staffId: picked.staff_id ?? undefined }); }}>
                    Crear otra cita en este espacio
                  </button>
                )}
              </>
            )}
            {picked.client_id && (
              <div className="club-card space-y-3">
                <p className="g-sec" style={{ marginTop: 0 }}>Fórmulas</p>
                <Formulas clientId={picked.client_id} limit={3} />
                <button className="club-btn club-btn-sm club-btn-ghost w-full" onClick={() => set({ tab: "clientas", cid: picked.client_id })}>Ver su perfil</button>
              </div>
            )}
            <button className="club-btn club-btn-ghost w-full" onClick={() => setPick(null)}>Cerrar</button>
          </div>
        </div>
      )}

      {offPick && (
        <div className="team-sheet" role="dialog" aria-modal="true" aria-label={offLabel(offPick)} onClick={(e) => { if (e.target === e.currentTarget) setOffPick(null); }}>
          <div className="team-sheet-box space-y-3">
            <div className="club-card space-y-3">
              <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{offLabel(offPick)}</p>
              <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{offPick.staff?.name ?? "Todo el salón"} · {fmtDateTime(offPick.start_at)} a {fmtDateTime(offPick.end_at)}</p>
              <button className="club-btn club-btn-ghost w-full" disabled={busy} onClick={() => dropOff(offPick)}>Quitar y abrir ese tiempo</button>
            </div>
            <button className="club-btn club-btn-ghost w-full" onClick={() => setOffPick(null)}>Cerrar</button>
          </div>
        </div>
      )}
      {block && (
        <div className="team-sheet" role="dialog" aria-modal="true" aria-label="Bloquear tiempo">
          <div className="team-sheet-box"><TiempoLibre kind={block} date={view === "dia" ? date : today} staff={staff} onDone={() => { setBlock(null); bump(); }} onCancel={() => setBlock(null)} /></div>
        </div>
      )}
    </div>
  );
}

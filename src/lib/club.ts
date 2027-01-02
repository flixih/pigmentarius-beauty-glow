import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// Admin screens use many joined queries; a loose client keeps them readable.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export async function callFn(name: string, body: Row): Promise<Row> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const j = await error.context.json();
        if (j?.error) msg = typeof j.error === "string" ? j.error : JSON.stringify(j.error);
      } catch { /* keep default */ }
    }
    throw new Error(msg);
  }
  return data ?? {};
}

export async function q<T = Row[]>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

/** An appointment with everything a card shows. Employees read clients through team_clients, which hides phone, email, birthday and notes. */
export const APPT_SEL = "*, clients(*), services(*), staff(*), payments:team_payments(*), promo:promos(*), price:appointment_prices(price)";
export const TEAM_APPT_SEL = "*, clients:team_clients(*), services(*), staff(*), payments:team_payments(*), promo:promos(*)";

/** What an unconfirmed booking asked for: the exact time when it came from online booking, or a day and part of the day. */
export const askedFor = (a: Row) => (a.start_at ? fmtDateTime(a.start_at) : `${a.preferred_date ?? "Sin día"} · ${WINDOWS[a.preferred_window]?.es ?? "Sin hora"}`);

export const CONV: Record<string, { icon: string; es: string; en: string; long_es: string; long_en: string }> = {
  chatty: { icon: "💬", es: "Conversar", en: "Chat", long_es: "Conversar y pasarla bien", long_en: "Chat and have a good time" },
  quiet: { icon: "🤫", es: "Silencio", en: "Quiet", long_es: "Relajarme en silencio", long_en: "Relax in silence" },
  depends: { icon: "↔", es: "Depende", en: "Depends", long_es: "Depende del día", long_en: "Depends on the day" },
};

export const CATEGORIES: Record<string, string> = {
  hair_color: "Color", keratin: "Keratina y tratamientos", cut: "Corte", brows: "Cejas", microblading: "Microblading",
  permanent_makeup: "Maquillaje permanente", nails: "Uñas", waxing: "Wax", laser: "Láser", facial: "Facial",
};

export const STATUS: Record<string, string> = {
  requested: "Solicitada", confirmed: "Confirmada", cancelled: "Cancelada", rescheduling: "Por reprogramar",
  arrived: "Llegó", completed: "Completada", no_show: "No-show",
};

export const WINDOWS: Record<string, { es: string; en: string }> = {
  morning: { es: "Mañana", en: "Morning" }, midday: { es: "Mediodía", en: "Midday" }, afternoon: { es: "Tarde", en: "Afternoon" },
};

export const REWARD_TYPES: Record<string, string> = {
  second_visit: "Segunda visita", loyalty: "Sellos", birthday: "Cumpleaños", winback: "Te extrañamos", manual: "Manual", referral: "Trajo a una amiga",
};

const TZ = "America/Puerto_Rico";
const PR_OFFSET = 4 * 3600e3; // UTC-4 all year
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PR", { timeZone: TZ, ...o });
export const fmtTime = (iso?: string | null) => (iso ? f({ hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)) : "—");
export const fmtDay = (iso?: string | null) => (iso ? f({ weekday: "short", day: "numeric", month: "short" }).format(new Date(iso)) : "—");
export const fmtDateTime = (iso?: string | null) => (iso ? `${fmtDay(iso)} · ${fmtTime(iso)}` : "—");
export const todayPR = () => new Date(Date.now() - PR_OFFSET).toISOString().slice(0, 10);
export const toLocalInput = (iso: string) => new Date(new Date(iso).getTime() - PR_OFFSET).toISOString().slice(0, 16);
export const fromLocalInput = (v: string) => new Date(`${v}:00-04:00`).toISOString();
export const dayRange = (d: string): [string, string] => [
  new Date(`${d}T00:00:00-04:00`).toISOString(),
  new Date(`${d}T23:59:59.999-04:00`).toISOString(),
];
export const fmtValue = (value: number, type: string) => (type === "percent" ? `${Number(value)}%` : `$${Number(value)}`);
export const fullName = (c?: Row | null) => (c ? `${c.first_name} ${c.last_name ?? ""}`.trim() : "—");
export const cleanSearch = (s: string) => s.replace(/[^\p{L}\p{N}+ ]/gu, "").trim();

/** Same rule as normalizePhone() in the functions: 10 digits, 11 starting with 1, or an international +number. */
export const phoneOk = (raw: string) => {
  const d = raw.replace(/\D/g, "");
  return d.length === 10 || (d.length === 11 && d.startsWith("1")) || (raw.trim().startsWith("+") && d.length >= 8 && d.length <= 15);
};

/** Which field a club-public 400 points at ({"phone":["invalid"]} arrives as its JSON text), or "" for anything else. */
export const errorField = (e: unknown): string => {
  const m = (e as Error)?.message ?? "";
  return (["phone", "name", "preferred_date", "date", "service_id"].find((k) => m.includes(`"${k}"`)) ?? "");
};

/** YYYY-MM-DD plus n days. */
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
/** Monday of the week that holds this day. */
export const weekStart = (d: string) => addDays(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7));
/** The Puerto Rico calendar day of a timestamp. */
export const prDate = (iso: string) => toLocalInput(iso).slice(0, 10);
const apptSpan = (a: Row): [number, number] => {
  const s = new Date(a.start_at).getTime();
  return [s, a.end_at ? new Date(a.end_at).getTime() : s + 3600e3];
};
/** True when two appointments share time (an appointment with no end counts as one hour). */
export const apptsOverlap = (a: Row, b: Row) => {
  const [as, ae] = apptSpan(a);
  const [bs, be] = apptSpan(b);
  return as < be && bs < ae;
};
/** Ids of appointments whose stylist has another open appointment at the same time. */
export function overlapIds(list: Row[]): Set<string> {
  const open = list.filter((a) => a.staff_id && a.start_at && ["confirmed", "arrived", "rescheduling"].includes(a.status));
  const out = new Set<string>();
  open.forEach((a, i) => open.slice(i + 1).forEach((b) => {
    if (a.staff_id === b.staff_id && apptsOverlap(a, b)) { out.add(a.id); out.add(b.id); }
  }));
  return out;
}

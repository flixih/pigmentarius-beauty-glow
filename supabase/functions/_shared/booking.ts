// Free times for online booking, with the owner's own daily limits. Same rules as src/lib/limits.ts (the panel's warning).
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

export const BROWS = new Set(['f3e59847-1389-5dbe-a81c-33cf6b3eb1cc', '9de6c725-cdd4-44e9-8112-bfe84b15a555', 'b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c03'])
export const LINER = new Set(['73bd26c7-f095-4f0d-909d-a253f3a62e82'])
export const HIGHLIGHTS = new Set(['281c4626-911b-4d2f-be7a-89be561c83c7', 'b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c01'])
const OPEN = 9 * 60, CLOSE = 17 * 60, STEP = 30, REST = 15, LEAD = 60, MAX_DAYS = 180
const OPEN_DAYS = [2, 3, 4, 5, 6]
const MIN = 60e3
const pmu = (id?: string | null) => !!id && (BROWS.has(id) || LINER.has(id))

export const dayStart = (date: string) => Date.parse(`${date}T00:00:00-04:00`)
export const prToday = (now = Date.now()) => new Date(now - 4 * 3600e3).toISOString().slice(0, 10)

export type DayData = { appts: Row[]; off: Row[]; staff: Row[] }

/** Pure: the free start times (minutes after midnight, Puerto Rico) of one service on one day. */
export function openTimes(date: string, svc: Row, s: Row, day: DayData, now = Date.now()): { times: number[]; staffId: string | null } {
  const dow = new Date(`${date}T12:00:00Z`).getUTCDay()
  const today = prToday(now)
  const none = { times: [], staffId: null }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(dow) || !OPEN_DAYS.includes(dow) || date < today) return none
  if (dayStart(date) > now + MAX_DAYS * 86400e3) return none
  if ((s.closed_dates ?? []).some((c: string) => String(c).slice(0, 10) === date)) return none

  const base = dayStart(date)
  const at = (iso: string) => (Date.parse(iso) - base) / MIN
  const appts = day.appts
    .filter((a) => a.start_at && !['cancelled', 'no_show'].includes(a.status) && !(a.hold_until && Date.parse(a.hold_until) < now))
    .map((a) => ({ sid: a.service_id, staff: a.staff_id, s: at(a.start_at), e: a.end_at ? at(a.end_at) : at(a.start_at) + 60 }))
  const off = day.off.map((o) => ({ staff: o.staff_id, s: at(o.start_at), e: at(o.end_at) }))
  const count = (set: Set<string>) => appts.filter((a) => set.has(a.sid)).length

  // Her limits for the whole day
  if (BROWS.has(svc.id) && count(BROWS) >= 2) return none
  if (LINER.has(svc.id) && count(LINER) >= 1) return none
  if (HIGHLIGHTS.has(svc.id) && count(HIGHLIGHTS) >= (dow >= 5 ? 2 : 1)) return none

  const dur = Number(svc.duration_min) || 60
  // Who does this kind of service. Only one person: her own calendar decides. Several: how many clients the salon takes at once.
  const able = day.staff.filter((x) => (x.services ?? []).includes(svc.category))
  const only = able.length === 1 ? able[0].id as string : null
  const capacity = Number(dow >= 5 ? s.capacity_weekend : s.capacity_week) || 3
  const last = BROWS.has(svc.id) ? Math.min(13 * 60, CLOSE - dur) : CLOSE - dur
  const earliest = date === today ? (now - base) / MIN + LEAD : 0
  const times: number[] = []
  for (let t = OPEN; t <= last; t += STEP) {
    if (t < earliest) continue
    const e = t + dur
    const hits = (x: { s: number; e: number }) => x.s < e && t < x.e
    if (off.some((o) => !o.staff && hits(o))) continue
    if (only) {
      if (off.some((o) => o.staff === only && hits(o))) continue
      const busy = appts.some((a) => a.staff === only &&
        a.s < e + (pmu(svc.id) ? REST : 0) && t < a.e + (pmu(a.sid) ? REST : 0))
      if (busy) continue
    } else {
      const away = new Set(off.filter((o) => o.staff && hits(o)).map((o) => o.staff)).size
      // The busiest moment inside the visit must leave room for one more client.
      const mine = appts.filter(hits)
      const peak = Math.max(0, ...[t, ...mine.map((a) => a.s).filter((x) => x > t)].map((m) => mine.filter((a) => a.s <= m && m < a.e).length))
      if (peak >= capacity - away) continue
    }
    times.push(t)
  }
  return { times, staffId: only }
}

// deno-lint-ignore no-explicit-any
export async function loadDay(d: any, date: string, ignore?: string): Promise<DayData> {
  const from = new Date(dayStart(date)).toISOString(), to = new Date(dayStart(date) + 86400e3).toISOString()
  const [a, o, st] = await Promise.all([
    d.from('appointments').select('id, service_id, staff_id, start_at, end_at, status, hold_until').gte('start_at', from).lt('start_at', to).limit(500),
    d.from('time_off').select('staff_id, start_at, end_at').lt('start_at', to).gt('end_at', from).limit(200),
    d.from('staff').select('id, services').eq('active', true),
  ])
  const err = a.error ?? o.error ?? st.error
  if (err) throw new Error(err.message)
  return { appts: a.data.filter((x: Row) => x.id !== ignore), off: o.data, staff: st.data }
}

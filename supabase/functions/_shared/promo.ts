// Promotions with one shared code: the same rules online and at the salon.
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

export const cleanCode = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
const prDay = (now = Date.now()) => new Date(now - 4 * 3600e3).toISOString().slice(0, 10)

export type PromoProblem = '' | 'not_found' | 'expired' | 'not_started' | 'day' | 'service' | 'used'

/** Pure: why this promo does not apply to this service and visit day (YYYY-MM-DD). Parts not chosen yet are not judged. */
export function promoProblem(p: Row | null, at: { service_id?: string | null; date?: string | null }, now = Date.now()): PromoProblem {
  if (!p || !p.active) return 'not_found'
  const date = at.date || null
  // The visit has to fall inside the promo, whatever day she books.
  if (p.ends_on && (date ?? prDay(now)) > p.ends_on) return 'expired'
  if (date && p.starts_on && date < p.starts_on) return 'not_started'
  if (date && p.days?.length && !p.days.includes(new Date(`${date}T12:00:00Z`).getUTCDay())) return 'day'
  if (at.service_id && p.service_ids?.length && !p.service_ids.includes(at.service_id)) return 'service'
  return ''
}

export async function findPromo(d: Row, code: unknown): Promise<Row | null> {
  const c = cleanCode(code)
  if (c.length < 3) return null
  const { data, error } = await d.from('promos').select('*').eq('code', c).maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

/** True when she already has another visit with this once-per-client promo. Cancelled, missed and unpaid bookings do not count. */
export async function promoUsed(d: Row, p: Row, clientId: string, ignoreAppt?: string): Promise<boolean> {
  if (!p.once_per_client) return false
  const { data, error } = await d.from('appointments').select('id, status, hold_until').eq('promo_id', p.id).eq('client_id', clientId).limit(50)
  if (error) throw new Error(error.message)
  return data.some((a: Row) => a.id !== ignoreAppt && !['cancelled', 'no_show'].includes(a.status) && !(a.hold_until && Date.parse(a.hold_until) < Date.now()))
}

export const PROMO_ES: Record<string, string> = {
  not_found: 'Ese código no existe o está apagado', expired: 'Ese código ya venció', not_started: 'Ese código todavía no ha empezado',
  day: 'Ese código no sirve ese día', service: 'Ese código no aplica a ese servicio', used: 'Esta clienta ya usó ese código',
}

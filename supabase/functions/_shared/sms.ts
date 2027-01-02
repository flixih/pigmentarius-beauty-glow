// Single SMS engine: every flow sends through sendSms() so consent, quiet hours,
// the 7-day marketing limit and the queue are enforced in one place.
import { createClient } from 'npm:@supabase/supabase-js@2'

export const db = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
// deno-lint-ignore no-explicit-any
export type DB = any
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

export const MARKETING = ['rebook', 'winback', 'birthday', 'campaign']
// Offers: these also wait for the owner's "Ofertas" switch.
const PROMO = [...MARKETING, 'second_visit', 'referral', 'opening']
const TZ = 'America/Puerto_Rico'
const PR_OFFSET = 4 * 3600e3 // Puerto Rico is UTC-4 all year

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } })

export async function getSettings(d: DB): Promise<Row> {
  const { data } = await d.from('settings').select('*').single()
  return data
}

const toMin = (t: string) => {
  const [h, m] = String(t).split(':').map(Number)
  return h * 60 + (m || 0)
}
export const prNow = (now = new Date()) => new Date(now.getTime() - PR_OFFSET)
export const prMinutes = (now = new Date()) => prNow(now).getUTCHours() * 60 + prNow(now).getUTCMinutes()

/** null when texting is allowed now, otherwise the next allowed moment. */
export function quietUntil(s: Row, now = new Date()): Date | null {
  const start = toMin(s.quiet_hours_start), end = toMin(s.quiet_hours_end), cur = prMinutes(now)
  if (cur >= start && cur < end) return null
  const p = prNow(now)
  const midnight = Date.UTC(p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate()) + PR_OFFSET
  return new Date(midnight + (cur >= end ? 86400e3 : 0) + start * 60e3)
}

const loc = (lang: string) => (lang === 'en' ? 'en-US' : 'es-PR')
export const fmtDate = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(loc(lang), { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
export const fmtTime = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(loc(lang), { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso))
export const fmtValue = (value: number, type: string) => (type === 'percent' ? `${Number(value)}%` : `$${Number(value)}`)
export const serviceName = (svc: Row | null | undefined, lang: string) =>
  svc ? (lang === 'en' ? svc.name_en : svc.name_es) : lang === 'en' ? 'appointment' : 'cita'

// Texts are billed per segment: 160 characters in the basic SMS alphabet (GSM-7), but only 70 once a
// single character falls outside it (emoji, á, í, ó, ú, curly quotes). Swap those for plain letters so
// each text stays one segment. é, ñ, ü, ¿ and ¡ are part of GSM-7 and stay as they are.
const GSM = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà^{}\\[~]|€"
const SWAP: Record<string, string> = {
  á: 'a', í: 'i', ó: 'o', ú: 'u', Á: 'A', Í: 'I', Ó: 'O', Ú: 'U', â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', ç: 'c',
  '“': '"', '”': '"', '‘': "'", '’': "'", '–': '-', '—': '-', '…': '...', '·': '-', '•': '-', '\u00a0': ' ',
}
export function toGsm(text: string): string {
  let out = ''
  for (const ch of text.normalize('NFC')) {
    if (GSM.includes(ch)) out += ch
    else if (SWAP[ch] !== undefined) out += SWAP[ch]
    else {
      const plain = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      if (plain.length === 1 && GSM.includes(plain)) out += plain
      // anything else (emoji, symbols) is dropped
    }
  }
  return out.replace(/ {2,}/g, ' ').replace(/ ([.,!?])/g, '$1').trim()
}

export const render = (body: string, vars: Row) =>
  body.replace(/\{\{(\w+)\}\}/g, (_m, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])))

export async function template(d: DB, key: string, lang: string): Promise<string> {
  const { data } = await d.from('sms_templates').select('body_es, body_en').eq('key', key).maybeSingle()
  if (!data) return ''
  return lang === 'en' ? data.body_en : data.body_es
}

export function normalizePhone(raw: unknown): string | null {
  const str = String(raw ?? '').trim()
  const digits = str.replace(/\D/g, '')
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  if (str.startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`
  return null
}

export async function canMarket(d: DB, clientId: string): Promise<boolean> {
  const since = new Date(Date.now() - 7 * 86400e3).toISOString()
  const { count } = await d.from('sms_messages').select('id', { count: 'exact', head: true })
    .eq('client_id', clientId).eq('direction', 'out').in('type', MARKETING).in('status', ['queued', 'sent']).gte('created_at', since)
  return !count
}

const twilioReady = (s: Row) => !!(Deno.env.get('LOVABLE_API_KEY') && Deno.env.get('TWILIO_API_KEY') && s.sms_from_number)

async function deliver(d: DB, s: Row, row: Row): Promise<string> {
  if (!twilioReady(s)) {
    await d.from('sms_messages').update({ error: 'twilio_not_connected' }).eq('id', row.id)
    return 'queued'
  }
  let ok = false, sid: string | null = null, error: string | null = null
  try {
    const r = await fetch('https://connector-gateway.lovable.dev/twilio/Messages.json', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
        'X-Connection-Api-Key': Deno.env.get('TWILIO_API_KEY')!,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: row.phone, From: s.sms_from_number, Body: toGsm(row.body) }),
    })
    const text = await r.text()
    if (r.ok) {
      ok = true
      try { sid = JSON.parse(text).sid ?? null } catch { /* ignore */ }
    } else {
      error = `[${r.status}] ${text.slice(0, 400)}`
      console.error('Twilio send failed', error)
    }
  } catch (e) {
    error = (e as Error).message
  }
  await d.from('sms_messages').update({
    status: ok ? 'sent' : 'failed', twilio_sid: sid, error, sent_at: ok ? new Date().toISOString() : null,
  }).eq('id', row.id)
  return ok ? 'sent' : 'failed'
}

export type SendOpts = {
  client_id?: string
  client?: Row | null
  to_phone?: string | null
  template?: string
  body?: string
  vars?: Row
  type: string
  /** reply to something the person just sent: skip quiet hours */
  immediate?: boolean
  /** opt-out confirmation / HELP: send even without consent */
  force?: boolean
  settings?: Row
}

export async function sendSms(d: DB, o: SendOpts): Promise<Row> {
  const s = o.settings ?? (await getSettings(d))
  // The owner's switches. While off nothing is sent or queued; only the answer to STOP, ALTA or AYUDA still goes out.
  if (!o.force && (!s.texts_enabled || (PROMO.includes(o.type) && !s.promos_enabled))) return { skipped: 'paused' }
  let client = o.client ?? null
  if (!client && o.client_id) client = (await d.from('clients').select('*').eq('id', o.client_id).maybeSingle()).data
  const phone = client ? client.phone : o.to_phone
  if (!phone) return { skipped: 'no_phone' }
  if (client && !o.force && (!client.sms_opt_in || client.sms_opted_out_at)) return { skipped: 'no_consent' }
  if (client && MARKETING.includes(o.type) && !(await canMarket(d, client.id))) return { skipped: 'marketing_limit' }

  const lang = client?.language === 'en' ? 'en' : 'es'
  let body = o.template ? await template(d, o.template, lang) : (o.body ?? '')
  let origin = 'https://pigmentariuspr.com'
  try { origin = new URL(s.booking_link).origin } catch { /* keep default */ }
  body = render(body, {
    card_link: client?.card_token ? `${origin}/t/${client.card_token}` : '',
    name: client?.first_name ?? '', phone: s.salon_phone, link: s.booking_link, address: s.salon_address,
    review_url: s.google_review_url, stamps_goal: s.stamps_for_reward, stamps: client?.stamps ?? 0, ...(o.vars ?? {}),
  }).trim()
  if (!body) return { skipped: 'empty' }

  if (client && !o.force) {
    const { count } = await d.from('sms_messages').select('id', { count: 'exact', head: true })
      .eq('client_id', client.id).eq('direction', 'out')
    if (!count) body += ' ' + (await template(d, 'stop_footer', lang))
  }
  body = toGsm(body)

  const wait = o.immediate ? null : quietUntil(s)
  const { data: row, error } = await d.from('sms_messages').insert({
    client_id: client?.id ?? null, phone, direction: 'out', body, type: o.type, status: 'queued',
    send_after: wait ? wait.toISOString() : null,
  }).select().single()
  if (error) return { error: error.message }
  if (wait) return { status: 'queued', id: row.id }
  return { status: await deliver(d, s, row), id: row.id }
}

export const ownerAlert = (d: DB, s: Row, tpl: string, vars: Row, immediate = true) =>
  sendSms(d, { to_phone: s.owner_alert_phone, template: tpl, vars, type: 'owner_alert', immediate, settings: s })

/** Sends waiting messages whose time has come. Client texts wait for allowed hours. */
export async function flushQueue(d: DB, limit = 100): Promise<Row> {
  const s = await getSettings(d)
  if (!twilioReady(s) || !s.texts_enabled) return { connected: false, sent: 0, failed: 0 }
  const now = new Date().toISOString()
  let q = d.from('sms_messages').select('*, clients(sms_opt_in, sms_opted_out_at)')
    .eq('direction', 'out').eq('status', 'queued').or(`send_after.is.null,send_after.lte."${now}"`)
    .order('created_at').limit(limit)
  const quiet = quietUntil(s) !== null
  if (quiet) q = q.is('client_id', null)
  const { data } = await q
  let sent = 0, failed = 0
  for (const row of data ?? []) {
    if (row.clients && (!row.clients.sms_opt_in || row.clients.sms_opted_out_at)) {
      await d.from('sms_messages').update({ status: 'failed', error: 'opted_out' }).eq('id', row.id)
      failed++
      continue
    }
    const st = await deliver(d, s, row)
    if (st === 'sent') sent++
    else failed++
  }
  return { connected: true, sent, failed, quiet }
}

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export async function createReward(d: DB, r: { client_id: string; type: string; description: string; value: number; value_type: string; expires_at: string | null }) {
  for (let i = 0; i < 6; i++) {
    const rnd = crypto.getRandomValues(new Uint8Array(4))
    const code = 'PIG-' + Array.from(rnd, (b) => ALPHABET[b % ALPHABET.length]).join('')
    const { data, error } = await d.from('rewards').insert({ ...r, code }).select().single()
    if (!error) return data as Row
    if (error.code !== '23505') throw new Error(error.message)
  }
  throw new Error('Could not create reward code')
}

/** The signed-in panel account and its role ('owner' | 'staff'), or null when the caller is not on the team. */
export async function requireTeam(req: Request, d: DB): Promise<{ user: Row; role: 'owner' | 'staff' } | null> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data } = await d.auth.getUser(token)
  const u = data?.user
  if (!u?.email || !u.email_confirmed_at) return null
  const { data: a } = await d.from('admins').select('email, role').eq('email', u.email.toLowerCase()).maybeSingle()
  if (!a) return null
  return { user: u, role: a.role === 'owner' ? 'owner' : 'staff' }
}

/** Owners only. Staff accounts never pass this. */
export async function requireAdmin(req: Request, d: DB): Promise<Row | null> {
  const me = await requireTeam(req, d)
  return me?.role === 'owner' ? me.user : null
}

// Booking deposits: Stripe Checkout (cards) and ATH Móvil. A deposit counts as paid only after this server asked the
// provider itself; nothing the browser says is trusted. Keys: STRIPE_SECRET_KEY, ATHM_PUBLIC_TOKEN.
import { ownerAlert, sendSms, serviceName, fmtDate, fmtTime } from './sms.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const ATH = 'https://payments.athmovil.com/api/business-transaction/ecommerce'
const env = (k: string) => (Deno.env.get(k) ?? '').trim()
export const payConfig = () => ({ card: !!env('STRIPE_SECRET_KEY'), ath: !!env('ATHM_PUBLIC_TOKEN') })
const iso = (ms: number) => new Date(ms).toISOString()

async function stripe(path: string, form?: Record<string, string>, method = 'POST'): Promise<Row> {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: form ? new URLSearchParams(form) : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`stripe ${r.status}: ${j?.error?.code ?? j?.error?.type ?? ''}`)
  return j
}
async function ath(path: string, body: Row, token?: string): Promise<Row> {
  const r = await fetch(`${ATH}/${path}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j?.status !== 'success') throw new Error(`ath ${r.status}: ${j?.errorcode ?? ''}`)
  return j.data ?? {}
}

const insertPayment = async (d: Row, row: Row) => {
  const { error } = await d.from('appointment_payments').insert(row)
  if (error) throw new Error(error.message)
}

/** Opens (or reopens) the Stripe page for this booking. */
export async function startCard(d: Row, s: Row, a: Row): Promise<string> {
  let origin = 'https://pigmentariuspr.com'
  try { origin = new URL(s.booking_link).origin } catch { /* keep default */ }
  const back = `${origin}/reservar?pago=${a.booking_key}`
  // Stripe closes the page before the hold ends, so nobody can pay for a time already given away.
  const session = await stripe('checkout/sessions', {
    mode: 'payment', success_url: back, cancel_url: `${back}&volver=1`, client_reference_id: a.id,
    expires_at: String(Math.floor(Date.now() / 1000) + 31 * 60),
    'payment_method_types[0]': 'card', locale: a.clients?.language === 'en' ? 'en' : 'es',
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(Math.round(Number(a.services.deposit_amount) * 100)),
    'line_items[0][price_data][product_data][name]': `Depósito · ${a.services.name_es} · Pigmentarius`,
    'metadata[appointment_id]': a.id,
  })
  await insertPayment(d, { appointment_id: a.id, provider: 'stripe', amount: a.services.deposit_amount, external_id: session.id })
  await d.from('appointments').update({ hold_until: iso(Date.now() + 34 * 60e3) }).eq('id', a.id).not('hold_until', 'is', null)
  return session.url
}

/** Sends the payment request to her ATH Móvil app. */
export async function startAth(d: Row, a: Row, phone: string): Promise<void> {
  const total = Number(a.services.deposit_amount)
  const data = await ath('payment', {
    env: 'production', publicToken: env('ATHM_PUBLIC_TOKEN'), timeout: 600, total, tax: 0, subtotal: total,
    metadata1: 'Deposito de cita', metadata2: String(a.id).slice(0, 36), phoneNumber: phone,
    items: [{ name: 'Deposito de cita', description: String(a.services.name_es).slice(0, 60), quantity: 1, price: total, tax: 0, metadata: null }],
  })
  if (!data.ecommerceId) throw new Error('ath: no ticket')
  await insertPayment(d, { appointment_id: a.id, provider: 'athmovil', amount: total, external_id: data.ecommerceId, auth_token: data.auth_token ?? null })
  await d.from('appointments').update({ hold_until: iso(Date.now() + 13 * 60e3) }).eq('id', a.id).not('hold_until', 'is', null)
}

/** Asks the provider about one pending payment. Throws when the provider cannot be reached, so the caller tries later. */
async function ask(p: Row): Promise<{ state: 'paid' | 'pending' | 'failed'; reference?: string; url?: string }> {
  if (p.provider === 'stripe') {
    const x = await stripe(`checkout/sessions/${p.external_id}`, undefined, 'GET')
    if (x.payment_status === 'paid' && x.currency === 'usd' && x.amount_total === Math.round(Number(p.amount) * 100)) {
      return { state: 'paid', reference: String(x.payment_intent ?? x.id) }
    }
    return x.status === 'open' ? { state: 'pending', url: x.url } : { state: x.status === 'complete' ? 'pending' : 'failed' }
  }
  const find = () => ath('business/findPayment', { ecommerceId: p.external_id, publicToken: env('ATHM_PUBLIC_TOKEN') }, p.auth_token)
  let x = await find()
  // She accepted in her app; the business still has to take the payment.
  if (x.ecommerceStatus === 'CONFIRM') {
    try { await ath('authorization', {}, p.auth_token) } catch (e) { console.warn('ath authorization', (e as Error).message) }
    x = await find()
  }
  if (x.ecommerceStatus === 'COMPLETED') {
    if (Math.abs(Number(x.total) - Number(p.amount)) > 0.001) { console.error('ath amount mismatch', p.id); return { state: 'failed' } }
    return { state: 'paid', reference: String(x.referenceNumber ?? '') }
  }
  return { state: x.ecommerceStatus === 'CANCEL' ? 'failed' : 'pending' }
}

/** Checks every pending payment of a booking and confirms the appointment when one went through. */
export async function checkPayments(d: Row, s: Row, a: Row): Promise<{ state: 'paid' | 'pending' | 'none'; provider?: string; url?: string }> {
  const { data, error } = await d.from('appointment_payments').select('*').eq('appointment_id', a.id).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  const done = (data ?? []).find((p: Row) => p.status === 'paid')
  if (done) return { state: 'paid', provider: done.provider }
  let open: { state: 'pending'; provider: string; url?: string } | null = null
  for (const p of (data ?? []).filter((x: Row) => x.status === 'pending')) {
    const r = await ask(p)
    if (r.state === 'failed') await d.from('appointment_payments').update({ status: 'failed', auth_token: null }).eq('id', p.id).eq('status', 'pending')
    if (r.state === 'pending') open = open ?? { state: 'pending', provider: p.provider, url: r.url }
    if (r.state === 'paid') {
      // Claim it once, so two checks at the same time never confirm or text twice.
      const { data: won } = await d.from('appointment_payments').update({ status: 'paid', paid_at: iso(Date.now()), reference: r.reference, auth_token: null })
        .eq('id', p.id).eq('status', 'pending').select('id')
      if (won?.length) await confirmBooking(d, s, a, p)
      return { state: 'paid', provider: p.provider }
    }
  }
  return open ?? { state: 'none' }
}

async function confirmBooking(d: Row, s: Row, a: Row, p: Row) {
  // Only a booking still waiting is confirmed; if the salon already moved or cancelled it, the owner is told about the money.
  const { data: won, error } = await d.from('appointments').update({ status: 'confirmed', hold_until: null }).eq('id', a.id).eq('status', 'requested').select('id')
  if (error) throw new Error(error.message)
  const lang = a.clients?.language ?? 'es'
  try {
    if (won?.length) await sendSms(d, { client: a.clients, template: 'confirmation', type: 'confirmation', settings: s,
      vars: { service: serviceName(a.services, lang), date: fmtDate(a.start_at, lang), time: fmtTime(a.start_at, lang) } })
    await ownerAlert(d, s, 'owner_new_request', {
      name: `${a.clients?.first_name ?? ''} ${a.clients?.last_name ?? ''}`.trim(), client_phone: a.clients?.phone,
      service: serviceName(a.services, 'es'), date: fmtDate(a.start_at, 'es'), window: `${fmtTime(a.start_at, 'es')}, deposito $${Number(p.amount)} pagado`,
    }, false)
  } catch (e) { console.warn('booking texts skipped', (e as Error).message) }
}

/** Cancels what is still open with a provider before she switches to the other one, so she cannot pay twice. */
export async function closeOpen(d: Row, apptId: string) {
  const { data } = await d.from('appointment_payments').select('*').eq('appointment_id', apptId).eq('status', 'pending')
  for (const p of data ?? []) {
    if (p.provider === 'stripe') await stripe(`checkout/sessions/${p.external_id}/expire`, {})
    else await ath('business/cancel', { ecommerceId: p.external_id, publicToken: env('ATHM_PUBLIC_TOKEN') }, p.auth_token)
    await d.from('appointment_payments').update({ status: 'failed', auth_token: null }).eq('id', p.id).eq('status', 'pending')
  }
}

export const BOOKING = 'id, client_id, service_id, staff_id, start_at, end_at, status, hold_until, booking_key, clients(*), services(*)'

/** Every 15 minutes: confirms deposits whose page was closed early, and frees the times nobody paid for. */
export async function sweepHolds(d: Row, s: Row): Promise<Row> {
  const { data } = await d.from('appointments').select(BOOKING).not('hold_until', 'is', null).eq('status', 'requested').limit(100)
  let paid = 0, freed = 0
  for (const a of data ?? []) {
    try {
      const r = await checkPayments(d, s, a)
      if (r.state === 'paid') paid++
      else if (r.state === 'none' && Date.parse(a.hold_until) < Date.now() - 60e3) {
        await d.from('appointments').delete().eq('id', a.id).eq('status', 'requested').not('hold_until', 'is', null)
        freed++
      }
    } catch (e) { console.warn('hold left for the next round', (e as Error).message) }
  }
  // Money that arrived after the salon confirmed or cancelled the booking by hand.
  const { data: late } = await d.from('appointment_payments').select('appointment_id').eq('status', 'pending').lt('created_at', iso(Date.now() - 20 * 60e3)).limit(50)
  for (const id of new Set((late ?? []).map((p: Row) => p.appointment_id))) {
    if ((data ?? []).some((a: Row) => a.id === id)) continue
    const { data: a } = await d.from('appointments').select(BOOKING).eq('id', id).maybeSingle()
    try { if (a && (await checkPayments(d, s, a)).state === 'paid') paid++ } catch (e) { console.warn('late payment', (e as Error).message) }
  }
  return { paid, freed }
}

// The only public door: club card requests, booking requests, the stamp card and salon check-ins.
// It never returns a phone, last name or notes.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import { db, json, getSettings, ownerAlert, normalizePhone, serviceName, fmtDate, fmtTime, fmtValue } from '../_shared/sms.ts'
import { walletOn, walletSaveUrl } from '../_shared/wallet.ts'
import { appleOn } from '../_shared/apple.ts'
import { getCard, imageBytes, validImagePath } from '../_shared/card.ts'
import { renderStampPng } from '../_shared/stamp-art.ts'
import { dayStart, loadDay, openTimes } from '../_shared/booking.ts'
import { payConfig } from '../_shared/pay.ts'
import { findPromo, promoProblem, promoUsed } from '../_shared/promo.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const base = {
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(25),
  language: z.enum(['es', 'en']).default('es'),
  wants_conversation: z.enum(['chatty', 'quiet', 'depends']).default('depends'),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // honeypot
  ref: z.string().optional().catch(undefined),
  attribution: z.record(z.unknown()).optional().catch(undefined),
}
const Signup = z.object({
  ...base,
  // Texts are optional for the card: name and phone are what the card needs.
  consent: z.boolean().optional().default(false),
  email: z.string().trim().max(200).email().optional().or(z.literal('')),
  birthday_month: z.number().int().min(1).max(12).nullable().optional(),
  wants_openings: z.boolean().optional(),
})
const Booking = z.object({
  ...base,
  service_id: z.string().uuid(),
  preferred_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferred_window: z.enum(['morning', 'midday', 'afternoon']),
})
const Slot = z.object({ service_id: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
const BookSlot = z.object({
  ...base, ...Slot.shape,
  consent: z.boolean().optional().default(false), // texts are optional: she can book without them
  time: z.number().int().min(0).max(1440),
  promo: z.string().max(40).optional(),
})
const Intake = z.object({ answers: z.record(z.unknown()), submit: z.boolean().optional() })
const StampArtQuery = z.object({
  brand: z.string().regex(/^[a-z0-9_-]{1,40}$/).default('pigmentarius'),
  stamps: z.coerce.number().int().min(0).max(20),
  goal: z.coerce.number().int().min(1).max(20),
  v: z.string().max(200).default('gold-line-v1'),
})
const WINDOW: Record<string, string> = { morning: 'mañana', midday: 'mediodía', afternoon: 'tarde' }
const TOKEN = /^[A-Za-z0-9_-]{8,32}$/

const clip = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 100) : '')
/** Which link or ad brought her in. Only short plain strings are kept. */
function attribution(raw: unknown): Row | null {
  if (!raw || typeof raw !== 'object') return null
  const a = raw as Row
  const out = { source: clip(a.source), medium: clip(a.medium), campaign: clip(a.campaign), landing: clip(a.landing), ref: clip(a.ref) }
  return Object.values(out).some(Boolean) ? out : null
}
const refCode = (v: unknown) => clip(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const bad = (error: unknown, status = 400) => json({ error }, status, corsHeaders)
  const ok = (data: unknown) => json(data, 200, corsHeaders)
  try {
    const d = db()
    // Wallet card images (logos and artwork the owner uploaded, never client data): the bucket is private, this is their public address.
    if (req.method === 'GET') {
      const url = new URL(req.url)
      // Which build is live, to check that a code push reached the server.
      if (/\/version\/?$/.test(url.pathname)) return ok({ v: '2027-01-02a' })
      if (/\/stamp-art\/?$/.test(url.pathname)) {
        const q = StampArtQuery.safeParse(Object.fromEntries(url.searchParams))
        if (!q.success) return bad(q.error.flatten().fieldErrors)
        const card = await getCard(d, q.data.brand)
        const customPath = card.images?.google_hero?.['hero.png']
        const custom = customPath ? await imageBytes(d, customPath) : null
        const bytes = await renderStampPng(1032, 336, q.data.stamps, q.data.goal, custom, `${q.data.v}:${customPath ?? 'default'}`)
        if (!bytes) return bad('art_unavailable', 503)
        return new Response(bytes, { headers: { ...corsHeaders, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } })
      }
      const path = url.searchParams.get('p') ?? ''
      if (!/\/card-image\/?$/.test(url.pathname) || !validImagePath(path)) return bad('not_found', 404)
      const bytes = await imageBytes(d, path)
      if (!bytes) return bad('not_found', 404)
      return new Response(bytes, { headers: { ...corsHeaders, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } })
    }
    const b = await req.json().catch(() => ({}))

    if (b.action === 'services') {
      const { data } = await d.from('services').select('id, name_es, name_en, category, duration_min, deposit_amount, price_label')
        .eq('active', true).eq('online', true).order('sort_order')
      return ok({ services: data ?? [], pay: payConfig(), closed: (await getSettings(d)).closed_dates ?? [] })
    }

    // Free start times for one service on one day. Only minutes leave here, never whose appointments fill the rest.
    if (b.action === 'slots') {
      const q = Slot.safeParse(b)
      if (!q.success) return bad(q.error.flatten().fieldErrors)
      const { data: svc } = await d.from('services').select('*').eq('id', q.data.service_id).eq('active', true).eq('online', true).maybeSingle()
      if (!svc) return bad({ service_id: ['invalid'] })
      return ok({ times: openTimes(q.data.date, svc, await getSettings(d), await loadDay(d, q.data.date)).times })
    }

    // Does this promo code work for what she picked so far?
    if (b.action === 'promo') {
      const p = await findPromo(d, b.code)
      const problem = promoProblem(p, { service_id: typeof b.service_id === 'string' ? b.service_id : null, date: /^\d{4}-\d{2}-\d{2}$/.test(String(b.date ?? '')) ? b.date : null })
      if (!p || problem === 'not_found') return ok({ problem: 'not_found' })
      return ok({ problem, promo: { code: p.code, value: p.value, value_type: p.value_type, days: p.days, service_ids: p.service_ids, ends_on: p.ends_on } })
    }

    if (b.action === 'book_slot') {
      const q = BookSlot.safeParse(b)
      if (!q.success) return bad(q.error.flatten().fieldErrors)
      const p = q.data
      const phone = normalizePhone(p.phone)
      if (!phone) return bad({ phone: ['invalid'] })
      const s = await getSettings(d)
      const { data: svc } = await d.from('services').select('*').eq('id', p.service_id).eq('active', true).eq('online', true).maybeSingle()
      if (!svc) return bad({ service_id: ['invalid'] })
      const before = openTimes(p.date, svc, s, await loadDay(d, p.date))
      if (!before.times.includes(p.time)) return bad('slot_taken', 409)

      const promo = p.promo?.trim() ? await findPromo(d, p.promo) : null
      if (p.promo?.trim()) {
        const problem = promoProblem(promo, { service_id: svc.id, date: p.date })
        if (problem) return bad(`promo_${problem}`)
      }

      const now = new Date().toISOString()
      const attr = attribution(p.attribution)
      const optIn = p.consent ? { sms_opt_in: true, sms_opted_out_at: null } : {}
      let { data: client } = await d.from('clients').select('*').eq('phone', phone).maybeSingle()
      if (client) {
        // Anyone can type a phone here: an existing client is never renamed, only her yes to texts is added.
        if (p.consent && (!client.sms_opt_in || client.sms_opted_out_at)) {
          await d.from('clients').update({ ...optIn, sms_opt_in_at: now }).eq('id', client.id)
        }
        const { data: open } = await d.from('appointments').select('id, hold_until').eq('client_id', client.id)
          .eq('created_by', 'client').eq('status', 'requested').limit(20)
        if ((open ?? []).filter((x: Row) => !x.hold_until).length >= 3) return bad('too_many', 429)
        if ((open ?? []).filter((x: Row) => x.hold_until && Date.parse(x.hold_until) > Date.now()).length >= 3) return bad('too_many', 429)
      } else {
        const [first, ...rest] = p.name.split(/\s+/)
        const code = refCode(p.ref) || refCode(attr?.ref)
        const referrer = code ? (await d.from('clients').select('id').eq('referral_code', code).maybeSingle()).data : null
        const ins = await d.from('clients').insert({
          first_name: first, last_name: rest.join(' '), phone, language: p.language, wants_conversation: p.wants_conversation,
          ...optIn, ...(p.consent ? { sms_opt_in_at: now } : {}),
          source: referrer ? 'referral' : 'website', referred_by: referrer?.id ?? null,
          acq_source: attr?.source || (referrer ? 'referral' : null), acq_medium: attr?.medium || null,
          acq_campaign: attr?.campaign || null, acq_landing: attr?.landing || null,
        }).select().single()
        if (ins.error) throw new Error(ins.error.message)
        client = ins.data
      }

      if (promo && await promoUsed(d, promo, client.id)) return bad('promo_used')

      const cfg = payConfig()
      const deposit = Number(svc.deposit_amount) || 0
      const mustPay = deposit > 0 && (cfg.card || cfg.ath)
      const start = dayStart(p.date) + p.time * 60e3
      const key = Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => x.toString(16).padStart(2, '0')).join('')
      const { data: appt, error } = await d.from('appointments').insert({
        client_id: client.id, service_id: svc.id, staff_id: before.staffId, status: 'requested', created_by: 'client',
        start_at: new Date(start).toISOString(), end_at: new Date(start + (Number(svc.duration_min) || 60) * 60e3).toISOString(),
        preferred_date: p.date, preferred_window: p.time < 660 ? 'morning' : p.time < 840 ? 'midday' : 'afternoon',
        source: { ...(attr ?? {}), online: true }, booking_key: key, promo_id: promo?.id ?? null,
        hold_until: mustPay ? new Date(Date.now() + 15 * 60e3).toISOString() : null,
      }).select('id').single()
      if (error) throw new Error(error.message)
      // Someone else may have taken the time in the same second: look again with this booking left out.
      const after = openTimes(p.date, svc, s, await loadDay(d, p.date, appt.id))
      if (!after.times.includes(p.time)) {
        await d.from('appointments').delete().eq('id', appt.id)
        return bad('slot_taken', 409)
      }
      if (!mustPay) {
        await ownerAlert(d, s, 'owner_new_request', {
          name: `${client.first_name} ${client.last_name ?? ''}`.trim(), client_phone: client.phone,
          service: serviceName(svc, 'es'), date: fmtDate(new Date(start).toISOString(), 'es'), window: fmtTime(new Date(start).toISOString(), 'es'),
        }, false)
      }
      return ok({ ok: true, key, appointment_id: appt.id, deposit, must_pay: mustPay, pay: cfg })
    }

    if (b.action === 'ref') {
      const code = refCode(b.code)
      const { data } = code ? await d.from('clients').select('id').eq('referral_code', code).maybeSingle() : { data: null }
      return ok({ valid: !!data })
    }

    if (b.action === 'card') {
      const token = String(b.token ?? '')
      if (!TOKEN.test(token)) return bad('not_found', 404)
      const { data: c } = await d.from('clients').select('id, first_name, language, stamps, visit_count, referral_code')
        .eq('card_token', token).maybeSingle()
      if (!c) return bad('not_found', 404)
      const s = await getSettings(d)
      const { data: rw } = await d.from('rewards').select('code, description, value, value_type, expires_at')
        .eq('client_id', c.id).is('redeemed_at', null).or(`expires_at.is.null,expires_at.gt."${new Date().toISOString()}"`).order('expires_at')
      return ok({
        first_name: c.first_name, language: c.language, stamps: c.stamps, stamps_goal: s.stamps_for_reward,
        visit_count: c.visit_count, referral_code: c.referral_code, rewards: rw ?? [],
        referral_value: fmtValue(s.referral_value, s.referral_value_type), wallet: walletOn(), apple: await appleOn(d),
      })
    }

    // "Add to Google Wallet": the card token is the only key, like the card page itself.
    if (b.action === 'wallet') {
      const token = String(b.token ?? '')
      if (!TOKEN.test(token)) return bad('not_found', 404)
      if (!walletOn()) return ok({ url: null })
      const { data: c } = await d.from('clients').select('id, first_name, language, stamps, card_token, referral_code')
        .eq('card_token', token).maybeSingle()
      if (!c) return bad('not_found', 404)
      return ok({ url: await walletSaveUrl(d, await getSettings(d), c) })
    }

    // Owner questionnaire (/preguntas?k=TOKEN): the private link is the only key. It never changes settings.
    if (b.action === 'intake_get' || b.action === 'intake_save') {
      const s = await getSettings(d)
      const k = typeof b.k === 'string' ? b.k : ''
      if (k.length < 20 || !s.intake_token || k !== s.intake_token) return bad('bad_key', 403)
      const { data: row } = await d.from('onboarding_answers').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle()
      if (b.action === 'intake_get') {
        const { data: services } = await d.from('services').select('id, name_es, category').eq('active', true).order('sort_order')
        return ok({ answers: row?.answers ?? {}, submitted_at: row?.submitted_at ?? null, services: services ?? [] })
      }
      const p = Intake.safeParse(b)
      if (!p.success) return bad(p.error.flatten().fieldErrors)
      if (JSON.stringify(p.data.answers).length > 100000) return bad('too_big', 413)
      const now = new Date().toISOString()
      const patch = { answers: p.data.answers, updated_at: now, ...(p.data.submit ? { submitted_at: now } : {}) }
      const { error } = row
        ? await d.from('onboarding_answers').update(patch).eq('id', row.id)
        : await d.from('onboarding_answers').insert(patch)
      if (error) throw new Error(error.message)
      return ok({ ok: true, submitted_at: p.data.submit ? now : row?.submitted_at ?? null })
    }

    if (b.action === 'checkin') {
      const s = await getSettings(d)
      if (typeof b.k !== 'string' || !s.stamp_tag_key || b.k !== s.stamp_tag_key) return bad('bad_key', 403)
      // Only a browser that already holds the client's private card token may ask for a stamp.
      const token = String(b.token ?? '')
      if (b.phone || !TOKEN.test(token)) return bad('card_required')
      const c: Row | null = (await d.from('clients').select('id, first_name').eq('card_token', token).maybeSingle()).data
      if (!c) return ok({ state: 'no_card' })
      // one per client per Puerto Rico day (unique in the table)
      const { error } = await d.from('checkins').insert({ client_id: c.id })
      if (error && error.code !== '23505') throw new Error(error.message)
      if (!error) return ok({ state: 'pending', first_name: c.first_name })
      const today = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10)
      const { data: ck } = await d.from('checkins').select('status').eq('client_id', c.id).eq('day', today).maybeSingle()
      return ok({ state: ck?.status === 'approved' ? 'approved' : 'already', first_name: c.first_name })
    }

    if (b.action === 'openings') {
      const id = z.string().uuid().safeParse(b.appointment_id)
      if (!id.success) return bad('invalid')
      const { data: a } = await d.from('appointments')
        .select('client_id, created_by, created_at, services(category), clients(wants_openings, openings_categories)').eq('id', id.data).maybeSingle()
      if (!a || a.created_by !== 'client' || Date.now() - new Date(a.created_at).getTime() > 86400e3) return bad('invalid')
      const on = b.on !== false
      const prev: string[] = a.clients?.openings_categories ?? []
      const any = a.clients?.wants_openings && prev.length === 0 // already asked for any service: keep it that way
      const cat = a.services?.category
      const cats = !on || any || !cat ? (on ? prev : []) : Array.from(new Set([...prev, cat]))
      const { error } = await d.from('clients').update({ wants_openings: on, openings_categories: cats }).eq('id', a.client_id)
      if (error) throw new Error(error.message)
      return ok({ ok: true })
    }

    // The waiting screen on /club: only whoever holds the request's secret learns the outcome, and the card
    // token is handed over only after the team approved it.
    if (b.action === 'request_status') {
      const secret = String(b.request ?? '')
      if (!/^[a-f0-9]{32,96}$/.test(secret)) return ok({ state: 'expired' })
      const { data: r } = await d.from('card_requests').select('status, client_id, created_at').eq('secret', secret).maybeSingle()
      if (!r || r.status === 'expired') return ok({ state: 'expired' })
      if (r.status === 'rejected') return ok({ state: 'rejected' })
      if (r.status === 'pending') {
        return ok({ state: Date.now() - new Date(r.created_at).getTime() > 12 * 3600e3 ? 'expired' : 'pending' })
      }
      const { data: c } = r.client_id ? await d.from('clients').select('first_name, card_token').eq('id', r.client_id).maybeSingle() : { data: null }
      if (!c?.card_token) return ok({ state: 'pending' })
      return ok({ state: 'approved', card_token: c.card_token, first_name: c.first_name, wallet: walletOn(), apple: await appleOn(d) })
    }

    if (b.action !== 'signup' && b.action !== 'booking') return bad('Unknown action')

    const parsed = (b.action === 'signup' ? Signup : Booking).safeParse(b)
    if (!parsed.success) return bad(parsed.error.flatten().fieldErrors)
    // deno-lint-ignore no-explicit-any
    const p = parsed.data as any
    const phone = normalizePhone(p.phone)
    if (!phone) return bad({ phone: ['invalid'] })
    const [first, ...rest] = p.name.split(/\s+/)
    const now = new Date().toISOString()
    const s = await getSettings(d)
    const attr = attribution(p.attribution)

    const { data: existing } = await d.from('clients').select('*').eq('phone', phone).maybeSingle()

    // /club never creates a client and never texts the card: it leaves a request that the team approves in the salon.
    // The answer is the same whether or not the phone is already a client.
    if (b.action === 'signup') {
      const consent = p.consent === true
      const row = {
        first_name: first, last_name: rest.join(' '), phone, email: p.email ? p.email.toLowerCase() : null,
        language: p.language, wants_conversation: p.wants_conversation, birthday_month: p.birthday_month ?? null,
        consent, wants_openings: !!p.wants_openings && consent, // an open-spot notice is a text, so it needs the texts box
        ref: refCode(p.ref) || refCode(attr?.ref) || null, attribution: attr, existing_client_id: existing?.id ?? null,
      }
      // The same phone asking again within 30 minutes keeps its one request.
      const { data: open } = await d.from('card_requests').select('id, secret').eq('phone', phone).eq('status', 'pending')
        .gte('created_at', new Date(Date.now() - 30 * 60e3).toISOString()).order('created_at', { ascending: false }).limit(1)
      if (open?.[0]) {
        const { error } = await d.from('card_requests').update(row).eq('id', open[0].id).eq('status', 'pending')
        if (error) throw new Error(error.message)
        return ok({ ok: true, request: open[0].secret })
      }
      const secret = Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => x.toString(16).padStart(2, '0')).join('')
      const { error } = await d.from('card_requests').insert({ ...row, secret })
      if (error) throw new Error(error.message)
      return ok({ ok: true, request: secret })
    }

    const wasIn = !!existing?.sms_opt_in && !existing?.sms_opted_out_at
    const fields = {
      first_name: first, last_name: rest.join(' '), language: p.language, wants_conversation: p.wants_conversation,
      sms_opt_in: true, sms_opted_out_at: null, ...(wasIn ? {} : { sms_opt_in_at: now }),
    }
    let res
    if (existing) {
      res = await d.from('clients').update(fields).eq('id', existing.id).select().single()
    } else {
      // Referral and where she came from are written once, only when the client is new.
      const code = refCode(p.ref) || refCode(attr?.ref)
      const referrer = code ? (await d.from('clients').select('id').eq('referral_code', code).maybeSingle()).data : null
      res = await d.from('clients').insert({
        ...fields, phone,
        source: referrer ? 'referral' : 'website', referred_by: referrer?.id ?? null,
        acq_source: attr?.source || (referrer ? 'referral' : null), acq_medium: attr?.medium || null,
        acq_campaign: attr?.campaign || null, acq_landing: attr?.landing || null,
      }).select().single()
    }
    if (res.error) throw new Error(res.error.message)
    const client = res.data

    const today = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10)
    if (p.preferred_date < today) return bad({ preferred_date: ['past'] })
    const { data: svc } = await d.from('services').select('*').eq('id', p.service_id).maybeSingle()
    if (!svc) return bad({ service_id: ['invalid'] })
    const { data: appt, error } = await d.from('appointments').insert({
      client_id: client.id, service_id: svc.id, status: 'requested', created_by: 'client',
      preferred_date: p.preferred_date, preferred_window: p.preferred_window, source: attr,
    }).select('id').single()
    if (error) throw new Error(error.message)
    await ownerAlert(d, s, 'owner_new_request', {
      name: `${client.first_name} ${client.last_name}`.trim(), client_phone: client.phone,
      service: serviceName(svc, 'es'), date: fmtDate(`${p.preferred_date}T12:00:00-04:00`, 'es'), window: WINDOW[p.preferred_window],
    }, false)
    return ok({ ok: true, appointment_id: appt.id })
  } catch (e) {
    console.error('club-public', e)
    return bad('Server error', 500)
  }
})

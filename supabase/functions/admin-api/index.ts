// Panel actions that carry business rules (visits, stamps, rewards, campaigns).
// Owners may run every action; staff accounts only the ones in STAFF_ACTIONS.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { db, json, requireTeam, getSettings, sendSms, flushQueue, createReward, normalizePhone, quietUntil, render, template, fmtDate, fmtTime, fmtValue, serviceName, MARKETING } from '../_shared/sms.ts'
import { syncWallet as syncGoogle } from '../_shared/wallet.ts'
import { syncApple } from '../_shared/apple.ts'
import { getCard } from '../_shared/card.ts'
import { findPromo, PROMO_ES, promoProblem, promoUsed } from '../_shared/promo.ts'
import { cardGet, cardImage, cardSave } from './card.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const STATUSES = ['requested', 'confirmed', 'cancelled', 'rescheduling', 'arrived', 'completed', 'no_show']
const STAFF_ACTIONS = new Set(['create_client', 'save_appointment', 'set_status', 'manual_stamp', 'checkin_approve', 'checkin_reject',
  'send_card', 'redeem_reward', 'update_client', 'feedback_followed_up', 'team_context', 'card_lookup', 'card_request_approve', 'card_request_reject',
  'formula_add', 'time_off_save', 'time_off_delete'])
const days = (n: number) => new Date(Date.now() + n * 86400e3).toISOString()
/** Her Google Wallet and Apple Wallet cards follow every stamp or reward change. Neither can fail the caller. */
async function syncWallet(d: Row, s: Row, clientId: string) {
  await syncGoogle(d, s, clientId)
  await syncApple(d, clientId)
}

/**
 * "Pedir reseña" on the Wallet card: after a stamp, ONE text per client, ever, with the card's review link.
 * Every client is asked the same way, whatever her visit or rating was; sendSms() keeps consent and texting hours.
 * It takes the place of the 1-5 question for that visit, so she gets one text about it, not two.
 */
async function askCardReview(d: Row, s: Row, client: Row, apptId: string) {
  try {
    const card = await getCard(d)
    if (!card.ask_review || !card.review_url) return
    const { count } = await d.from('sms_messages').select('id', { count: 'exact', head: true })
      .eq('client_id', client.id).eq('direction', 'out').eq('type', 'card_review')
    if (count) return
    const r = await sendSms(d, { client, template: 'card_review', type: 'card_review', settings: s, vars: { review_link: card.review_url } })
    if (!r.skipped && !r.error) await d.from('appointments').update({ review_request_sent_at: new Date().toISOString() }).eq('id', apptId)
  } catch (e) {
    console.warn('card review request skipped', (e as Error).message)
  }
}

async function sendConfirmation(d: Row, s: Row, id: string) {
  const { data: a } = await d.from('appointments').select('*, clients(*), services(*)').eq('id', id).single()
  if (!a?.start_at) return
  const lang = a.clients?.language ?? 'es'
  await d.from('appointments').update({ reminder_sent_at: null, confirmed_by_client: false }).eq('id', id)
  await sendSms(d, { client: a.clients, template: 'confirmation', type: 'confirmation', settings: s,
    vars: { service: serviceName(a.services, lang), date: fmtDate(a.start_at, lang), time: fmtTime(a.start_at, lang) } })
}

async function complete(d: Row, s: Row, appt: Row) {
  const now = new Date().toISOString()
  await d.from('appointments').update({ status: 'completed', completed_at: now }).eq('id', appt.id)
  const { data: c } = await d.from('clients').select('*').eq('id', appt.client_id).single()
  const first = c.visit_count === 0
  const visitAt = appt.start_at && appt.start_at < now ? appt.start_at : now
  let stamps = c.stamps + 1
  const earned = stamps >= s.stamps_for_reward
  if (earned) stamps = 0
  await d.from('clients').update({
    visit_count: c.visit_count + 1, last_visit_at: visitAt, first_visit_at: c.first_visit_at ?? visitAt, stamps,
  }).eq('id', c.id)
  const client = { ...c, stamps }
  if (first && s.second_visit_enabled) {
    const expires = days(s.second_visit_valid_days)
    const rw = await createReward(d, { client_id: c.id, type: 'second_visit', description: 'Segunda visita',
      value: s.second_visit_value, value_type: s.second_visit_value_type, expires_at: expires })
    await sendSms(d, { client, template: 'second_visit', type: 'second_visit', settings: s,
      vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
  }
  // "Trae a una amiga": the friend's first visit earns the referrer a reward (earned, so no 7-day limit).
  if (first && c.referred_by && c.referred_by !== c.id) {
    const { data: ref } = await d.from('clients').select('*').eq('id', c.referred_by).maybeSingle()
    if (ref) {
      const expires = days(s.referral_valid_days)
      const rw = await createReward(d, { client_id: ref.id, type: 'referral', description: 'Trajiste a una amiga',
        value: s.referral_value, value_type: s.referral_value_type, expires_at: expires })
      await sendSms(d, { client: ref, template: 'referral_reward', type: 'referral', settings: s,
        vars: { friend: c.first_name, value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, ref.language) } })
      await syncWallet(d, s, ref.id)
    }
  }
  if (earned) {
    const expires = days(s.loyalty_valid_days)
    const rw = await createReward(d, { client_id: c.id, type: 'loyalty', description: 'Tarjeta de sellos completa',
      value: s.loyalty_reward_value, value_type: s.loyalty_reward_value_type, expires_at: expires })
    await sendSms(d, { client, template: 'loyalty', type: 'loyalty', settings: s,
      vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
  }
  await askCardReview(d, s, client, appt.id)
  // Her Wallet cards follow the new stamp count; a failure there never stops the visit.
  await syncWallet(d, s, c.id)
}

async function upsertClient(d: Row, s: Row, nc: Row) {
  const phone = normalizePhone(nc.phone)
  const first = String(nc.first_name ?? '').trim().slice(0, 60)
  if (!phone) throw new Error('Teléfono inválido')
  if (!first) throw new Error('Falta el nombre')
  const { data: ex } = await d.from('clients').select('*').eq('phone', phone).maybeSingle()
  if (ex) return ex
  const optIn = nc.sms_opt_in === true
  const { data, error } = await d.from('clients').insert({
    first_name: first, last_name: String(nc.last_name ?? '').trim().slice(0, 60), phone,
    language: nc.language === 'en' ? 'en' : 'es',
    wants_conversation: ['chatty', 'quiet', 'depends'].includes(nc.wants_conversation) ? nc.wants_conversation : 'depends',
    source: ['website', 'walk-in', 'referral', 'instagram'].includes(nc.source) ? nc.source : 'walk-in',
    sms_opt_in: optIn, sms_opt_in_at: optIn ? new Date().toISOString() : null,
    birthday_month: Number(nc.birthday_month) >= 1 && Number(nc.birthday_month) <= 12 ? Number(nc.birthday_month) : null,
  }).select().single()
  if (error) throw new Error(error.message)
  if (optIn) await sendSms(d, { client: data, template: 'welcome', type: 'welcome', settings: s })
  return data
}

async function recipients(d: Row, p: Row) {
  let q = d.from('clients').select('id, first_name, phone, language, last_visit_at').eq('sms_opt_in', true).is('sms_opted_out_at', null).limit(3000)
  const nv = Number(p.not_visited_days)
  if (nv > 0) q = q.or(`last_visit_at.is.null,last_visit_at.lt."${days(-nv)}"`)
  if (p.visits === 'once') q = q.eq('visit_count', 1)
  let list: Row[] = (await q).data ?? []
  if (p.category) {
    const { data } = await d.from('appointments').select('client_id, services!inner(category)').eq('status', 'completed').eq('services.category', p.category)
    const ids = new Set((data ?? []).map((x: Row) => x.client_id))
    list = list.filter((c) => ids.has(c.id))
  }
  const { data: recent } = await d.from('sms_messages').select('client_id').eq('direction', 'out')
    .in('type', MARKETING).in('status', ['queued', 'sent']).gte('created_at', days(-7))
  const blocked = new Set((recent ?? []).map((r: Row) => r.client_id))
  return { list: list.filter((c) => !blocked.has(c.id)), skipped: list.filter((c) => blocked.has(c.id)).length }
}

const prDay = (plus = 0) => new Date(Date.now() - 4 * 3600e3 + plus).toISOString().slice(0, 10)
const prDayRange = (): [string, string] => {
  const day = prDay()
  return [new Date(`${day}T00:00:00-04:00`).toISOString(), new Date(`${day}T23:59:59.999-04:00`).toISOString()]
}
const CATS = ['hair_color', 'keratin', 'cut', 'brows', 'microblading', 'permanent_makeup', 'nails', 'waxing', 'laser', 'facial']
const whenLabel = (date: string, lang: string) => {
  if (date === prDay()) return lang === 'en' ? 'today' : 'hoy'
  if (date === prDay(86400e3)) return lang === 'en' ? 'tomorrow' : 'mañana'
  return (lang === 'en' ? 'on ' : 'el ') + fmtDate(`${date}T12:00:00-04:00`, lang)
}

/** Opted-in clients who asked to hear about open spots, minus anyone already told today. */
async function openingList(d: Row, category: string) {
  const { data } = await d.from('clients').select('*').eq('sms_opt_in', true).is('sms_opted_out_at', null).eq('wants_openings', true).limit(2000)
  const all: Row[] = (data ?? []).filter((c: Row) => !category || !c.openings_categories?.length || c.openings_categories.includes(category))
  const { data: sent } = await d.from('sms_messages').select('client_id').eq('type', 'opening').eq('direction', 'out')
    .in('status', ['queued', 'sent']).gte('created_at', prDayRange()[0])
  const got = new Set((sent ?? []).map((r: Row) => r.client_id))
  return { list: all.filter((c) => !got.has(c.id)), skipped: all.filter((c) => got.has(c.id)).length }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const ok = (data: unknown) => json(data, 200, corsHeaders)
  try {
    const d = db()
    const me = await requireTeam(req, d)
    if (!me) return json({ error: 'No autorizado' }, 401, corsHeaders)
    const b: Row = await req.json().catch(() => ({}))
    if (typeof b.action !== 'string') return json({ error: 'Acción desconocida' }, 400, corsHeaders)
    if (me.role !== 'owner' && !STAFF_ACTIONS.has(b.action)) return json({ error: 'Solo la dueña puede hacer esto' }, 403, corsHeaders)
    const s = await getSettings(d)

    switch (b.action) {
      case 'create_client': {
        const c = await upsertClient(d, s, b.client ?? {})
        // Employees never get a client's phone or personal details back.
        return ok({ client: me.role === 'owner' ? c : { id: c.id, first_name: c.first_name, last_name: c.last_name } })
      }

      case 'formula_add': {
        const body = String(b.body ?? '').trim().slice(0, 2000)
        if (!body || typeof b.client_id !== 'string') throw new Error('Escribe la fórmula')
        const { error } = await d.from('client_formulas').insert({ client_id: b.client_id, body, created_by: me.user.email })
        if (error) throw new Error(error.message)
        return ok({ ok: true })
      }

      case 'time_off_save': {
        const from = Date.parse(b.start_at), to = Date.parse(b.end_at)
        if (!(to > from)) throw new Error('La hora de terminar tiene que ser después de la de empezar')
        if (to - from > 60 * 86400e3) throw new Error('Son demasiados días')
        const { error } = await d.from('time_off').insert({
          staff_id: b.staff_id || null, start_at: new Date(from).toISOString(), end_at: new Date(to).toISOString(),
          kind: b.kind === 'personal' ? 'personal' : 'time_off', note: String(b.note ?? '').trim().slice(0, 200) || null, created_by: me.user.email,
        })
        if (error) throw new Error(error.message)
        return ok({ ok: true })
      }

      case 'time_off_delete': {
        if (typeof b.id !== 'string') throw new Error('Falta el evento')
        const { error } = await d.from('time_off').delete().eq('id', b.id)
        if (error) throw new Error(error.message)
        return ok({ ok: true })
      }

      case 'save_appointment': {
        if (!STATUSES.includes(b.status)) throw new Error('Estado inválido')
        const clientId = b.new_client ? (await upsertClient(d, s, b.new_client)).id : b.client_id
        if (!clientId) throw new Error('Falta la clienta')
        if (!b.start_at || isNaN(Date.parse(b.start_at))) throw new Error('Falta la fecha y hora')
        const prev = b.id ? (await d.from('appointments').select('*').eq('id', b.id).single()).data : null
        // A promo already on the appointment stays as it was given; a new one has to fit the service, the day and the client.
        let promoId: string | null = prev?.promo_id ?? null
        if (typeof b.promo_code === 'string') {
          const promo = b.promo_code ? await findPromo(d, b.promo_code) : null
          if (b.promo_code && promo?.id !== promoId) {
            const date = new Date(Date.parse(b.start_at) - 4 * 3600e3).toISOString().slice(0, 10)
            const problem = promoProblem(promo, { service_id: b.service_id, date }) || (await promoUsed(d, promo!, clientId, b.id) ? 'used' : '')
            if (problem) throw new Error(PROMO_ES[problem])
          }
          promoId = promo?.id ?? null
        }
        const row = {
          promo_id: promoId,
          client_id: clientId, service_id: b.service_id || null, staff_id: b.staff_id || null,
          start_at: b.start_at, end_at: b.end_at || null, notes: b.notes || null,
          status: b.status === 'completed' ? (prev?.status ?? 'confirmed') : b.status, hold_until: null,
        }
        const res = prev
          ? await d.from('appointments').update(row).eq('id', prev.id).select().single()
          : await d.from('appointments').insert({ ...row, created_by: 'staff' }).select().single()
        if (res.error) throw new Error(res.error.message)
        const a = res.data
        const moved = !prev || prev.status !== 'confirmed' || new Date(prev.start_at ?? 0).getTime() !== new Date(a.start_at).getTime()
        if (b.status === 'confirmed' && moved) await sendConfirmation(d, s, a.id)
        if (b.status === 'completed' && prev?.status !== 'completed') await complete(d, s, a)
        return ok({ id: a.id })
      }

      case 'set_status': {
        if (!STATUSES.includes(b.status)) throw new Error('Estado inválido')
        const { data: a } = await d.from('appointments').select('*').eq('id', b.id).single()
        if (!a) throw new Error('Cita no encontrada')
        if (b.status === 'completed') {
          if (a.status !== 'completed') await complete(d, s, a)
        } else {
          await d.from('appointments').update({ status: b.status }).eq('id', a.id)
          if (b.status === 'confirmed' && a.status !== 'confirmed') await sendConfirmation(d, s, a.id)
        }
        return ok({ ok: true })
      }

      case 'manual_stamp': {
        const { data: c } = await d.from('clients').select('id').eq('id', b.client_id).maybeSingle()
        if (!c) throw new Error('Clienta no encontrada')
        const [from, to] = prDayRange()
        const { data: doneToday } = await d.from('appointments').select('id').eq('client_id', c.id)
          .eq('status', 'completed').gte('completed_at', from).lte('completed_at', to).limit(1)
        if (doneToday?.length) return ok({ ok: true, already: true })
        const { data: appt, error } = await d.from('appointments').insert({
          client_id: c.id, status: 'arrived', start_at: new Date().toISOString(), created_by: 'staff',
          notes: 'Visita sin cita (sello añadido por el equipo)',
        }).select().single()
        if (error) throw new Error(error.message)
        await complete(d, s, appt)
        return ok({ ok: true })
      }

      case 'team_context': {
        let origin = 'https://pigmentariuspr.com'
        try { origin = new URL(s.booking_link).origin } catch { /* keep default */ }
        return ok({ stamps_for_reward: s.stamps_for_reward, origin })
      }

      // The QR on an Apple Wallet card: only a signed-in team account can turn it into a client.
      case 'card_lookup': {
        const code = String(b.code ?? '')
        if (!/^[a-f0-9]{32,64}$/.test(code)) throw new Error('Ese código no es de una tarjeta del Club')
        const { data: p } = await d.from('apple_passes').select('client_id').eq('scan_code', code).maybeSingle()
        if (!p) throw new Error('Ese código no corresponde a ninguna tarjeta')
        return ok({ client_id: p.client_id })
      }

      case 'redeem_reward': {
        if (typeof b.id !== 'string') throw new Error('Falta la recompensa')
        const { data, error } = await d.from('rewards').update({ redeemed_at: new Date().toISOString() })
          .eq('id', b.id).is('redeemed_at', null).select('id, client_id')
        if (error) throw new Error(error.message)
        if (!data?.length) throw new Error('Ese código ya fue canjeado')
        await syncWallet(d, s, data[0].client_id)
        return ok({ ok: true })
      }

      case 'update_client': {
        if (typeof b.client_id !== 'string') throw new Error('Falta la clienta')
        const c: Row = b.client ?? {}
        const patch: Row = {}
        if ('first_name' in c) {
          patch.first_name = String(c.first_name ?? '').trim().slice(0, 60)
          if (!patch.first_name) throw new Error('Falta el nombre')
        }
        if ('last_name' in c) patch.last_name = String(c.last_name ?? '').trim().slice(0, 60)
        if ('language' in c) patch.language = c.language === 'en' ? 'en' : 'es'
        if ('wants_conversation' in c) {
          if (!['chatty', 'quiet', 'depends'].includes(c.wants_conversation)) throw new Error('Preferencia inválida')
          patch.wants_conversation = c.wants_conversation
        }
        // Birthday, notes and email are the owner's: employees neither see nor change them.
        const owner = me.role === 'owner'
        if (owner && 'birthday_month' in c) {
          const m = Number(c.birthday_month)
          patch.birthday_month = Number.isInteger(m) && m >= 1 && m <= 12 ? m : null
        }
        if (owner && 'notes' in c) patch.notes = String(c.notes ?? '').trim().slice(0, 2000) || null
        if (owner && 'email' in c) patch.email = String(c.email ?? '').trim().slice(0, 200) || null
        if (!Object.keys(patch).length) throw new Error('Nada que guardar')
        const { data, error } = await d.from('clients').update(patch).eq('id', b.client_id).select('id')
        if (error) throw new Error(error.message)
        if (!data?.length) throw new Error('Clienta no encontrada')
        return ok({ ok: true })
      }

      case 'feedback_followed_up': {
        if (typeof b.id !== 'string') throw new Error('Falta la calificación')
        const { error } = await d.from('feedback').update({ owner_followed_up: true }).eq('id', b.id)
        if (error) throw new Error(error.message)
        return ok({ ok: true })
      }

      case 'manual_reward': {
        const value = Number(b.value)
        if (!b.client_id || !(value > 0)) throw new Error('Datos incompletos')
        const expires = days(Math.max(1, Number(b.valid_days) || 30))
        const rw = await createReward(d, { client_id: b.client_id, type: 'manual', description: String(b.description ?? '').slice(0, 120),
          value, value_type: b.value_type === 'amount' ? 'amount' : 'percent', expires_at: expires })
        if (b.notify) {
          const { data: c } = await d.from('clients').select('*').eq('id', b.client_id).single()
          await sendSms(d, { client: c, template: 'manual_reward', type: 'other', settings: s,
            vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
        }
        await syncWallet(d, s, b.client_id)
        return ok({ reward: rw })
      }

      case 'campaign_preview':
      case 'campaign_send': {
        if (b.action === 'campaign_send' && !(s.texts_enabled && s.promos_enabled)) throw new Error('Las ofertas por texto están apagadas. Préndelas en Ajustes.')
        const message = String(b.message ?? '').trim().slice(0, 500)
        if (!message) throw new Error('Escribe el mensaje')
        const { list, skipped } = await recipients(d, b)
        const date = b.date ? fmtDate(`${b.date}T12:00:00-04:00`, 'es') : ''
        const build = async (c: Row) => {
          const dt = b.date ? fmtDate(`${b.date}T12:00:00-04:00`, c.language) : ''
          const body = render(message, { name: c.first_name, date: dt, link: s.booking_link, phone: s.salon_phone })
          return `${body} ${await template(d, 'stop_footer', c.language)}`
        }
        if (b.action === 'campaign_preview') {
          return ok({ count: list.length, skipped, date, sample: list[0] ? await build(list[0]) : '', names: list.slice(0, 8).map((c) => c.first_name) })
        }
        const footers = { es: await template(d, 'stop_footer', 'es'), en: await template(d, 'stop_footer', 'en') }
        const wait = quietUntil(s)
        const rows = list.map((c) => ({
          client_id: c.id, phone: c.phone, direction: 'out', type: 'campaign', status: 'queued',
          send_after: wait ? wait.toISOString() : null,
          body: `${render(message, { name: c.first_name, date: b.date ? fmtDate(`${b.date}T12:00:00-04:00`, c.language) : '', link: s.booking_link, phone: s.salon_phone })} ${c.language === 'en' ? footers.en : footers.es}`,
        }))
        for (let i = 0; i < rows.length; i += 500) {
          const { error } = await d.from('sms_messages').insert(rows.slice(i, i + 500))
          if (error) throw new Error(error.message)
        }
        const flush = wait ? { connected: true, sent: 0, waiting: true } : await flushQueue(d, 100)
        return ok({ queued: rows.length, skipped, flush })
      }

      case 'send_card': {
        const { data: c } = await d.from('clients').select('*').eq('id', b.client_id).maybeSingle()
        if (!c) throw new Error('Clienta no encontrada')
        if (!c.card_token) throw new Error('Esta clienta aún no tiene tarjeta')
        const r = await sendSms(d, { client: c, template: 'card_link', type: 'card', settings: s })
        if (r.skipped === 'no_consent') throw new Error('Esta clienta no recibe textos')
        if (r.skipped || r.error) throw new Error('No se pudo enviar el texto')
        return ok(r)
      }

      case 'checkin_reject': {
        const { data } = await d.from('checkins').update({ status: 'rejected', decided_at: new Date().toISOString() })
          .eq('id', b.id).eq('status', 'pending').select()
        if (!data?.length) throw new Error('Ese sello ya fue decidido')
        return ok({ ok: true })
      }

      case 'checkin_approve': {
        // Claim it first so two taps can never give two stamps.
        const { data: claimed } = await d.from('checkins').update({ status: 'approved', decided_at: new Date().toISOString() })
          .eq('id', b.id).eq('status', 'pending').select()
        const ck = claimed?.[0]
        if (!ck) throw new Error('Ese sello ya fue decidido')
        try {
          const [from, to] = prDayRange()
          const { data: doneToday } = await d.from('appointments').select('id').eq('client_id', ck.client_id)
            .eq('status', 'completed').gte('completed_at', from).lte('completed_at', to).limit(1)
          if (doneToday?.length) return ok({ ok: true, already: true })
          const { data: todays } = await d.from('appointments').select('*').eq('client_id', ck.client_id)
            .in('status', ['confirmed', 'arrived']).gte('start_at', from).lte('start_at', to).order('start_at').limit(1)
          let appt = todays?.[0]
          if (!appt) {
            const ins = await d.from('appointments').insert({
              client_id: ck.client_id, status: 'arrived', start_at: new Date().toISOString(), created_by: 'staff',
              notes: 'Visita sin cita (sello pedido en el salón)',
            }).select().single()
            if (ins.error) throw new Error(ins.error.message)
            appt = ins.data
          }
          await complete(d, s, appt)
          return ok({ ok: true })
        } catch (e) {
          await d.from('checkins').update({ status: 'pending', decided_at: null }).eq('id', ck.id)
          throw e
        }
      }

      // A Club card exists only once the team approves the request in the salon. No text is ever sent for it.
      case 'card_request_reject': {
        if (typeof b.id !== 'string') throw new Error('Falta la solicitud')
        const { data } = await d.from('card_requests').update({ status: 'rejected', decided_at: new Date().toISOString(), decided_by: me.user.email })
          .eq('id', b.id).eq('status', 'pending').select('id')
        if (!data?.length) throw new Error('Esa solicitud ya fue decidida')
        return ok({ ok: true })
      }

      case 'card_request_approve': {
        if (typeof b.id !== 'string') throw new Error('Falta la solicitud')
        // Claim it first so two taps can never create two clients.
        const { data: claimed } = await d.from('card_requests').update({ status: 'approved', decided_at: new Date().toISOString(), decided_by: me.user.email })
          .eq('id', b.id).eq('status', 'pending').gte('created_at', new Date(Date.now() - 12 * 3600e3).toISOString()).select()
        const rq = claimed?.[0]
        if (!rq) throw new Error('Esa solicitud ya fue decidida o venció')
        try {
          const byPhone = async () => (await d.from('clients').select('*').eq('phone', rq.phone).maybeSingle()).data
          let client: Row | null = rq.existing_client_id
            ? (await d.from('clients').select('*').eq('id', rq.existing_client_id).maybeSingle()).data : null
          if (!client) client = await byPhone()
          const optIn = (c: Row | null) => ({
            sms_opt_in: true, sms_opted_out_at: null,
            ...(c?.sms_opt_in && !c?.sms_opted_out_at ? {} : { sms_opt_in_at: new Date().toISOString() }),
            ...(rq.wants_openings ? { wants_openings: true } : {}),
          })
          if (!client) {
            // Referral, email and where she came from are written once, only when the client is new.
            const attr: Row | null = rq.attribution
            const referrer = rq.ref ? (await d.from('clients').select('id').eq('referral_code', rq.ref).maybeSingle()).data : null
            const ins = await d.from('clients').insert({
              first_name: String(rq.first_name ?? '').trim().slice(0, 60), last_name: String(rq.last_name ?? '').trim().slice(0, 60),
              phone: rq.phone, ...(rq.email ? { email: rq.email } : {}),
              language: rq.language === 'en' ? 'en' : 'es',
              wants_conversation: ['chatty', 'quiet', 'depends'].includes(rq.wants_conversation) ? rq.wants_conversation : 'depends',
              ...(rq.birthday_month ? { birthday_month: rq.birthday_month } : {}),
              ...(rq.consent ? optIn(null) : {}),
              source: referrer ? 'referral' : 'website', referred_by: referrer?.id ?? null,
              acq_source: attr?.source || (referrer ? 'referral' : null), acq_medium: attr?.medium || null,
              acq_campaign: attr?.campaign || null, acq_landing: attr?.landing || null,
            }).select().single()
            if (ins.error?.code === '23505') client = await byPhone() // the phone became a client a moment ago
            else if (ins.error) throw new Error(ins.error.message)
            else client = ins.data
            if (!client) throw new Error('No se pudo crear la clienta')
          } else if (rq.consent) {
            // Already a client: she is never renamed; only what she ticked about texts is added.
            const up = await d.from('clients').update(optIn(client)).eq('id', client.id)
            if (up.error) throw new Error(up.error.message)
          }
          const link = await d.from('card_requests').update({ client_id: client.id }).eq('id', rq.id)
          if (link.error) throw new Error(link.error.message)
          return ok({ ok: true, client_id: client.id })
        } catch (e) {
          await d.from('card_requests').update({ status: 'pending', decided_at: null, decided_by: null }).eq('id', rq.id)
          throw e
        }
      }

      // Wallet card editor (owners only: not in STAFF_ACTIONS).
      case 'card_get':
        return ok(await cardGet(d, s, b))
      case 'card_save':
        return ok(await cardSave(d, s, b))
      case 'card_image':
        return ok(await cardImage(d, s, b))

      case 'rotate_tag_key': {
        const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
        const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => A[x % A.length]).join('')
        const { error } = await d.from('settings').update({ stamp_tag_key: key }).eq('id', true)
        if (error) throw new Error(error.message)
        return ok({ key })
      }

      case 'opening_preview':
      case 'opening_send': {
        if (b.action === 'opening_send' && !(s.texts_enabled && s.promos_enabled)) throw new Error('Las ofertas por texto están apagadas. Préndelas en Ajustes.')
        const date = String(b.date ?? '')
        const time = String(b.time ?? '').trim().slice(0, 20)
        const category = CATS.includes(b.category) ? b.category : ''
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !time) throw new Error('Falta el día o la hora')
        if (date < prDay()) throw new Error('Ese día ya pasó')
        const { list, skipped } = await openingList(d, category)
        if (b.action === 'opening_preview') {
          const c = list[0]
          const sample = c ? render(await template(d, 'opening', c.language), {
            name: c.first_name, date: whenLabel(date, c.language), time, phone: s.salon_phone, link: s.booking_link }) : ''
          return ok({ count: list.length, skipped, sample, names: list.slice(0, 8).map((x) => x.first_name) })
        }
        const batch = list.slice(0, 300)
        let sent = 0
        for (let i = 0; i < batch.length; i += 8) {
          const res = await Promise.all(batch.slice(i, i + 8).map((c) => sendSms(d, {
            client: c, template: 'opening', type: 'opening', settings: s, vars: { date: whenLabel(date, c.language), time } })))
          sent += res.filter((r) => !r.skipped && !r.error).length
        }
        return ok({ queued: sent, skipped, waiting: quietUntil(s) !== null })
      }

      default:
        return json({ error: 'Acción desconocida' }, 400, corsHeaders)
    }
  } catch (e) {
    console.error('admin-api', e)
    return json({ error: (e as Error).message }, 400, corsHeaders)
  }
})

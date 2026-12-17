// Admin-only actions that carry business rules (visits, stamps, rewards, campaigns).
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { db, json, requireAdmin, getSettings, sendSms, flushQueue, createReward, normalizePhone, quietUntil, render, template, fmtDate, fmtTime, fmtValue, serviceName, MARKETING } from '../_shared/sms.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const STATUSES = ['requested', 'confirmed', 'cancelled', 'rescheduling', 'arrived', 'completed', 'no_show']
const days = (n: number) => new Date(Date.now() + n * 86400e3).toISOString()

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
  if (first) {
    const expires = days(s.second_visit_valid_days)
    const rw = await createReward(d, { client_id: c.id, type: 'second_visit', description: 'Segunda visita',
      value: s.second_visit_value, value_type: s.second_visit_value_type, expires_at: expires })
    await sendSms(d, { client, template: 'second_visit', type: 'second_visit', settings: s,
      vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
  }
  if (earned) {
    const expires = days(s.loyalty_valid_days)
    const rw = await createReward(d, { client_id: c.id, type: 'loyalty', description: 'Tarjeta de sellos completa',
      value: s.loyalty_reward_value, value_type: s.loyalty_reward_value_type, expires_at: expires })
    await sendSms(d, { client, template: 'loyalty', type: 'loyalty', settings: s,
      vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
  }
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const ok = (data: unknown) => json(data, 200, corsHeaders)
  try {
    const d = db()
    if (!(await requireAdmin(req, d))) return json({ error: 'No autorizado' }, 401, corsHeaders)
    const b: Row = await req.json().catch(() => ({}))
    const s = await getSettings(d)

    switch (b.action) {
      case 'create_client':
        return ok({ client: await upsertClient(d, s, b.client ?? {}) })

      case 'save_appointment': {
        if (!STATUSES.includes(b.status)) throw new Error('Estado inválido')
        const clientId = b.new_client ? (await upsertClient(d, s, b.new_client)).id : b.client_id
        if (!clientId) throw new Error('Falta la clienta')
        if (!b.start_at || isNaN(Date.parse(b.start_at))) throw new Error('Falta la fecha y hora')
        const prev = b.id ? (await d.from('appointments').select('*').eq('id', b.id).single()).data : null
        const row = {
          client_id: clientId, service_id: b.service_id || null, staff_id: b.staff_id || null,
          start_at: b.start_at, end_at: b.end_at || null, notes: b.notes || null,
          status: b.status === 'completed' ? (prev?.status ?? 'confirmed') : b.status,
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
        return ok({ reward: rw })
      }

      case 'campaign_preview':
      case 'campaign_send': {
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

      default:
        return json({ error: 'Acción desconocida' }, 400, corsHeaders)
    }
  } catch (e) {
    console.error('admin-api', e)
    return json({ error: (e as Error).message }, 400, corsHeaders)
  }
})

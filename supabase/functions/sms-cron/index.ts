// Timed flows, called every 15 minutes by the scheduler.
import { authenticateCronRequest } from '../_shared/cron-auth.ts'
import { db, json, getSettings, sendSms, flushQueue, createReward, canMarket, fmtDate, fmtTime, fmtValue, serviceName, prNow, prMinutes } from '../_shared/sms.ts'
import { sweepHolds } from '../_shared/pay.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const iso = (ms: number) => new Date(ms).toISOString()
const optedIn = (c: Row | null) => !!c && c.sms_opt_in && !c.sms_opted_out_at

Deno.serve(async (req) => {
  const denied = authenticateCronRequest(req)
  if (denied) return denied
  const out: Row = {}
  try {
    const d = db()
    const s = await getSettings(d)
    const now = Date.now()

    // Deposits of online bookings: confirm the paid ones, free the times nobody paid for
    out.holds = await sweepHolds(d, s)

    // Texts are off: nothing is sent, and no reminder or birthday gift is marked as given.
    if (!s.texts_enabled) return json({ ok: true, ...out, texts: 'off' })

    // D. 24h reminders
    const { data: due } = await d.from('appointments').select('*, clients(*), services(*)')
      .eq('status', 'confirmed').is('reminder_sent_at', null)
      .gt('start_at', iso(now + 2 * 3600e3)).lte('start_at', iso(now + 24 * 3600e3)).limit(100)
    for (const a of due ?? []) {
      const lang = a.clients?.language ?? 'es'
      await sendSms(d, { client: a.clients, template: 'reminder', type: 'reminder', settings: s,
        vars: { service: serviceName(a.services, lang), date: fmtDate(a.start_at, lang), time: fmtTime(a.start_at, lang) } })
      await d.from('appointments').update({ reminder_sent_at: iso(now) }).eq('id', a.id)
    }
    out.reminders = due?.length ?? 0

    // F. "How did it go?" one hour after the visit
    // (off unless the owner turns it on in Ajustes)
    const { data: done } = !s.review_ask_enabled ? { data: [] } : await d.from('appointments').select('*, clients(*)')
      .eq('status', 'completed').is('review_request_sent_at', null)
      .lte('completed_at', iso(now - 3600e3)).gt('completed_at', iso(now - 24 * 3600e3)).limit(100)
    for (const a of done ?? []) {
      await sendSms(d, { client: a.clients, template: 'review_ask', type: 'review', settings: s })
      await d.from('appointments').update({ review_request_sent_at: iso(now) }).eq('id', a.id)
    }
    out.reviews = done?.length ?? 0

    // G. second-visit reward expiring in 7 days
    const { data: exp } = !s.promos_enabled ? { data: [] } : await d.from('rewards').select('*, clients(*)')
      .eq('type', 'second_visit').is('redeemed_at', null).is('reminder_sent_at', null)
      .gt('expires_at', iso(now)).lte('expires_at', iso(now + 7 * 86400e3)).limit(100)
    for (const r of exp ?? []) {
      const lang = r.clients?.language ?? 'es'
      await sendSms(d, { client: r.clients, template: 'second_visit_reminder', type: 'second_visit', settings: s,
        vars: { value: fmtValue(r.value, r.value_type), code: r.code, expires: fmtDate(r.expires_at, lang) } })
      await d.from('rewards').update({ reminder_sent_at: iso(now) }).eq('id', r.id)
    }

    // Daily flows run once, in the 10:00 AM window (Puerto Rico time)
    const m = prMinutes()
    if (s.promos_enabled && m >= 600 && m < 615) {
      const { data: fut } = await d.from('appointments').select('client_id, start_at, status').in('status', ['requested', 'confirmed', 'rescheduling'])
      const hasFuture = new Set((fut ?? []).filter((a: Row) => !a.start_at || new Date(a.start_at).getTime() > now).map((a: Row) => a.client_id))

      // I. rebooking
      const { data: visits } = await d.from('appointments').select('client_id, start_at, clients(*), services(*)')
        .eq('status', 'completed').gte('start_at', iso(now - 130 * 86400e3)).order('start_at', { ascending: false }).limit(3000)
      const seen = new Set<string>()
      let rebooks = 0
      for (const v of visits ?? []) {
        if (seen.has(v.client_id)) continue
        seen.add(v.client_id)
        if (!v.services || !optedIn(v.clients) || hasFuture.has(v.client_id)) continue
        const dueAt = new Date(v.start_at).getTime() + v.services.rebook_after_days * 86400e3
        if (dueAt > now || dueAt < now - 3 * 86400e3) continue
        const { count } = await d.from('sms_messages').select('id', { count: 'exact', head: true })
          .eq('client_id', v.client_id).eq('type', 'rebook').gte('created_at', v.start_at)
        if (count) continue
        const r = await sendSms(d, { client: v.clients, template: 'rebook', type: 'rebook', settings: s,
          vars: { service: serviceName(v.services, v.clients.language) } })
        if (!r.skipped) rebooks++
      }
      out.rebooks = rebooks

      // J. birthday month
      const p = prNow()
      const month = p.getUTCMonth() + 1, year = p.getUTCFullYear()
      const { data: bdays } = await d.from('clients').select('*').eq('birthday_month', month).eq('sms_opt_in', true).is('sms_opted_out_at', null).limit(500)
      const { data: given } = await d.from('rewards').select('client_id').eq('type', 'birthday').gte('created_at', iso(Date.UTC(year, 0, 1)))
      const had = new Set((given ?? []).map((r: Row) => r.client_id))
      const monthEnd = iso(Date.UTC(year, month, 1) + 4 * 3600e3 - 1000)
      for (const c of bdays ?? []) {
        if (had.has(c.id) || !(await canMarket(d, c.id))) continue
        const rw = await createReward(d, { client_id: c.id, type: 'birthday', description: 'Regalo de cumpleaños',
          value: s.birthday_reward_value, value_type: s.birthday_reward_value_type, expires_at: monthEnd })
        await sendSms(d, { client: c, template: 'birthday', type: 'birthday', settings: s,
          vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code } })
      }

      // K. win-back, once per 120 days
      const { data: lost } = await d.from('clients').select('*').eq('sms_opt_in', true).is('sms_opted_out_at', null)
        .lt('last_visit_at', iso(now - s.winback_after_days * 86400e3)).order('last_visit_at', { ascending: false }).limit(300)
      const { data: wb } = await d.from('rewards').select('client_id').eq('type', 'winback').gte('created_at', iso(now - 120 * 86400e3))
      const recent = new Set((wb ?? []).map((r: Row) => r.client_id))
      let winbacks = 0
      for (const c of lost ?? []) {
        if (winbacks >= 60) break
        if (recent.has(c.id) || hasFuture.has(c.id) || !(await canMarket(d, c.id))) continue
        const expires = iso(now + s.winback_valid_days * 86400e3)
        const rw = await createReward(d, { client_id: c.id, type: 'winback', description: 'Te extrañamos',
          value: s.winback_value, value_type: s.winback_value_type, expires_at: expires })
        await sendSms(d, { client: c, template: 'winback', type: 'winback', settings: s,
          vars: { value: fmtValue(rw.value, rw.value_type), code: rw.code, expires: fmtDate(expires, c.language) } })
        winbacks++
      }
      out.winbacks = winbacks
    }

    out.queue = await flushQueue(d, 150)
    return json({ ok: true, ...out })
  } catch (e) {
    console.error('sms-cron', e)
    return json({ ok: false, error: (e as Error).message, ...out }, 500)
  }
})

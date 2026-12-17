// Twilio webhook for client replies. Authenticated by the secret token in the URL.
import { db, getSettings, sendSms, ownerAlert, fmtDate, fmtTime, serviceName } from '../_shared/sms.ts'

const twiml = () => new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', { headers: { 'Content-Type': 'text/xml' } })
const STOP = ['STOP', 'PARAR', 'CANCELAR', 'BAJA', 'UNSUBSCRIBE', 'ALTO']
const START = ['START', 'ALTA', 'UNSTOP']
const HELP = ['HELP', 'AYUDA', 'INFO']

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
    const d = db()
    const s = await getSettings(d)
    const token = new URL(req.url).searchParams.get('token')
    if (!token || token !== s.inbound_webhook_token) return new Response('Unauthorized', { status: 401 })

    const form = new URLSearchParams(await req.text())
    const from = (form.get('From') ?? '').trim().slice(0, 20)
    const text = (form.get('Body') ?? '').trim().slice(0, 1600)
    if (!from) return twiml()

    const { data: client } = await d.from('clients').select('*').eq('phone', from).maybeSingle()
    await d.from('sms_messages').insert({
      client_id: client?.id ?? null, phone: from, direction: 'in', body: text || '(vacío)', type: 'other',
      status: 'received', twilio_sid: form.get('MessageSid'),
    })
    if (!client) return twiml()

    const key = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9 ]/g, '').trim()
    const lang = client.language
    const reply = (tpl: string, type: string, vars = {}, force = false) =>
      sendSms(d, { client, template: tpl, type, vars, immediate: true, force, settings: s })
    const cvars = { name: `${client.first_name} ${client.last_name}`.trim(), client_phone: client.phone }

    if (STOP.includes(key)) {
      await d.from('clients').update({ sms_opt_in: false, sms_opted_out_at: new Date().toISOString() }).eq('id', client.id)
      await reply('optout_confirm', 'other', {}, true)
      return twiml()
    }
    if (START.includes(key)) {
      await d.from('clients').update({ sms_opt_in: true, sms_opt_in_at: new Date().toISOString(), sms_opted_out_at: null }).eq('id', client.id)
      await reply('optin_confirm', 'other', {}, true)
      return twiml()
    }
    if (HELP.includes(key)) {
      await reply('help', 'other', {}, true)
      return twiml()
    }

    if (['SI', 'YES', 'Y', 'S', 'NO', 'N'].includes(key)) {
      const { data: appt } = await d.from('appointments').select('*, services(*)')
        .eq('client_id', client.id).eq('status', 'confirmed').not('reminder_sent_at', 'is', null)
        .gt('start_at', new Date().toISOString()).order('start_at').limit(1).maybeSingle()
      if (!appt) return twiml()
      if (key === 'NO' || key === 'N') {
        await d.from('appointments').update({ status: 'rescheduling', confirmed_by_client: false }).eq('id', appt.id)
        await reply('reminder_no', 'reminder')
        await ownerAlert(d, s, 'owner_reschedule', {
          ...cvars, service: serviceName(appt.services, 'es'), date: fmtDate(appt.start_at, 'es'), time: fmtTime(appt.start_at, 'es'),
        })
      } else {
        await d.from('appointments').update({ confirmed_by_client: true }).eq('id', appt.id)
        await reply('reminder_yes', 'reminder')
      }
      return twiml()
    }

    const m = /^([1-5])(?:\D(.*))?$/s.exec(text.trim())
    if (m) {
      const since = new Date(Date.now() - 7 * 86400e3).toISOString()
      const { data: appts } = await d.from('appointments').select('id, feedback(id)')
        .eq('client_id', client.id).eq('status', 'completed').not('review_request_sent_at', 'is', null)
        .gte('review_request_sent_at', since).order('review_request_sent_at', { ascending: false }).limit(3)
      const appt = (appts ?? []).find((a: { feedback: unknown[] }) => !a.feedback?.length)
      if (!appt) return twiml()
      const rating = Number(m[1])
      await d.from('feedback').insert({ appointment_id: appt.id, client_id: client.id, rating, comment: (m[2] ?? '').trim() || null })
      // Everyone who answers gets the same thank-you and review link, whatever the rating.
      await reply('review_thanks', 'review')
      if (rating <= 3) await ownerAlert(d, s, 'owner_low_rating', { ...cvars, rating })
      return twiml()
    }
    void lang
    return twiml()
  } catch (e) {
    console.error('sms-inbound', e)
    return twiml()
  }
})

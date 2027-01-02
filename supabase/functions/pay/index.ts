// Deposits of online bookings. The booking's private key (given to the browser that made it) is the only way in.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { db, json, getSettings, normalizePhone, serviceName } from '../_shared/sms.ts'
import { BOOKING, checkPayments, closeOpen, payConfig, startAth, startCard } from '../_shared/pay.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const out = (data: unknown, status = 200) => json(data, status, corsHeaders)
  try {
    const d = db()
    const b = await req.json().catch(() => ({}))
    const key = String(b.key ?? '')
    if (!/^[a-f0-9]{48}$/.test(key)) return out({ state: 'gone' })
    // deno-lint-ignore no-explicit-any
    const a = (await d.from('appointments').select(BOOKING).eq('booking_key', key).maybeSingle()).data as any
    if (!a) return out({ state: 'gone' })
    const s = await getSettings(d)
    const lang = a.clients?.language ?? 'es'
    const info = { service: serviceName(a.services, lang), start_at: a.start_at, deposit: Number(a.services?.deposit_amount ?? 0), pay: payConfig() }
    if (a.status === 'cancelled') return out({ state: 'gone' })
    if (a.status !== 'requested') return out({ ...info, state: 'paid' })
    if (!a.hold_until) return out({ ...info, state: 'requested' })

    const now = await checkPayments(d, s, a)
    if (now.state === 'paid') return out({ ...info, state: 'paid', provider: now.provider })
    if (b.action === 'status') {
      const over = now.state === 'none' && Date.parse(a.hold_until) < Date.now()
      return out({ ...info, state: over ? 'gone' : now.state === 'pending' ? 'waiting' : 'unpaid', provider: now.provider })
    }
    if (Date.parse(a.hold_until) < Date.now()) return out({ state: 'gone' })
    const cfg = payConfig()
    if (b.action === 'card' && cfg.card) {
      if (now.provider === 'stripe' && now.url) return out({ url: now.url })
      await closeOpen(d, a.id)
      return out({ url: await startCard(d, s, a) })
    }
    if (b.action === 'ath' && cfg.ath) {
      const phone = (normalizePhone(b.phone) ?? '').replace(/^\+1/, '')
      if (!/^\d{10}$/.test(phone)) return out({ error: 'phone' }, 400)
      await closeOpen(d, a.id)
      await startAth(d, a, phone)
      return out({ ...info, state: 'waiting', provider: 'athmovil' })
    }
    return out({ error: 'Unknown action' }, 400)
  } catch (e) {
    console.error('pay', (e as Error).message)
    return out({ error: 'provider' }, 502)
  }
})

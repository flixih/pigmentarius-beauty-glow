// Admin entry point to the SMS engine: send one text to a client, or send what is waiting.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { db, json, requireAdmin, sendSms, flushQueue } from '../_shared/sms.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const d = db()
    if (!(await requireAdmin(req, d))) return json({ error: 'No autorizado' }, 401, corsHeaders)
    const b = await req.json().catch(() => ({}))
    if (b.action === 'flush') return json(await flushQueue(d, 200), 200, corsHeaders)
    if (b.action === 'send') {
      const body = typeof b.body === 'string' ? b.body.trim().slice(0, 600) : ''
      if (typeof b.client_id !== 'string' || !body) return json({ error: 'Falta el cliente o el mensaje' }, 400, corsHeaders)
      return json(await sendSms(d, { client_id: b.client_id, body, type: 'other' }), 200, corsHeaders)
    }
    return json({ error: 'Acción desconocida' }, 400, corsHeaders)
  } catch (e) {
    console.error('send-sms', e)
    return json({ error: (e as Error).message }, 500, corsHeaders)
  }
})

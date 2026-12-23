// Apple Wallet stamp cards. Three doors in one function:
//  1) POST {action}            certificate setup, only for the owner accounts in SETUP_EMAILS
//  2) GET  /pass?t=CARD_TOKEN  the signed card for the client's own card page (the card token is the key)
//  3) /v1/...                  Apple's PassKit web service, called by iPhones with "Authorization: ApplePass <token>"
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { db, json, requireTeam, getSettings } from '../_shared/sms.ts'
import { identityReady, sealKey, openKey } from '../_shared/apple.ts'
import { buildPass, certProblem, forge, fromBin, readCert } from './pass.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const SETUP_EMAILS = new Set(['roylnrl2006@gmail.com', 'flixihisok@gmail.com'])
const CSR_FILE = 'FlixIH.certSigningRequest'
const TOKEN = /^[A-Za-z0-9_-]{8,32}$/
const PKPASS = 'application/vnd.apple.pkpass'
const CLIENT_COLS = 'id, first_name, language, stamps'

const identity = async (d: Row): Promise<Row> => (await d.from('apple_pass_identity').select('*').maybeSingle()).data ?? {}
/** What the panel may see. Never the private key. */
const view = (i: Row) => ({
  allowed: true,
  provider_name: i.provider_name ?? '', provider_address: i.provider_address ?? '', provider_phone: i.provider_phone ?? '', provider_email: i.provider_email ?? '',
  pass_type_id: i.pass_type_id, team_id: i.team_id,
  has_key: !!i.private_key, key_encrypted: !!i.private_key?.startsWith('enc:'), key_created_at: i.key_created_at,
  has_cert: !!i.cert_pem, cert_expires_at: i.cert_expires_at, cert_uploaded_at: i.cert_uploaded_at,
  cert_expired: !!i.cert_expires_at && new Date(i.cert_expires_at).getTime() <= Date.now(),
  ready: identityReady(i), last_push_at: i.last_push_at, last_push_status: i.last_push_status,
})
const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max)

async function setup(req: Request, d: Row): Promise<Response> {
  const out = (data: unknown, status = 200) => json(data, status, corsHeaders)
  const me = await requireTeam(req, d)
  if (!me) return out({ error: 'No autorizado' }, 401)
  const b: Row = await req.json().catch(() => ({}))
  const allowed = me.role === 'owner' && SETUP_EMAILS.has(String(me.user.email).toLowerCase())
  // The block simply stays hidden for every other account.
  if (b.action === 'status' && !allowed) return out({ allowed: false })
  if (!allowed) return out({ error: 'Solo las cuentas autorizadas pueden configurar Apple Wallet' }, 403)
  const i = await identity(d)
  const save = async (patch: Row) => {
    const { data, error } = await d.from('apple_pass_identity').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', true).select('*').single()
    if (error) throw new Error(error.message)
    return data as Row
  }

  switch (b.action) {
    case 'status':
      return out(view(i))

    case 'create_csr': {
      if (i.private_key && b.confirm !== true) return out({ error: 'key_exists' }, 409)
      const pair = await crypto.subtle.generateKey(
        { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])
      const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))
      let bin = ''
      for (const x of pkcs8) bin += String.fromCharCode(x)
      const keyPem = `-----BEGIN PRIVATE KEY-----\n${btoa(bin).replace(/(.{64})/g, '$1\n').trim()}\n-----END PRIVATE KEY-----\n`
      const key = forge.pki.privateKeyFromPem(keyPem)
      const csr = forge.pki.createCertificationRequest()
      csr.publicKey = forge.pki.setRsaPublicKey(key.n, key.e)
      csr.setSubject([{ name: 'commonName', value: clean(i.provider_name, 60) || 'FlixIH' }, { name: 'countryName', value: 'US' }])
      csr.sign(key, forge.md.sha256.create())
      const csrPem: string = forge.pki.certificationRequestToPem(csr)
      // A new key makes any earlier certificate useless, so it is cleared with it.
      const saved = await save({ private_key: await sealKey(keyPem), csr_pem: csrPem, key_created_at: new Date().toISOString(),
        cert_pem: null, cert_expires_at: null, cert_uploaded_at: null })
      return out({ csr: csrPem, filename: CSR_FILE, identity: view(saved) })
    }

    case 'download_csr':
      if (!i.csr_pem) return out({ error: 'Todavía no hay solicitud. Pulsa “Crear solicitud para Apple”.' }, 400)
      return out({ csr: i.csr_pem, filename: CSR_FILE })

    case 'upload_cert': {
      if (!i.private_key) return out({ error: 'Primero crea la solicitud para Apple.' }, 400)
      const raw = typeof b.cert_b64 === 'string' ? b.cert_b64 : ''
      if (!raw || raw.length > 40000) return out({ error: 'Ese archivo no parece un certificado de Apple (.cer).' }, 400)
      let bytes: Uint8Array
      try { bytes = fromBin(atob(raw)) } catch { return out({ error: 'No se pudo leer el archivo.' }, 400) }
      const cert = readCert(bytes)
      if (!cert) return out({ error: 'Ese archivo no es un certificado válido. Sube el .cer que descargaste de Apple.' }, 400)
      const problem = certProblem(cert, await openKey(i.private_key), i)
      if (problem) return out({ error: problem }, 400)
      const saved = await save({ cert_pem: forge.pki.certificateToPem(cert), cert_expires_at: cert.validity.notAfter.toISOString(),
        cert_uploaded_at: new Date().toISOString() })
      return out(view(saved))
    }

    case 'save_provider': {
      const name = clean(b.name, 80), email = clean(b.email, 120)
      if (!name) return out({ error: 'Falta el nombre del proveedor.' }, 400)
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out({ error: 'Ese correo no parece válido.' }, 400)
      const saved = await save({ provider_name: name, provider_address: clean(b.address, 240) || null,
        provider_phone: clean(b.phone, 40) || null, provider_email: email || null })
      return out(view(saved))
    }

    default:
      return out({ error: 'Acción desconocida' }, 400)
  }
}

const passResponse = (bytes: Uint8Array, updatedAt: string) => new Response(bytes, {
  headers: { ...corsHeaders, 'Content-Type': PKPASS, 'Content-Disposition': 'attachment; filename="pigmentarius.pkpass"',
    'Last-Modified': new Date(updatedAt).toUTCString(), 'Cache-Control': 'no-store' },
})
const plain = (text: string, status: number) => new Response(text, { status, headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' } })

/** The card page's "Añadir a Apple Wallet": same key as the card itself, her saved card token. */
async function download(url: URL, d: Row): Promise<Response> {
  const token = url.searchParams.get('t') ?? ''
  if (!TOKEN.test(token)) return plain('Tarjeta no encontrada.', 404)
  const i = await identity(d)
  if (!identityReady(i) || !i.private_key || !i.cert_pem) return plain('Apple Wallet todavía no está disponible.', 404)
  const { data: c } = await d.from('clients').select(CLIENT_COLS).eq('card_token', token).maybeSingle()
  if (!c) return plain('Tarjeta no encontrada.', 404)
  await d.from('apple_passes').upsert({ client_id: c.id }, { onConflict: 'client_id', ignoreDuplicates: true })
  const { data: p } = await d.from('apple_passes').select('*').eq('client_id', c.id).single()
  return passResponse(await buildPass(d, i, p, c, await getSettings(d)), p.updated_at)
}

/** Apple's PassKit web service. */
async function webService(req: Request, rest: string, url: URL, d: Row): Promise<Response> {
  const seg = rest.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x) } catch { return x } })
  const empty = (status: number) => new Response(null, { status })
  const auth = (req.headers.get('authorization') ?? '').match(/^ApplePass\s+(\S+)$/i)?.[1] ?? ''
  const authed = async (serial: string): Promise<Row | null> => {
    if (!auth || !serial || serial.length > 100) return null
    const { data: p } = await d.from('apple_passes').select('*').eq('serial', serial).maybeSingle()
    return p && p.auth_token === auth ? p : null
  }

  if (seg[0] === 'log' && req.method === 'POST') {
    const b = await req.json().catch(() => ({}))
    console.log('apple wallet device log', JSON.stringify(b?.logs ?? []).slice(0, 1500))
    return empty(200)
  }

  if (seg[0] === 'devices' && seg[2] === 'registrations' && seg.length === 5) {
    const [, device, , , serial] = seg
    if (!device || device.length > 100) return empty(400)
    const p = await authed(serial)
    if (!p) return empty(401)
    if (req.method === 'POST') {
      const b = await req.json().catch(() => ({}))
      const pushToken = typeof b?.pushToken === 'string' ? b.pushToken : ''
      if (!/^[A-Fa-f0-9]{16,200}$/.test(pushToken)) return empty(400)
      const { data: had } = await d.from('apple_devices').select('device_id').eq('device_id', device).eq('serial', serial).maybeSingle()
      const { error } = await d.from('apple_devices').upsert({ device_id: device, serial, push_token: pushToken }, { onConflict: 'device_id,serial' })
      if (error) throw new Error(error.message)
      return empty(had ? 200 : 201)
    }
    if (req.method === 'DELETE') {
      await d.from('apple_devices').delete().eq('device_id', device).eq('serial', serial)
      return empty(200)
    }
    return empty(405)
  }

  // Which of this device's cards changed since its last check. Apple sends no token here.
  if (seg[0] === 'devices' && seg[2] === 'registrations' && seg.length === 4 && req.method === 'GET') {
    const device = seg[1]
    if (!device || device.length > 100) return empty(400)
    const { data: regs } = await d.from('apple_devices').select('serial').eq('device_id', device)
    const serials = (regs ?? []).map((r: Row) => r.serial)
    if (!serials.length) return empty(204)
    const since = Number(url.searchParams.get('passesUpdatedSince') ?? '') || 0
    const { data: rows } = await d.from('apple_passes').select('serial, updated_at').in('serial', serials)
    const changed = (rows ?? []).map((r: Row) => ({ serial: r.serial, at: Date.parse(r.updated_at) })).filter((r: Row) => r.at > since)
    if (!changed.length) return empty(204)
    return json({ serialNumbers: changed.map((r: Row) => r.serial), lastUpdated: String(Math.max(...changed.map((r: Row) => r.at))) })
  }

  if (seg[0] === 'passes' && seg.length === 3 && req.method === 'GET') {
    const p = await authed(seg[2])
    if (!p) return empty(401)
    const ims = Date.parse(req.headers.get('if-modified-since') ?? '')
    if (!isNaN(ims) && Math.floor(Date.parse(p.updated_at) / 1000) * 1000 <= ims) return empty(304)
    const i = await identity(d)
    if (!i.private_key || !i.cert_pem) return empty(404)
    const { data: c } = await d.from('clients').select(CLIENT_COLS).eq('id', p.client_id).maybeSingle()
    if (!c) return empty(404)
    return passResponse(await buildPass(d, i, p, c, await getSettings(d)), p.updated_at)
  }

  return empty(404)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const url = new URL(req.url)
    const d = db()
    const ws = url.pathname.match(/\/v1\/(.+)$/)
    if (ws) return await webService(req, ws[1], url, d)
    if (req.method === 'GET' && /\/pass\/?$/.test(url.pathname)) return await download(url, d)
    if (req.method === 'POST') return await setup(req, d)
    return json({ error: 'Not found' }, 404, corsHeaders)
  } catch (e) {
    console.error('apple-wallet', (e as Error).message)
    return json({ error: 'Server error' }, 500, corsHeaders)
  }
})

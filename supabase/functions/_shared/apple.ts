// Apple Wallet, the light part every function can import: is it set up, the private key's wrapping,
// and the "your card changed" push. Signing passes (the heavy part) lives in the apple-wallet function.
// Nothing here ever throws to the caller or logs key material: a stamp must never wait on Apple.
import type { DB } from './sms.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

export const READY_COLS = 'provider_name, provider_address, provider_phone, provider_email, key_created_at, cert_expires_at'
const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0

/** True when the key exists, Apple's certificate is saved and not expired, and the four provider contact fields are filled. */
export const identityReady = (i: Row | null | undefined) =>
  !!i && !!i.key_created_at && !!i.cert_expires_at && new Date(i.cert_expires_at).getTime() > Date.now() &&
  filled(i.provider_name) && filled(i.provider_address) && filled(i.provider_phone) && filled(i.provider_email)

/** Whether the "Añadir a Apple Wallet" button may show. */
export async function appleOn(d: DB): Promise<boolean> {
  try {
    const { data } = await d.from('apple_pass_identity').select(READY_COLS).maybeSingle()
    return identityReady(data)
  } catch { return false }
}

const b64 = (b: Uint8Array) => {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s)
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function wrapKey(): Promise<CryptoKey | null> {
  const secret = Deno.env.get('APPLE_WALLET_KEY_SECRET')
  if (!secret) return null
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt'])
}
/** Encrypts the private key (AES-256-GCM) with the server secret before it is stored; plain PEM only when no secret exists. */
export async function sealKey(pem: string): Promise<string> {
  const k = await wrapKey()
  if (!k) return pem
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(pem))
  return `enc:v1:${b64(iv)}:${b64(new Uint8Array(ct))}`
}
/** The private key as PEM, for signing inside the server only. */
export async function openKey(stored: string): Promise<string> {
  if (!stored.startsWith('enc:v1:')) return stored
  const k = await wrapKey()
  if (!k) throw new Error('key secret missing')
  const [, , iv, ct] = stored.split(':')
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, k, unb64(ct))
  return new TextDecoder().decode(pt)
}

const APNS = 'https://api.push.apple.com'
type PushResult = { ok: number; failed: number; gone: string[]; note: string }

/** Empty push with the pass certificate as the TLS client certificate (HTTP/2), as Apple's Wallet update protocol asks. */
async function pushAll(cert: string, key: string, topic: string, tokens: string[]): Promise<PushResult> {
  const out: PushResult = { ok: 0, failed: 0, gone: [], note: '' }
  const record = (status: number, token: string) => {
    if (status === 200) out.ok++
    else {
      out.failed++
      out.note = `APNs ${status}`
      if (status === 410) out.gone.push(token)
    }
  }
  // 1) fetch with a client certificate
  // deno-lint-ignore no-explicit-any
  const mk = (Deno as any).createHttpClient
  if (typeof mk === 'function') {
    // deno-lint-ignore no-explicit-any
    let client: any = null
    try {
      try { client = mk({ cert, key }) } catch { client = mk({ certChain: cert, privateKey: key }) }
      for (let k = 0; k < tokens.length; k += 20) {
        await Promise.all(tokens.slice(k, k + 20).map(async (t) => {
          // deno-lint-ignore no-explicit-any
          const r = await fetch(`${APNS}/3/device/${t}`, { method: 'POST', client, signal: AbortSignal.timeout(4000),
            headers: { 'apns-topic': topic, 'content-type': 'application/json' }, body: '{}' } as any)
          record(r.status, t)
          await r.body?.cancel()
        }))
      }
      return out
    } catch (e) {
      out.ok = 0; out.failed = 0; out.gone = []
      out.note = `fetch: ${(e as Error).message}`.slice(0, 160)
    } finally {
      try { client?.close() } catch { /* already closed */ }
    }
  }
  // 2) node:http2 with a client certificate
  try {
    const http2 = await import('node:http2')
    await new Promise<void>((resolve, reject) => {
      // deno-lint-ignore no-explicit-any
      const session: any = http2.connect(APNS, { cert, key })
      let left = tokens.length
      const timer = setTimeout(() => { try { session.destroy() } catch { /* gone */ } reject(new Error('timeout')) }, 5000 + tokens.length * 20)
      const finish = () => { clearTimeout(timer); try { session.close() } catch { /* gone */ } resolve() }
      session.on('error', (e: Error) => { clearTimeout(timer); reject(e) })
      for (const t of tokens) {
        const req = session.request({ ':method': 'POST', ':path': `/3/device/${t}`, 'apns-topic': topic, 'content-type': 'application/json' })
        // deno-lint-ignore no-explicit-any
        req.on('response', (h: any) => record(Number(h[':status']), t))
        req.on('error', () => { /* counted on close */ })
        req.on('close', () => { if (--left === 0) finish() })
        req.end('{}')
      }
    })
    return out
  } catch (e) {
    return { ok: 0, failed: tokens.length, gone: [], note: `${out.note} | http2: ${(e as Error).message}`.slice(0, 300) }
  }
}

async function pushTo(d: DB, tokens: string[], serials: string[]) {
  if (!tokens.length) return
  const { data: i } = await d.from('apple_pass_identity').select('private_key, cert_pem, cert_expires_at, pass_type_id').maybeSingle()
  if (!i?.private_key || !i.cert_pem || new Date(i.cert_expires_at).getTime() <= Date.now()) return
  const res = await pushAll(i.cert_pem, await openKey(i.private_key), i.pass_type_id, tokens)
  if (res.gone.length) await d.from('apple_devices').delete().in('serial', serials).in('push_token', res.gone)
  const status = res.failed ? `Falló (${res.ok} de ${tokens.length} enviados): ${res.note}` : `Enviado a ${res.ok} teléfono(s)`
  if (res.failed) console.warn('apple wallet: push', status)
  await d.from('apple_pass_identity').update({ last_push_at: new Date().toISOString(), last_push_status: status }).eq('id', true)
}

/** After the card design changes: marks every Apple Wallet card of this business as changed and tells the phones (up to 1000). Never throws. */
export async function syncAppleAll(d: DB, brand: string): Promise<void> {
  try {
    const { data: passes } = await d.from('apple_passes').update({ updated_at: new Date().toISOString() }).eq('brand', brand).select('serial')
    const serials: string[] = (passes ?? []).map((p: Row) => p.serial)
    if (!serials.length) return
    const tokens = new Set<string>()
    for (let k = 0; k < serials.length && tokens.size < 1000; k += 200) {
      const { data: devs } = await d.from('apple_devices').select('push_token').in('serial', serials.slice(k, k + 200)).limit(1000)
      for (const x of devs ?? []) tokens.add(x.push_token)
    }
    await pushTo(d, Array.from(tokens).slice(0, 1000), serials)
  } catch (e) {
    console.warn('apple wallet: design push skipped', (e as Error).message)
  }
}

/**
 * After her stamps or rewards change: marks her Apple Wallet card as changed and tells her phones to fetch it.
 * Does nothing when she never added the card. Never throws.
 */
export async function syncApple(d: DB, clientId: string): Promise<void> {
  try {
    if (!clientId) return
    const { data: p } = await d.from('apple_passes').select('serial').eq('client_id', clientId).maybeSingle()
    if (!p) return
    await d.from('apple_passes').update({ updated_at: new Date().toISOString() }).eq('serial', p.serial)
    const { data: devs } = await d.from('apple_devices').select('push_token').eq('serial', p.serial).limit(20)
    const tokens: string[] = Array.from(new Set((devs ?? []).map((x: Row) => x.push_token)))
    if (!tokens.length) return
    await pushTo(d, tokens, [p.serial])
  } catch (e) {
    console.warn('apple wallet: push skipped', (e as Error).message)
  }
}

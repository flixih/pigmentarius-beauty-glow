// Google Wallet loyalty card for the Club stamp card.
// Optional: without GOOGLE_WALLET_ISSUER_ID and GOOGLE_WALLET_SERVICE_ACCOUNT_JSON nothing here runs,
// and a failure never reaches the caller (a stamp must never wait on Google).
import { fmtValue } from './sms.ts'
import { getCard, slotUrl, stampArtUrl } from './card.ts'
import { DEFAULT_GOOGLE_LOGO_URL } from './stamp-art.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
type Cfg = { issuer: string; email: string; key: string }
const API = 'https://walletobjects.googleapis.com/walletobjects/v1'

function config(): Cfg | null {
  const issuer = (Deno.env.get('GOOGLE_WALLET_ISSUER_ID') ?? '').trim()
  const raw = Deno.env.get('GOOGLE_WALLET_SERVICE_ACCOUNT_JSON') ?? ''
  if (!/^\d+$/.test(issuer) || !raw) return null
  try {
    const sa = JSON.parse(raw)
    if (typeof sa.client_email !== 'string' || typeof sa.private_key !== 'string') return null
    return { issuer, email: sa.client_email, key: sa.private_key }
  } catch { return null }
}
/** True when the Google Wallet secrets are set. */
export const walletOn = () => config() !== null

const b64u = (v: string | ArrayBuffer) => {
  const bytes = typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v)
  let s = ''
  for (const x of bytes) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
async function sign(cfg: Cfg, claims: Row): Promise<string> {
  const pem = cfg.key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const head = `${b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64u(JSON.stringify(claims))}`
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head))
  return `${head}.${b64u(sig)}`
}
const siteOrigin = (s: Row) => {
  try { return new URL(s.booking_link).origin } catch { return 'https://pigmentariuspr.com' }
}
const classId = (cfg: Cfg) => `${cfg.issuer}.pigmentarius_club`
const objectId = (cfg: Cfg, clientId: string) => `${cfg.issuer}.card-${clientId}`

/** The loyalty class (the program): everything that is the same on every card, from the saved card design. */
function classOf(cfg: Cfg, s: Row, card: Row) {
  const logo = slotUrl(card, 'google_logo') ?? DEFAULT_GOOGLE_LOGO_URL
  const hero = stampArtUrl(card, 0, Number(s.stamps_for_reward) || 5)
  const uris: Row[] = []
  if (card.website) uris.push({ id: 'site', uri: card.website, description: 'Página web' })
  if (card.review_url) uris.push({ id: 'review', uri: card.review_url, description: 'Déjanos una reseña en Google' })
  return {
    id: classId(cfg), issuerName: card.business_name, programName: card.card_name,
    programLogo: { sourceUri: { uri: logo }, contentDescription: { defaultValue: { language: 'es', value: card.business_name } } },
    heroImage: { sourceUri: { uri: hero }, contentDescription: { defaultValue: { language: 'es', value: card.card_name } } },
    hexBackgroundColor: card.background_color, countryCode: 'PR', reviewStatus: 'UNDER_REVIEW',
    multipleDevicesAndHoldersAllowedStatus: 'ONE_USER_ALL_DEVICES',
    textModulesData: card.terms ? [{ id: 'terms', header: 'Términos y condiciones', body: card.terms }] : [],
    linksModuleData: { uris },
  }
}

/** This client's object (her card). Only first name, stamps, reward and card link. */
// deno-lint-ignore no-explicit-any
async function objectOf(d: any, cfg: Cfg, s: Row, c: Row) {
  const origin = siteOrigin(s)
  const en = c.language === 'en'
  const card = `${origin}/t/${c.card_token}`
  const design = await getCard(d)
  const { data: rw } = await d.from('rewards').select('code, value, value_type, expires_at')
    .eq('client_id', c.id).is('redeemed_at', null).or(`expires_at.is.null,expires_at.gt."${new Date().toISOString()}"`).order('expires_at').limit(1)
  const top = rw?.[0]
  const prize = fmtValue(s.loyalty_reward_value, s.loyalty_reward_value_type)
  const reward = top
    ? (en ? `${fmtValue(top.value, top.value_type)} off · code ${top.code}` : `${fmtValue(top.value, top.value_type)} de descuento · código ${top.code}`)
    : (en ? `${prize} off when you reach ${s.stamps_for_reward} stamps` : `${prize} de descuento al llegar a ${s.stamps_for_reward} sellos`)
  return {
    id: objectId(cfg, c.id), classId: classId(cfg), state: 'ACTIVE',
    accountId: c.referral_code || c.id, accountName: c.first_name,
    loyaltyPoints: { label: en ? 'Stamps' : 'Sellos', balance: { string: `${c.stamps} / ${s.stamps_for_reward}` } },
    heroImage: { sourceUri: { uri: stampArtUrl(design, Number(c.stamps) || 0, Number(s.stamps_for_reward) || 5) },
      contentDescription: { defaultValue: { language: en ? 'en' : 'es', value: design.card_name } } },
    barcode: { type: 'QR_CODE', value: card, alternateText: en ? 'My card' : 'Mi tarjeta' },
    textModulesData: [{ id: 'reward', header: en ? 'Reward' : 'Recompensa', body: reward }],
    linksModuleData: { uris: [
      { id: 'card', uri: card, description: en ? 'Open my card' : 'Abrir mi tarjeta' },
      { id: 'book', uri: s.booking_link || `${origin}/reservar`, description: en ? 'Book an appointment' : 'Reservar cita' },
    ] },
  }
}

async function accessToken(cfg: Cfg): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000)
  const assertion = await sign(cfg, {
    iss: cfg.email, scope: 'https://www.googleapis.com/auth/wallet_object.issuer',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600,
  })
  const tk = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(4000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  const token = (await tk.json().catch(() => ({}))).access_token
  if (!token) console.warn('wallet: no access token', tk.status)
  return token ?? null
}

async function patchObject(token: string, obj: Row) {
  const res = await fetch(`${API}/loyaltyObject/${encodeURIComponent(obj.id)}`, {
    method: 'PATCH', signal: AbortSignal.timeout(4000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accountName: obj.accountName, loyaltyPoints: obj.loyaltyPoints, heroImage: obj.heroImage, barcode: obj.barcode,
      textModulesData: obj.textModulesData, linksModuleData: obj.linksModuleData,
    }),
  })
  // 404: she never added the card to her Wallet. Nothing to update.
  if (!res.ok && res.status !== 404) console.warn('wallet: update failed', res.status)
  await res.body?.cancel()
}

/** "Add to Google Wallet" link for this client, or null when Wallet is not set up. */
// deno-lint-ignore no-explicit-any
export async function walletSaveUrl(d: any, s: Row, c: Row): Promise<string | null> {
  const cfg = config()
  if (!cfg || !c?.card_token) return null
  const { heroImage, ...cls } = classOf(cfg, s, await getCard(d))
  const jwt = await sign(cfg, {
    iss: cfg.email, aud: 'google', typ: 'savetowallet', iat: Math.floor(Date.now() / 1000), origins: [siteOrigin(s)],
    payload: { loyaltyClasses: [heroImage ? { ...cls, heroImage } : cls], loyaltyObjects: [await objectOf(d, cfg, s, c)] },
  })
  return `https://pay.google.com/gp/v/save/${jwt}`
}

const CLIENT = 'id, first_name, language, stamps, card_token, referral_code'

/** Refreshes her card in Google Wallet after stamps or rewards change. Never throws; does nothing when not set up or never saved. */
// deno-lint-ignore no-explicit-any
export async function syncWallet(d: any, s: Row, clientId: string): Promise<void> {
  try {
    const cfg = config()
    if (!cfg || !clientId) return
    const { data: c } = await d.from('clients').select(CLIENT).eq('id', clientId).maybeSingle()
    if (!c?.card_token) return
    const token = await accessToken(cfg)
    if (!token) return
    await patchObject(token, await objectOf(d, cfg, s, c))
  } catch (e) {
    console.warn('wallet: skipped', (e as Error).message)
  }
}

/**
 * After the card design changes: updates the program in Google Wallet (name, colours, images, terms, links), which
 * every saved card shows. With `objects`, also refreshes each client's own card (stamps goal and reward wording),
 * most recent visitors first, up to 300. Never throws; does nothing when Google Wallet is not set up.
 */
// deno-lint-ignore no-explicit-any
export async function syncWalletAll(d: any, s: Row, objects: boolean): Promise<void> {
  try {
    const cfg = config()
    if (!cfg) return
    const token = await accessToken(cfg)
    if (!token) return
    const { id: _id, ...cls } = classOf(cfg, s, await getCard(d))
    const res = await fetch(`${API}/loyaltyClass/${encodeURIComponent(classId(cfg))}`, {
      method: 'PATCH', signal: AbortSignal.timeout(6000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cls),
    })
    // 404: nobody has saved a card yet, so the program does not exist at Google. The next "Add" creates it.
    if (!res.ok && res.status !== 404) console.warn('wallet: class update failed', res.status)
    await res.body?.cancel()
    if (!objects || res.status === 404) return
    const { data: list } = await d.from('clients').select(CLIENT).not('card_token', 'is', null)
      .order('last_visit_at', { ascending: false, nullsFirst: false }).limit(300)
    const all: Row[] = list ?? []
    for (let i = 0; i < all.length; i += 10) {
      await Promise.all(all.slice(i, i + 10).map(async (c) => {
        try { await patchObject(token, await objectOf(d, cfg, s, c)) } catch { /* next one */ }
      }))
    }
  } catch (e) {
    console.warn('wallet: design update skipped', (e as Error).message)
  }
}

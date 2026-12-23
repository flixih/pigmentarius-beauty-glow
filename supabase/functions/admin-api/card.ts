// The Wallet card editor (owners): read the design, save it, replace an image. Every change is pushed to the
// cards people already installed (Apple: mark changed + push; Google: update the program and the cards).
import { fmtValue } from '../_shared/sms.ts'
import { BUCKET, DEFAULT_BRAND, SLOTS, getCard, slotUrl } from '../_shared/card.ts'
import { appleOn, syncAppleAll } from '../_shared/apple.ts'
import { syncWalletAll, walletOn } from '../_shared/wallet.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
const HEX = /^#[0-9a-fA-F]{6}$/
const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const url = (v: unknown, label: string) => {
  const s = text(v, 300)
  if (!s) return ''
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('x')
    return u.toString()
  } catch { throw new Error(`${label}: escribe un enlace completo, por ejemplo https://…`) }
}
const coord = (v: unknown, max: number, label: string): number | null => {
  if (v === null || v === undefined || String(v).trim() === '') return null
  const n = Number(String(v).replace(',', '.'))
  if (!Number.isFinite(n) || Math.abs(n) > max) throw new Error(`${label} no es válida`)
  return Math.round(n * 1e7) / 1e7
}
const brandOf = (b: Row) => (/^[a-z0-9_-]{1,40}$/.test(String(b.brand ?? '')) ? String(b.brand) : DEFAULT_BRAND)
const siteOrigin = (s: Row) => {
  try { return new URL(s.booking_link).origin } catch { return 'https://pigmentariuspr.com' }
}

export async function cardGet(d: Row, s: Row, b: Row) {
  const card = await getCard(d, brandOf(b))
  const image_urls: Row = {}
  for (const slot of Object.keys(SLOTS)) image_urls[slot] = slotUrl(card, slot)
  return {
    card, image_urls,
    program: { stamps_for_reward: s.stamps_for_reward, loyalty_reward_value: Number(s.loyalty_reward_value), loyalty_reward_value_type: s.loyalty_reward_value_type },
    reward_text: `${fmtValue(s.loyalty_reward_value, s.loyalty_reward_value_type)} de descuento al llegar a ${s.stamps_for_reward} sellos`,
    signup_url: `${siteOrigin(s)}/club`, apple_on: await appleOn(d), google_on: walletOn(),
  }
}

export async function cardSave(d: Row, s: Row, b: Row) {
  const brand = brandOf(b)
  const c: Row = b.card ?? {}
  const p: Row = b.program ?? {}
  for (const k of ['background_color', 'label_color', 'text_color']) if (!HEX.test(String(c[k] ?? ''))) throw new Error('Elige los tres colores')
  const card_name = text(c.card_name, 40), business_name = text(c.business_name, 60)
  if (!card_name || !business_name) throw new Error('Falta el nombre de la tarjeta o del negocio')
  const locations = (Array.isArray(c.locations) ? c.locations : []).slice(0, 10).map((l: Row) => {
    const lat = coord(l?.lat, 90, 'La latitud'), lng = coord(l?.lng, 180, 'La longitud')
    if ((lat === null) !== (lng === null)) throw new Error('Cada ubicación necesita latitud y longitud, o ninguna de las dos')
    return { name: text(l?.name, 80), address: text(l?.address, 200), lat, lng }
  }).filter((l: Row) => l.name || l.address || l.lat !== null)
  const review_url = url(c.review_url, 'Enlace de reseñas')
  const patch = {
    card_name, business_name, logo_has_name: c.logo_has_name !== false,
    background_color: c.background_color, label_color: c.label_color, text_color: c.text_color,
    terms: text(c.terms, 1500), website: url(c.website, 'Página web'), locations, lock_text: text(c.lock_text, 120),
    // "Pedir reseña" cannot be on without a link.
    review_url, ask_review: c.ask_review === true && !!review_url, updated_at: new Date().toISOString(),
  }
  const stamps = Number(p.stamps_for_reward), value = Number(p.loyalty_reward_value)
  const vtype = p.loyalty_reward_value_type === 'percent' ? 'percent' : 'amount'
  if (!Number.isInteger(stamps) || stamps < 1 || stamps > 20) throw new Error('Los sellos necesarios deben ser un número del 1 al 20')
  if (!(value > 0) || (vtype === 'percent' && value > 100)) throw new Error('El valor de la recompensa no es válido')

  const { error } = await d.from('wallet_cards').upsert({ brand, ...patch }, { onConflict: 'brand' })
  if (error) throw new Error(error.message)
  // The program values live in settings, the same ones that give the real stamps and reward.
  const programChanged = stamps !== s.stamps_for_reward || value !== Number(s.loyalty_reward_value) || vtype !== s.loyalty_reward_value_type
  let settings = s
  if (programChanged) {
    const up = await d.from('settings').update({ stamps_for_reward: stamps, loyalty_reward_value: value, loyalty_reward_value_type: vtype }).eq('id', true).select('*').single()
    if (up.error) throw new Error(up.error.message)
    settings = up.data
  }
  await syncAppleAll(d, brand)
  // Each object carries its own count-rendered hero, so its art version must refresh too.
  await syncWalletAll(d, settings, true)
  return cardGet(d, settings, { brand })
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** Replaces one image slot with the PNG files the editor prepared, or with `remove` goes back to the default. */
export async function cardImage(d: Row, s: Row, b: Row) {
  const brand = brandOf(b)
  const slot = String(b.slot ?? '')
  const names = SLOTS[slot]
  if (!names) throw new Error('Imagen desconocida')
  const card = await getCard(d, brand)
  const old: string[] = Object.values(card.images?.[slot] ?? {})
  const images = { ...(card.images ?? {}) }
  if (b.remove === true) delete images[slot]
  else {
    const stamp = Date.now()
    const saved: Record<string, string> = {}
    for (const name of names) {
      const raw = b.files?.[name]
      if (typeof raw !== 'string' || raw.length > 2_700_000) throw new Error('La imagen es demasiado grande o falta')
      let bytes: Uint8Array
      try { bytes = Uint8Array.from(atob(raw), (ch) => ch.charCodeAt(0)) } catch { throw new Error('No se pudo leer la imagen') }
      if (bytes.length < 60 || PNG.some((x, k) => bytes[k] !== x)) throw new Error('La imagen debe ser PNG')
      const path = `${brand}/${slot}/${stamp}/${name}`
      const up = await d.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/png', upsert: true })
      if (up.error) throw new Error(up.error.message)
      saved[name] = path
    }
    images[slot] = saved
  }
  const { error } = await d.from('wallet_cards').upsert({ brand, images, updated_at: new Date().toISOString() }, { onConflict: 'brand' })
  if (error) throw new Error(error.message)
  if (old.length) await d.storage.from(BUCKET).remove(old).catch(() => null)
  await syncAppleAll(d, brand)
  await syncWalletAll(d, s, true)
  return cardGet(d, s, { brand })
}

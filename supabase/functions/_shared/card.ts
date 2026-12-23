// The saved design of the Wallet card (table wallet_cards, one row per business). Read by both wallets;
// written only by admin-api so every installed card is refreshed after a change.
import type { DB } from './sms.ts'

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
export const BUCKET = 'wallet-assets'
export const DEFAULT_BRAND = 'pigmentarius'

/** Files each image slot holds. Apple needs the three screen densities; Google takes one file by URL. */
export const SLOTS: Record<string, string[]> = {
  apple_logo: ['logo.png', 'logo@2x.png', 'logo@3x.png'],
  apple_strip: ['strip.png', 'strip@2x.png', 'strip@3x.png'],
  apple_icon: ['icon.png', 'icon@2x.png', 'icon@3x.png'],
  google_logo: ['logo.png'],
  google_hero: ['hero.png'],
}

const FALLBACK: Row = {
  brand: DEFAULT_BRAND, card_name: 'Club Pigmentarius', business_name: 'Pigmentarius Hair & Brow Salon', logo_has_name: true,
  background_color: '#40102B', label_color: '#E0B25A', text_color: '#F8EFE4', images: {}, terms: '', website: 'https://pigmentariuspr.com',
  locations: [], lock_text: '', review_url: '', ask_review: false,
}

export async function getCard(d: DB, brand = DEFAULT_BRAND): Promise<Row> {
  try {
    const { data } = await d.from('wallet_cards').select('*').eq('brand', brand).maybeSingle()
    return data ? { ...FALLBACK, ...data, images: data.images ?? {}, locations: data.locations ?? [] } : { ...FALLBACK, brand }
  } catch { return { ...FALLBACK, brand } }
}

/** "#40102B" -> "rgb(64, 16, 43)", the form Apple wants. */
export const rgb = (hex: string) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '')
  return m ? `rgb(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)})` : 'rgb(64, 16, 43)'
}

/** Only locations whose coordinates the owner filled in. */
export const cardLocations = (card: Row): { name: string; address: string; lat: number; lng: number }[] =>
  (Array.isArray(card.locations) ? card.locations : [])
    .filter((l: Row) => typeof l?.lat === 'number' && typeof l?.lng === 'number' && Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180)
    .slice(0, 10)

const IMAGE_PATH = /^[a-z0-9_-]{1,40}\/[a-z_]{1,20}\/\d{10,16}\/[a-z0-9@.]{1,20}\.png$/
export const validImagePath = (p: string) => IMAGE_PATH.test(p)
/** Public address of a card image: the bucket is private, so club-public serves these brand images (logos, never client data). */
export const imageUrl = (path: string) => `${Deno.env.get('SUPABASE_URL')}/functions/v1/club-public/card-image?p=${encodeURIComponent(path)}`
/** Address of the largest file of a slot, or null when the slot uses the default. */
export const slotUrl = (card: Row, slot: string): string | null => {
  const files = card.images?.[slot]
  const name = SLOTS[slot]?.[SLOTS[slot].length - 1]
  return files?.[name] ? imageUrl(files[name]) : null
}

/** Count + design version make every rendered Google hero immutable and cache-safe. */
export const cardArtVersion = (card: Row) => String(card.updated_at ?? card.images?.google_hero?.['hero.png'] ?? 'gold-line-v1')
export const stampArtUrl = (card: Row, stamps: number, goal: number) => {
  const q = new URLSearchParams({ brand: String(card.brand ?? DEFAULT_BRAND), stamps: String(stamps), goal: String(goal), v: cardArtVersion(card) })
  return `${Deno.env.get('SUPABASE_URL')}/functions/v1/club-public/stamp-art?${q}`
}

const cache = new Map<string, Uint8Array>()
/** Bytes of a stored card image. Paths carry their upload time, so a path never changes content. */
export async function imageBytes(d: DB, path: string): Promise<Uint8Array | null> {
  const hit = cache.get(path)
  if (hit) return hit
  try {
    const { data, error } = await d.storage.from(BUCKET).download(path)
    if (error || !data) return null
    const bytes = new Uint8Array(await data.arrayBuffer())
    if (cache.size > 40) cache.clear()
    cache.set(path, bytes)
    return bytes
  } catch { return null }
}

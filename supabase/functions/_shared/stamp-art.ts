// Server-side Wallet stamp artwork. The same gold line art is centre-cropped for Apple and Google,
// then antialiased circles are drawn over its calm centre. No client name or other personal data is rendered.
import { Buffer } from 'node:buffer'
import { PNG } from 'npm:pngjs@7.0.0'
import { DIGIT_SPRITE } from './stamp-digits.ts'

export const DEFAULT_ART_URL = 'https://pigmentariuspr.com/__l5e/assets-v1/1fc2e4f9-c8bb-43f8-b785-cf083e757026/pigmentarius-wallet-strip-art.png'
export const DEFAULT_GOOGLE_LOGO_URL = 'https://pigmentariuspr.com/__l5e/assets-v1/bc676df3-ab90-410b-9816-5531ac8be602/pigmentarius-wallet-google-logo-v3.png'

type Image = { width: number; height: number; data: Uint8Array }
type Colour = readonly [number, number, number]
const PINK: Colour = [214, 51, 127]
const CREAM: Colour = [248, 239, 228]
const GOLD: Colour = [224, 178, 90]
const BERRY: Colour = [64, 16, 43]

const decode = (bytes: Uint8Array): Image => {
  const png = PNG.sync.read(Buffer.from(bytes))
  return { width: png.width, height: png.height, data: new Uint8Array(png.data) }
}

let defaultBytes: Promise<Uint8Array | null> | null = null
const defaultArt = () => {
  if (!defaultBytes) {
    defaultBytes = fetch(DEFAULT_ART_URL, { signal: AbortSignal.timeout(6000) })
      .then(async (r) => r.ok ? new Uint8Array(await r.arrayBuffer()) : null)
      .catch(() => null)
  }
  return defaultBytes
}

/** Centre-crop and bilinear-resize the source, exactly like the editor's cover fit. */
function resize(source: Image, width: number, height: number): Image {
  const out = new PNG({ width, height }) as Image
  const scale = Math.max(width / source.width, height / source.height)
  const cropW = width / scale, cropH = height / scale
  const left = (source.width - cropW) / 2, top = (source.height - cropH) / 2
  for (let y = 0; y < height; y++) {
    const sy = Math.max(0, Math.min(source.height - 1.001, top + (y + 0.5) / scale - 0.5))
    const y0 = Math.floor(sy), y1 = Math.min(source.height - 1, y0 + 1), fy = sy - y0
    for (let x = 0; x < width; x++) {
      const sx = Math.max(0, Math.min(source.width - 1.001, left + (x + 0.5) / scale - 0.5))
      const x0 = Math.floor(sx), x1 = Math.min(source.width - 1, x0 + 1), fx = sx - x0
      const at = (xx: number, yy: number) => (yy * source.width + xx) * 4
      const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1)
      const to = (y * width + x) * 4
      for (let k = 0; k < 4; k++) {
        const upper = source.data[a + k] * (1 - fx) + source.data[b + k] * fx
        const lower = source.data[c + k] * (1 - fx) + source.data[d + k] * fx
        out.data[to + k] = Math.round(upper * (1 - fy) + lower * fy)
      }
    }
  }
  return out
}

function paint(img: Image, x: number, y: number, colour: Colour, alpha: number) {
  if (alpha <= 0 || x < 0 || y < 0 || x >= img.width || y >= img.height) return
  const i = (Math.floor(y) * img.width + Math.floor(x)) * 4
  const a = Math.min(1, alpha), old = img.data[i + 3] / 255
  const outA = a + old * (1 - a)
  if (!outA) return
  for (let k = 0; k < 3; k++) img.data[i + k] = Math.round((colour[k] * a + img.data[i + k] * old * (1 - a)) / outA)
  img.data[i + 3] = Math.round(outA * 255)
}

/** 4x4 supersampling keeps circles, rings and line icons smooth at every Apple density. */
function shape(img: Image, left: number, top: number, right: number, bottom: number, colour: Colour, opacity: number,
  inside: (x: number, y: number) => boolean) {
  const x0 = Math.max(0, Math.floor(left)), y0 = Math.max(0, Math.floor(top))
  const x1 = Math.min(img.width - 1, Math.ceil(right)), y1 = Math.min(img.height - 1, Math.ceil(bottom))
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let hits = 0
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      if (inside(x + (sx + 0.5) / 4, y + (sy + 0.5) / 4)) hits++
    }
    if (hits) paint(img, x, y, colour, opacity * hits / 16)
  }
}

function circle(img: Image, cx: number, cy: number, r: number, fill: Colour, fillOpacity: number,
  ring?: Colour, ringWidth = 0) {
  shape(img, cx - r - ringWidth, cy - r - ringWidth, cx + r + ringWidth, cy + r + ringWidth, fill, fillOpacity,
    (x, y) => Math.hypot(x - cx, y - cy) <= r)
  if (ring && ringWidth) {
    shape(img, cx - r, cy - r, cx + r, cy + r, ring, 1, (x, y) => {
      const d = Math.abs(Math.hypot(x - cx, y - cy) - (r - ringWidth / 2))
      return d <= ringWidth / 2
    })
  }
}

function segment(img: Image, x1: number, y1: number, x2: number, y2: number, width: number, colour: Colour) {
  const dx = x2 - x1, dy = y2 - y1, length2 = dx * dx + dy * dy
  shape(img, Math.min(x1, x2) - width, Math.min(y1, y2) - width, Math.max(x1, x2) + width, Math.max(y1, y2) + width,
    colour, 1, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / length2))
      return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)) <= width / 2
    })
}

function check(img: Image, cx: number, cy: number, r: number) {
  const w = Math.max(2, r * 0.11)
  segment(img, cx - r * 0.42, cy, cx - r * 0.12, cy + r * 0.30, w, CREAM)
  segment(img, cx - r * 0.12, cy + r * 0.30, cx + r * 0.45, cy - r * 0.32, w, CREAM)
}

function gift(img: Image, cx: number, cy: number, r: number, colour: Colour) {
  const w = Math.max(1.5, r * 0.075), x1 = cx - r * 0.42, x2 = cx + r * 0.42
  const top = cy - r * 0.15, bottom = cy + r * 0.43
  for (const [a, b, c, d] of [
    [x1, top, x2, top], [x1, top, x1, bottom], [x2, top, x2, bottom], [x1, bottom, x2, bottom],
    [x1 - r * 0.08, top - r * 0.18, x2 + r * 0.08, top - r * 0.18],
    [x1 - r * 0.08, top - r * 0.18, x1 - r * 0.08, top], [x2 + r * 0.08, top - r * 0.18, x2 + r * 0.08, top],
    [cx, top - r * 0.18, cx, bottom],
    [cx, top - r * 0.18, cx - r * 0.27, top - r * 0.43], [cx - r * 0.27, top - r * 0.43, cx - r * 0.36, top - r * 0.20],
    [cx - r * 0.36, top - r * 0.20, cx, top - r * 0.18],
    [cx, top - r * 0.18, cx + r * 0.27, top - r * 0.43], [cx + r * 0.27, top - r * 0.43, cx + r * 0.36, top - r * 0.20],
    [cx + r * 0.36, top - r * 0.20, cx, top - r * 0.18],
  ]) segment(img, a, b, c, d, w, colour)
}

let digitImage: Image | null = null
const digits = () => {
  if (!digitImage) digitImage = decode(Uint8Array.from(atob(DIGIT_SPRITE), (c) => c.charCodeAt(0)))
  return digitImage
}

function digit(img: Image, value: number, cx: number, cy: number, cellH: number, colour: Colour) {
  const sprite = digits(), cellW = cellH * 0.8
  const left = cx - cellW / 2, top = cy - cellH / 2
  const x0 = Math.max(0, Math.floor(left)), y0 = Math.max(0, Math.floor(top))
  const x1 = Math.min(img.width - 1, Math.ceil(left + cellW)), y1 = Math.min(img.height - 1, Math.ceil(top + cellH))
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const sx = value * 64 + (x - left) / cellW * 64, sy = (y - top) / cellH * 80
    if (sx < value * 64 || sx >= (value + 1) * 64 || sy < 0 || sy >= 80) continue
    const ix = Math.min(value * 64 + 63, Math.floor(sx)), iy = Math.min(79, Math.floor(sy))
    const alpha = sprite.data[(iy * sprite.width + ix) * 4 + 3] / 255
    if (alpha) paint(img, x, y, colour, alpha)
  }
}

function number(img: Image, value: number, cx: number, cy: number, r: number) {
  const text = String(value), cellH = r * 1.65, advance = cellH * 0.49
  for (let i = 0; i < text.length; i++) digit(img, Number(text[i]), cx + (i - (text.length - 1) / 2) * advance, cy, cellH, BERRY)
}

/** Shared layout: one centred row through six stamps, then two balanced rows. */
export function stampLayout(width: number, height: number, rawGoal: number) {
  const goal = Math.max(1, Math.min(20, Math.round(rawGoal)))
  const rows = goal > 6 ? [Math.ceil(goal / 2), Math.floor(goal / 2)] : [goal]
  const max = Math.max(...rows)
  const radius = Math.min(width * 0.82 / max * 0.34, height * (rows.length === 2 ? 0.16 : 0.22))
  const spacing = Math.min(width * 0.82 / max, radius * 3)
  const points: { x: number; y: number; r: number; n: number }[] = []
  let n = 0
  rows.forEach((count, row) => {
    const y = rows.length === 1 ? height / 2 : height / 2 + (row === 0 ? -1 : 1) * height * 0.20
    for (let i = 0; i < count; i++) points.push({ x: width / 2 + (i - (count - 1) / 2) * spacing, y, r: radius, n: ++n })
  })
  return points
}

function drawStamps(img: Image, rawStamps: number, goal: number) {
  const stamps = Math.max(0, Math.min(goal, Math.round(rawStamps)))
  for (const p of stampLayout(img.width, img.height, goal)) {
    const earned = p.n <= stamps, last = p.n === goal
    circle(img, p.x, p.y + Math.max(1, p.r * 0.06), p.r + p.r * 0.06, BERRY, 0.22)
    if (earned) circle(img, p.x, p.y, p.r, PINK, 1)
    else circle(img, p.x, p.y, p.r, CREAM, 0.94, GOLD, Math.max(1.5, p.r * 0.055))
    if (last) gift(img, p.x, p.y, p.r, earned ? CREAM : BERRY)
    else if (earned) check(img, p.x, p.y, p.r)
    else number(img, p.n, p.x, p.y, p.r)
  }
}

const rendered = new Map<string, Uint8Array>()
/** Returns a complete PNG, or null only if the supplied/default artwork cannot be read. */
export async function renderStampPng(width: number, height: number, stamps: number, goal: number,
  custom: Uint8Array | null, version: string): Promise<Uint8Array | null> {
  const key = `${version}:${width}x${height}:${stamps}/${goal}`
  const hit = rendered.get(key)
  if (hit) return hit
  try {
    const bytes = custom ?? await defaultArt()
    if (!bytes) return null
    const img = resize(decode(bytes), width, height)
    drawStamps(img, stamps, goal)
    const out = new Uint8Array(PNG.sync.write(img as PNG))
    if (rendered.size > 100) rendered.clear()
    rendered.set(key, out)
    return out
  } catch { return null }
}

/** Apple gets all three screen densities, each rendered from the same source and stamp state. */
export async function appleStampStrips(stamps: number, goal: number, custom: Uint8Array | null, version: string) {
  const files: Record<string, Uint8Array> = {}
  for (const [name, width, height] of [['strip.png', 375, 144], ['strip@2x.png', 750, 288], ['strip@3x.png', 1125, 432]] as const) {
    const bytes = await renderStampPng(width, height, stamps, goal, custom, version)
    if (!bytes) return null
    files[name] = bytes
  }
  return files
}

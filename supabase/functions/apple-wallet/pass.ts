// Builds and signs the Apple Wallet stamp card (.pkpass): pass.json + images + manifest + PKCS#7 signature.
import forgeMod from 'npm:node-forge@1.3.1'
import { zipSync } from 'npm:fflate@0.8.2'
import { fmtValue } from '../_shared/sms.ts'
import { openKey } from '../_shared/apple.ts'
import { cardArtVersion, cardLocations, getCard, imageBytes, rgb, SLOTS } from '../_shared/card.ts'
import { appleStampStrips } from '../_shared/stamp-art.ts'
import { BRANDS, WWDR_G4_PEM } from './brand.ts'

// deno-lint-ignore no-explicit-any
export const forge: any = forgeMod
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>

export const toBin = (b: Uint8Array) => {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return s
}
export const fromBin = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))
const sha1 = async (b: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', b)), (x) => x.toString(16).padStart(2, '0')).join('')

/** Reads the .cer Apple returns, DER or PEM. null when it is not a certificate this server can use. */
export function readCert(bytes: Uint8Array) {
  try {
    const text = new TextDecoder().decode(bytes)
    return text.includes('-----BEGIN CERTIFICATE-----')
      ? forge.pki.certificateFromPem(text)
      : forge.pki.certificateFromAsn1(forge.asn1.fromDer(forge.util.createBuffer(toBin(bytes))))
  } catch { return null }
}

/** Why this certificate cannot be used with the stored key and pass program, in Spanish, or null when it is fine. */
// deno-lint-ignore no-explicit-any
export function certProblem(cert: any, keyPem: string, i: Row): string | null {
  const attr = (oid: string) => cert.subject.attributes.find((a: Row) => a.type === oid)?.value
  const uid = attr('0.9.2342.19200300.100.1.1')
  const team = attr('2.5.4.11')
  if (uid !== i.pass_type_id) return `Este certificado es de "${uid ?? 'otro tipo'}", no de ${i.pass_type_id}. En Apple, elige el Pass Type ID ${i.pass_type_id}.`
  if (team !== i.team_id) return `Este certificado es del equipo ${team ?? 'desconocido'}, no del equipo ${i.team_id}.`
  const key = forge.pki.privateKeyFromPem(keyPem)
  if (!cert.publicKey?.n || cert.publicKey.n.compareTo(key.n) !== 0) {
    return 'Este certificado no corresponde a la solicitud creada aquí. Súbele a Apple el archivo FlixIH.certSigningRequest más reciente y descarga el certificado nuevo.'
  }
  const now = Date.now()
  if (cert.validity.notAfter.getTime() <= now) return 'Este certificado ya venció. Crea uno nuevo en Apple.'
  if (cert.validity.notBefore.getTime() > now + 86400e3) return 'Este certificado todavía no es válido.'
  return null
}

const siteOrigin = (s: Row) => {
  try { return new URL(s.booking_link).origin } catch { return 'https://pigmentariuspr.com' }
}

/** The signed .pkpass for one client. `i` is the signing identity row, `p` her apple_passes row, `s` the salon settings. */
// deno-lint-ignore no-explicit-any
export async function buildPass(d: any, i: Row, p: Row, c: Row, s: Row): Promise<Uint8Array> {
  const brand = BRANDS[p.brand] ?? BRANDS.pigmentarius
  const card = await getCard(d, p.brand)
  const en = c.language === 'en'
  const origin = siteOrigin(s)
  const goal = s.stamps_for_reward
  const { data: rw } = await d.from('rewards').select('code, value, value_type, expires_at')
    .eq('client_id', c.id).is('redeemed_at', null).or(`expires_at.is.null,expires_at.gt."${new Date().toISOString()}"`).order('expires_at').limit(1)
  const top = rw?.[0]
  const prize = fmtValue(s.loyalty_reward_value, s.loyalty_reward_value_type)
  const reward = top
    ? (en ? `${fmtValue(top.value, top.value_type)} off · code ${top.code}` : `${fmtValue(top.value, top.value_type)} de descuento · código ${top.code}`)
    : (en ? `${prize} off at ${goal} stamps` : `${prize} de descuento al llegar a ${goal} sellos`)
  const booking = s.booking_link || `${origin}/reservar`
  const locations = cardLocations(card)
  const org = card.business_name || brand.organization

  const pass = {
    formatVersion: 1,
    passTypeIdentifier: i.pass_type_id,
    teamIdentifier: i.team_id,
    serialNumber: p.serial,
    authenticationToken: p.auth_token,
    webServiceURL: `${Deno.env.get('SUPABASE_URL')}/functions/v1/apple-wallet/`,
    organizationName: card.business_name || brand.organization,
    description: card.card_name ? (en ? `${card.card_name} stamp card` : `Tarjeta de sellos ${card.card_name}`) : brand.description[en ? 1 : 0],
    // Shown next to the logo only when the logo does not already spell the name.
    ...(card.logo_has_name ? {} : { logoText: card.business_name }),
    backgroundColor: rgb(card.background_color),
    foregroundColor: rgb(card.text_color),
    labelColor: rgb(card.label_color),
    sharingProhibited: true,
    // The card comes up on the lock screen near the salon. Only locations whose coordinates the owner entered.
    ...(locations.length ? { locations: locations.map((l) => ({ latitude: l.lat, longitude: l.lng, ...(card.lock_text ? { relevantText: card.lock_text } : {}) })) } : {}),
    storeCard: {
      headerFields: [{ key: 'stamps', label: en ? 'STAMPS' : 'SELLOS', value: en ? `${c.stamps} of ${goal}` : `${c.stamps} de ${goal}`,
        changeMessage: en ? 'Your stamps: %@' : 'Tus sellos: %@' }],
      secondaryFields: [
        { key: 'name', label: String(card.card_name || 'Club').toUpperCase(), value: c.first_name },
        { key: 'reward', label: en ? 'REWARD' : 'RECOMPENSA', value: reward, changeMessage: en ? 'Your reward: %@' : 'Tu recompensa: %@' },
      ],
      backFields: [
        { key: 'how', label: en ? 'How the card works' : 'Cómo funciona la tarjeta',
          value: en
            ? `Every completed visit earns one stamp. At ${goal} stamps you get ${prize} off. Only the salon team adds stamps: show this card's code at the salon and they scan it.`
            : `Cada visita completada te da un sello. Al llegar a ${goal} sellos recibes ${prize} de descuento. Solo el equipo del salón añade los sellos: enseña el código de esta tarjeta en el salón y ellas lo escanean.` },
        { key: 'book', label: en ? 'Book an appointment' : 'Reservar cita', value: booking },
        { key: 'salon', label: en ? 'Salon' : 'Salón',
          value: `${org}\n${locations.length ? locations.map((l) => l.address).filter(Boolean).join('\n') || s.salon_address : s.salon_address}\n${s.salon_phone}` },
        ...(card.website ? [{ key: 'site', label: en ? 'Website' : 'Página web', value: card.website }] : []),
        ...(card.review_url ? [{ key: 'review', label: en ? 'Leave us a Google review' : 'Déjanos una reseña en Google', value: card.review_url }] : []),
        ...(card.terms ? [{ key: 'terms', label: en ? 'Terms and conditions' : 'Términos y condiciones', value: card.terms }] : []),
        { key: 'provider', label: en ? 'Card provider' : 'Proveedor de la tarjeta', value: `${i.provider_name}\n${i.provider_address}\n${i.provider_phone}` },
        { key: 'complaints', label: en ? 'Complaints about this card' : 'Quejas sobre esta tarjeta', value: i.provider_email },
      ],
    },
    // Only a signed-in team account can open this link; for anyone else it is the team's sign-in screen.
    barcodes: [{ format: 'PKBarcodeFormatQR', message: `${origin}/equipo?card=${p.scan_code}`, messageEncoding: 'iso-8859-1',
      altText: en ? 'Show it at the salon' : 'Enséñala en el salón' }],
  }

  const files: Record<string, Uint8Array> = { 'pass.json': new TextEncoder().encode(JSON.stringify(pass)) }
  for (const [name, data] of Object.entries(brand.images)) files[name] = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))
  // Images the owner uploaded replace the default logo and icon, a whole slot at a time.
  for (const slot of ['apple_logo', 'apple_icon']) {
    const custom: Record<string, string> = card.images?.[slot] ?? {}
    const loaded: Record<string, Uint8Array> = {}
    for (const name of SLOTS[slot]) {
      const bytes = custom[name] ? await imageBytes(d, custom[name]) : null
      if (bytes) loaded[name] = bytes
    }
    // Only when every density arrived, so a storage hiccup never produces a half-branded card.
    if (Object.keys(loaded).length === SLOTS[slot].length) Object.assign(files, loaded)
  }
  // The strip is unique to the stamp count. The owner's replacement is its base art; the default is the gold line art.
  const customStrip = card.images?.apple_strip?.['strip@3x.png']
  const stripSource = customStrip ? await imageBytes(d, customStrip) : null
  const strips = await appleStampStrips(Number(c.stamps) || 0, goal, stripSource, `${cardArtVersion(card)}:${customStrip ?? 'default'}`)
  if (strips) Object.assign(files, strips)
  const manifest: Record<string, string> = {}
  for (const [name, data] of Object.entries(files)) manifest[name] = await sha1(data)
  const manifestText = JSON.stringify(manifest)

  const cert = forge.pki.certificateFromPem(i.cert_pem)
  const key = forge.pki.privateKeyFromPem(await openKey(i.private_key))
  const p7 = forge.pkcs7.createSignedData()
  p7.content = forge.util.createBuffer(manifestText, 'utf8')
  p7.addCertificate(cert)
  p7.addCertificate(forge.pki.certificateFromPem(WWDR_G4_PEM))
  p7.addSigner({
    key, certificate: cert, digestAlgorithm: forge.pki.oids.sha1,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime },
    ],
  })
  p7.sign({ detached: true })

  files['manifest.json'] = new TextEncoder().encode(manifestText)
  files['signature'] = fromBin(forge.asn1.toDer(p7.toAsn1()).getBytes())
  return zipSync(files, { level: 0 })
}

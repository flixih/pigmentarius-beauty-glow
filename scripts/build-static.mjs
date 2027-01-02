// Generates crawlable static pages, index.html fallback + JSON-LD, sitemap, robots and llms files.
// Run: node scripts/build-static.mjs
import fs from "node:fs";
import path from "node:path";
import { SITE, UPDATED, F, ADDRESS_LINE, SERVICES, HOME_FAQ, LEGAL, PAGES, REVIEWS } from "./seo-data.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const pub = (p) => path.join(root, "public", p);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const bySlug = Object.fromEntries(PAGES.map((p) => [p.slug, p]));
const SALON_ID = `${SITE}/#salon`;
const city = (n) => (n === "Añasco" ? { "@type": "City", name: n, alternateName: "Anasco" } : { "@type": "City", name: n });
const reviewsBlock = () => `<h2>Lo que dicen nuestras clientas</h2>
${REVIEWS.map((r) => `<blockquote><p>“${esc(r)}”</p><footer>Reseña de Google</footer></blockquote>`).join("\n")}
<p>Resumen: 4.8 estrellas en Google con más de 215 reseñas.</p>`;
const LOCAL_LINE = "Salón de belleza en Añasco (Anasco), Puerto Rico";
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const updatedEs = (() => { const [y, m, d] = UPDATED.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; })();

// Real pixel size of a .webp in public/images, so width/height match the photo (no layout shift, no wrong aspect ratio).
function webpSize(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0xff && b[1] === 0xd8) { // a JPEG saved with a .webp name: read its SOF marker
    for (let i = 2; i < b.length - 9;) {
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

const hours = [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "17:00" }];
const postal = { "@type": "PostalAddress", streetAddress: "2700 Plaza del Valle Mall, Suite 1", addressLocality: "Añasco", addressRegion: "PR", postalCode: "00610", addressCountry: "US" };
const AREAS = ["Añasco", "Mayagüez", "Rincón", "Aguada", "Aguadilla", "San Germán", "Las Marías"];
// The salon as one entity (same @id everywhere) so every page ties back to the same Google Maps listing.
const salonCore = {
  "@type": ["BeautySalon", "HairSalon"], "@id": SALON_ID, name: F.name, alternateName: F.alternateName, url: `${SITE}/`,
  image: `${SITE}/images/og-pigmentarius.jpg`, logo: `${SITE}/favicon.png`, telephone: F.tel, email: F.email,
  address: postal, geo: { "@type": "GeoCoordinates", latitude: F.lat, longitude: F.lng }, hasMap: F.maps,
  openingHoursSpecification: hours, areaServed: AREAS.map(city), sameAs: [F.ig, F.fb, F.fresha],
  aggregateRating: { "@type": "AggregateRating", ratingValue: F.rating, reviewCount: F.reviews, bestRating: "5" },
  founder: { "@type": "Person", name: F.founder },
};
// Every static landing page, for the "more guides" links at the bottom of each page.
const guideLinks = (current) => PAGES.filter((q) => q.slug !== current && !q.lang).map((q) => `<li><a href="/${q.slug}/">${esc(q.h1)}</a></li>`).join("");

const faqLd = (faq) => ({ "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });

// Same palette and fonts as the React site (src/index.css).
const CSS = `@font-face{font-family:Fraunces;src:url(/fonts/fraunces-latin-normal.woff2) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:Hanken;src:url(/fonts/hanken-grotesk-latin-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#F8EFE4;color:#2B0F1F;font:17px/1.65 Hanken,system-ui,sans-serif}
::selection{background:#D6337F;color:#fff}
a{color:#B8246A;text-underline-offset:3px}a:focus-visible,.btn:focus-visible{outline:3px solid #D6337F;outline-offset:2px}
.w{max-width:760px;margin:0 auto;padding:20px}
header{background:#2B0A1D;color:#F8EFE4}header a{color:#F8EFE4;text-decoration:none}
header .w{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:14px;padding-bottom:14px}
.brand{font:600 19px/1.2 Fraunces,Georgia,serif;display:block;padding:3px 0}.brand small{display:block;font:500 11px/1.4 Hanken,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#E0B25A}
h1,h2,h3{font-family:Fraunces,Georgia,serif;font-weight:600;color:#40102B;text-wrap:balance}
h1{font-size:34px;line-height:1.12;margin:8px 0 14px;letter-spacing:-.01em}h2{font-size:25px;line-height:1.2;margin:40px 0 10px}h3{font-size:19px;margin:22px 0 4px}
.crumbs{font-size:14px;color:#6A4E5C}.crumbs a{color:#6A4E5C;display:inline-block;padding:13px 6px;margin:0 -6px}.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}.crumbs li+li:before{content:"›";margin-right:6px}
.brief{background:#FFFAF5;border:1px solid #E4D2C2;border-radius:6px;padding:14px 16px;margin:0 0 18px}
.cta{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px}
img{max-width:100%;height:auto;display:block;border-radius:6px;margin:18px 0}
.box{background:#40102B;color:#F8EFE4;padding:22px;border-radius:6px}.box a{color:#F8EFE4}.box strong{font:600 20px Fraunces,Georgia,serif}
.box p{margin:0 0 12px}.box .small{font-size:14px;color:#E6CFDA}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:12px 22px;border-radius:4px;background:#D6337F;color:#fff!important;text-decoration:none;font:700 14px Hanken,sans-serif;letter-spacing:.08em;text-transform:uppercase;transition:transform .16s cubic-bezier(.23,1,.32,1),background-color .2s}
.btn:active{transform:scale(.97)}@media(hover:hover){.btn:hover{background:#B8246A}}
.btn.alt{background:transparent;border:1.5px solid currentColor;color:#40102B!important}.box .btn.alt{color:#F8EFE4!important}
blockquote{margin:14px 0;padding:14px 18px;background:#FFFAF5;border:1px solid #E4D2C2;border-radius:6px}blockquote p{margin:0 0 6px;font-style:italic}blockquote footer{font-size:13px;color:#6A4E5C;background:none;padding:0;margin:0}
footer.site{background:#2B0A1D;color:#E6CFDA;font-size:14px;margin-top:48px;padding-bottom:76px}footer.site a{color:#F8EFE4}footer.site ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:0 18px}footer.site ul a{display:inline-flex;align-items:center;min-height:44px}footer.site h2{color:#E0B25A;font:700 12px/1.4 Hanken,sans-serif;letter-spacing:.16em;text-transform:uppercase;margin:24px 0 0}
ul.links{list-style:none;padding:0}ul.links a{display:inline-block;padding:11px 0}p.lang a{display:inline-block;padding:11px 0}
.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#2B0A1D;z-index:9}.bar .btn{flex:1}
@media(min-width:800px){h1{font-size:46px}footer.site{padding-bottom:0}.bar{display:none}}
@media(prefers-reduced-motion:reduce){.btn{transition:none}.btn:active{transform:none}}`;

// Keeps ad and campaign tags (utm_*, gclid, fbclid) on the booking links so bookings can be traced to the ad,
// and saves them like captureAttribution() in src/lib/attribution.ts (localStorage `pig_src`, same shape), so a
// visitor who leaves the landing page and books days later is still traced to the ad.
const KEEP_TAGS = `<script>(function(){var q=new URLSearchParams(location.search),k=[];q.forEach(function(v,n){if(/^utm_|^gclid$|^fbclid$/.test(n))k.push([n,v])});if(!k.length)return;var c=function(n){return(q.get(n)||'').trim().slice(0,100)},paid=!!(q.get('gclid')||q.get('fbclid'));try{localStorage.setItem('pig_src',JSON.stringify({source:c('utm_source')||(q.get('gclid')?'google_ads':q.get('fbclid')?'meta_ads':''),medium:c('utm_medium')||(paid?'cpc':''),campaign:c('utm_campaign'),landing:location.pathname.slice(0,100),ref:'',at:Date.now()}))}catch(e){}document.querySelectorAll('a[data-book]').forEach(function(a){var u=new URL(a.href,location.href);k.forEach(function(p){u.searchParams.set(p[0],p[1])});u.searchParams.set('landing',location.pathname);a.href=u.pathname+u.search})})();</script>`;

const bookUrl = (p) => `/reservar${p.cat ? `?cat=${p.cat}` : ""}`;

const contactBoxEn = (p) => `<div class="box">
<p><strong>${esc(F.name)}</strong></p>
<p>${esc(ADDRESS_LINE)}<br>Phone: <a href="tel:${F.tel}">${F.phone}</a><br>Hours: Tuesday to Saturday, 9:00 AM – 5:00 PM (closed Sunday and Monday)<br>4.8 stars on Google (215+ reviews). More than 20 years of experience.</p>
<div class="cta"><a class="btn" data-book href="${bookUrl(p)}">Book an appointment</a><a class="btn alt" href="tel:${F.tel}">Call</a><a class="btn alt" href="${F.maps}" rel="noopener noreferrer">Directions</a></div>
<p class="small">Prices: call for pricing and a consultation. You can also book on <a href="${F.fresha}" rel="noopener noreferrer">Fresha</a>.</p></div>`;

const contactBox = (p) => `<div class="box">
<p><strong>${esc(F.name)}</strong></p>
<p>${esc(ADDRESS_LINE)}<br>Teléfono: <a href="tel:${F.tel}">${F.phone}</a><br>Horario: ${esc(F.hours)}<br>4.8 estrellas en Google (215+ reseñas). Más de 20 años de experiencia.</p>
<div class="cta"><a class="btn" data-book href="${bookUrl(p)}">Reservar cita</a><a class="btn alt" href="tel:${F.tel}">Llamar</a><a class="btn alt" href="${F.maps}" rel="noopener noreferrer">Cómo llegar</a></div>
<p class="small">Precios: llama para precios y consulta. Al confirmar tu cita te indicamos fecha, hora y cualquier preparación previa. También puedes reservar en <a href="${F.fresha}" rel="noopener noreferrer">Fresha</a>.</p></div>`;

const footer = (current) => `<footer class="site"><div class="w">
<h2>Servicios y zonas</h2>
<ul>${guideLinks(current)}</ul>
<p>© ${esc(F.name)} · ${esc(ADDRESS_LINE)} · <a href="tel:${F.tel}">${F.phone}</a></p>
<ul><li><a href="${SITE}/">Sitio principal</a></li><li><a href="${SITE}/servicios">Todos los servicios</a></li><li><a href="${SITE}/club">Club Pigmentarius</a></li><li><a href="/beauty-salon-anasco-pr/" hreflang="en-US">English</a></li>${LEGAL.map(([h, l]) => `<li><a href="${SITE}${h}">${l}</a></li>`).join("")}<li><a href="${F.ig}" rel="noopener noreferrer">Instagram</a></li><li><a href="${F.fb}" rel="noopener noreferrer">Facebook</a></li></ul>
</div></footer>`;

function page(p) {
  const url = `${SITE}/${p.slug}/`;
  const en = p.lang === "en";
  const t = en ? { home: "Home", faq: "Frequently asked questions", visit: "Visit or call", more: "Learn more on the", site: "Pigmentarius website", all: "full list of services", rel: "Related pages:", crumbs: "Breadcrumbs", line: "Beauty salon in Añasco (Anasco), Puerto Rico" }
    : { home: "Inicio", faq: "Preguntas frecuentes", visit: "Visítanos o llama", more: "Conoce más en el", site: "sitio de Pigmentarius", all: "lista completa de servicios", rel: "Páginas relacionadas:", crumbs: "Migas de pan", line: LOCAL_LINE };
  const alt = p.img && ((p.slug.includes("anasco") || p.kind === "area") && p.img[2] !== false ? `${p.img[1]} (Anasco, PR)` : p.img[1]);
  const [iw, ih] = p.img ? webpSize(pub(`images/${p.img[0]}.webp`)) : [0, 0];
  // hreflang pairs are reciprocal; x-default points at the Spanish page (Spanish is the main language of the site).
  const alternates = p.en ? [["es-PR", url], ["en-US", `${SITE}/${p.en}/`], ["x-default", url]] : p.es ? [["en-US", url], ["es-PR", `${SITE}/${p.es}/`], ["x-default", `${SITE}/${p.es}/`]] : [["es-PR", url], ["x-default", url]];
  const authority = p.authority ? `<h2>Por qué clientas de Añasco, Mayagüez y Rincón nos eligen</h2>
<ul><li>Más de 20 años de experiencia en cabello y cejas.</li><li>4.8 estrellas en Google con más de 215 reseñas.</li><li>Fundado por ${esc(F.founder)}.</li><li>Especialistas en cejas, microblading y maquillaje permanente.</li>${p.authority.map((a) => `<li>${esc(a)}</li>`).join("")}<li>${esc(ADDRESS_LINE)} · ${esc(F.hours)}.</li></ul>` : "";
  const service = p.kind === "service"
    ? { "@type": "Service", "@id": `${url}#service`, name: p.service, serviceType: p.service, description: p.desc, url, areaServed: AREAS.slice(0, 6).map(city), provider: { "@id": SALON_ID } }
    : null;
  const webpage = { "@type": "WebPage", "@id": `${url}#webpage`, name: p.title, description: p.desc, url, inLanguage: en ? "en-US" : "es-PR", dateModified: UPDATED,
    isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": SALON_ID }, breadcrumb: { "@id": `${url}#breadcrumb` },
    ...(p.img ? { primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/images/${p.img[0]}.webp`, width: iw, height: ih, caption: alt } } : {}),
    ...(service ? { mainEntity: { "@id": service["@id"] } } : {}) };
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: [{ "@type": "ListItem", position: 1, name: t.home, item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: p.h1, item: url }] },
    webpage, ...(service ? [service] : []), salonCore, faqLd(p.faq)] };
  const html = `<!doctype html>
<html lang="${en ? "en-US" : "es-PR"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
${alternates.map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${h}">`).join("\n")}
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/fraunces-latin-normal.woff2" as="font" type="font/woff2" crossorigin>
<meta name="theme-color" content="#2B0A1D">

<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/images/og-pigmentarius.jpg">
<meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header><div class="w"><a class="brand" href="${SITE}/">Pigmentarius<small>Hair &amp; Brow Salon · Añasco</small></a><a class="btn" data-book href="${bookUrl(p)}">${en ? "Book" : "Reservar"}</a></div></header>
<main class="w">
<nav class="crumbs" aria-label="${t.crumbs}"><ol><li><a href="${SITE}/">${t.home}</a></li><li aria-current="page">${esc(p.h1)}</li></ol></nav>
<h1>${esc(p.h1)}</h1>
${p.kind === "area" ? `<p><strong>${esc(t.line)}</strong></p>\n` : ""}${p.authority ? `<p><small>Por ${esc(F.name)} · Actualizado: ${updatedEs}</small></p>\n` : ""}<p class="brief"><strong>${en ? "In short" : "En breve"}:</strong> ${esc(p.brief)}</p>
<div class="cta"><a class="btn" data-book href="${bookUrl(p)}">${en ? "Book an appointment" : "Reservar cita"}</a><a class="btn alt" href="tel:${F.tel}">${en ? "Call" : "Llamar"} ${F.phone}</a></div>
${p.img ? `<img src="/images/${p.img[0]}.webp" alt="${esc(alt)}" width="${iw}" height="${ih}" loading="eager" fetchpriority="high">` : ""}
${p.sections.map(([h, ps]) => `<h2>${esc(h)}</h2>\n${ps.map((t) => `<p>${esc(t)}</p>`).join("\n")}`).join("\n")}
${authority}
${p.reviews ? reviewsBlock() : ""}
<h2>${en ? "Questions" : p.authority ? "Preguntas" : t.faq}</h2>
${p.faq.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join("\n")}
<h2>${t.visit}</h2>
${en ? contactBoxEn(p) : contactBox(p)}
<p>${t.more} <a href="${SITE}/">${t.site}</a> ${en ? "and the" : "y la"} <a href="${SITE}/servicios">${t.all}</a>.</p>
${p.en ? `<p class="lang"><a href="/${p.en}/" hreflang="en-US" lang="en-US">English version</a></p>` : p.es ? `<p class="lang"><a href="/${p.es}/" hreflang="es-PR" lang="es-PR">Versión en español</a></p>` : ""}
<p><strong>${t.rel}</strong></p>
<ul class="links">${p.related.map((s) => `<li><a href="/${s}/"${en ? ' hreflang="es-PR" lang="es-PR"' : ""}>${esc(bySlug[s].h1)}</a></li>`).join("")}</ul>
</main>
${footer(p.slug)}
<nav class="bar" aria-label="${en ? "Book" : "Reservar"}"><a class="btn" data-book href="${bookUrl(p)}">${en ? "Book" : "Reservar cita"}</a><a class="btn alt" style="color:#F8EFE4!important" href="tel:${F.tel}">${en ? "Call" : "Llamar"}</a></nav>
${KEEP_TAGS}
</body>
</html>
`;
  fs.mkdirSync(pub(p.slug), { recursive: true });
  fs.writeFileSync(pub(`${p.slug}/index.html`), html);
}
PAGES.forEach(page);

// ---------- index.html ----------
const salon = {
  ...salonCore,
  knowsAbout: SERVICES.flatMap((c) => c.items.map((i) => i[0])),
  paymentAccepted: "Efectivo, ATH Móvil, Tarjeta",
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Servicios", itemListElement: SERVICES.map((c) => ({ "@type": "OfferCatalog", name: c.cat, itemListElement: c.items.map(([n, d]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n, description: d, provider: { "@id": SALON_ID } } })) })) },
};
const homeLd = { "@context": "https://schema.org", "@graph": [salon, { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: F.name, inLanguage: "es-PR", publisher: { "@id": SALON_ID } }, faqLd(HOME_FAQ)] };
const areas = PAGES.filter((p) => p.kind === "area");
const svcPages = PAGES.filter((p) => p.kind === "service");
const fallback = `<main id="static-fallback" style="max-width:760px;margin:0 auto;padding:20px;background:#FAF7F4;color:#1A1410;font:17px/1.6 Georgia,serif">
<h1>Salón de belleza en Añasco, Puerto Rico: cabello, cejas, microblading y láser</h1>
<p><strong>${LOCAL_LINE}</strong></p>
<p>${esc(F.name)} es un salón especializado en cabello y cejas en Plaza del Valle Mall, Añasco, con más de 20 años de experiencia y 4.8 estrellas en Google (215+ reseñas). Fundado por ${esc(F.founder)}. Llama al <a href="tel:${F.tel}">${F.phone}</a> para precios y consulta.</p>
<h2>Datos rápidos</h2>
<ul><li>Dirección: ${esc(ADDRESS_LINE)}</li><li>Teléfono: <a href="tel:${F.tel}">${F.phone}</a></li><li>Horario: ${esc(F.hours)}</li><li>Calificación: 4.8 estrellas en Google (215+ reseñas)</li><li><a href="${F.maps}" rel="noopener noreferrer">Cómo llegar en Google Maps</a></li><li><a href="${F.fresha}" rel="noopener noreferrer">Reservar en Fresha</a></li></ul>
<h2>Servicios</h2>
${SERVICES.map((c) => `<h3>${esc(c.cat)}</h3><ul>${c.items.map(([n, d]) => `<li><strong>${esc(n)}</strong>: ${esc(d)}</li>`).join("")}</ul>`).join("\n")}
<p>Guías: ${svcPages.map((p) => `<a href="/${p.slug}/">${esc(p.service)}</a>`).join(" · ")}</p>
<h2>Preguntas frecuentes</h2>
${HOME_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("\n")}
${reviewsBlock()}
<h2>También servimos a</h2>
<ul>${areas.map((p) => `<li><a href="/${p.slug}/">${esc(p.town)}</a></li>`).join("")}<li>Aguada (aprox. 20 min)</li><li>Aguadilla (aprox. 35–40 min)</li><li>San Germán (aprox. 30 min)</li><li>Las Marías</li></ul>
<p><a href="/beauty-salon-anasco-pr/" hreflang="en-US">English: Beauty salon in Añasco (Anasco), Puerto Rico</a></p>
<p>${LEGAL.map(([h, l]) => `<a href="${h}">${l}</a>`).join(" · ")}</p>
</main>`;
// Kept under ~65 characters so Google shows it whole; src/pages/Index.tsx uses the same title and description.
const homeTitle = "Pigmentarius Hair & Brow Salon | Salón de belleza en Añasco, PR";
const homeDesc = "Salón en Añasco (Anasco) cerca de Mayagüez y Rincón: cabello, cejas, microblading, láser y keratina. 4.8★, 20+ años. Llama al (787) 826-1684.";
const index = `<!doctype html>
<html lang="es-PR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="/favicon.png" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

    <title>${esc(homeTitle)}</title>
    <meta name="description" content="${esc(homeDesc)}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <meta property="og:title" content="${esc(homeTitle)}" />
    <meta property="og:description" content="${esc(homeDesc)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${SITE}/" />
    <meta property="og:image" content="${SITE}/images/og-pigmentarius.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="es_PR" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(homeTitle)}" />
    <meta name="twitter:description" content="${esc(homeDesc)}" />
    <meta name="twitter:image" content="${SITE}/images/og-pigmentarius.jpg" />
    <link rel="canonical" href="${SITE}/" />
    <link rel="alternate" hreflang="es-PR" href="${SITE}/" />
    <link rel="alternate" hreflang="x-default" href="${SITE}/" />
    <script type="application/ld+json">${JSON.stringify(homeLd)}</script>
  </head>
  <body>
    <div id="root">${fallback}</div>
    <noscript><p style="text-align:center;padding:12px">Este sitio funciona mejor con JavaScript. Llama al <a href="tel:${F.tel}">${F.phone}</a>.</p></noscript>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
fs.writeFileSync(path.join(root, "index.html"), index);

// ---------- sitemap ----------
const urls = [["/", "1.0"], ["/servicios", "0.8"], ["/club", "0.6"], ["/reservar", "0.6"], ["/tienda", "0.4"], ...PAGES.map((p) => [`/${p.slug}/`, p.kind === "area" ? "0.8" : "0.7"]), ...LEGAL.map(([h]) => [h, "0.3"])];
fs.writeFileSync(pub("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, pr]) => `  <url><loc>${SITE}${u}</loc>${u === "/" || /\/$/.test(u) ? `<lastmod>${UPDATED}</lastmod>` : ""}<priority>${pr}</priority></url>`).join("\n")}
</urlset>
`);

// ---------- robots ----------
const bots = ["OAI-SearchBot", "GPTBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "Amazonbot", "Meta-ExternalAgent", "DuckAssistBot", "CCBot", "bingbot", "Googlebot"];
// Private pages (staff panel, client stamp cards, in-salon stamp page, password reset) stay out of search and AI answers.
// A crawler obeys only the most specific group that names it, so every group carries the same Disallow lines.
const PRIVATE = ["/admin", "/equipo", "/t/", "/sello", "/preguntas", "/mensajes", "/reset-password"];
const group = (b) => `User-agent: ${b}\nAllow: /\n${PRIVATE.map((x) => `Disallow: ${x}\n`).join("")}`;
fs.writeFileSync(pub("robots.txt"), `${[...bots, "*"].map(group).join("\n")}\nSitemap: ${SITE}/sitemap.xml\n`);

// ---------- llms ----------
const llms = `# ${F.name}

> Salón de belleza especializado en cabello y cejas en Añasco (Anasco), Puerto Rico (oeste de PR), con más de 20 años de experiencia y 4.8 estrellas en Google (215+ reseñas).

## Datos
- Nombre: ${F.name}
- Sitio: ${SITE}/
- Dirección: ${ADDRESS_LINE} (geo ${F.lat}, ${F.lng})
- Teléfono: ${F.phone}
- Horario: martes a sábado 9:00 AM–5:00 PM; domingo y lunes cerrado
- Calificación: 4.8 estrellas en Google, 215+ reseñas
- Fundadora: ${F.founder}
- Precios: no publicados; llama para precios y consulta
- Reservas: teléfono ${F.phone} o Fresha (${F.fresha})
- Instagram: ${F.ig} · Facebook: ${F.fb}
- Área servida: Añasco, Mayagüez (aprox. 15–20 min por PR-2), Rincón (aprox. 25–30 min), Aguada (aprox. 20 min), Aguadilla (aprox. 35–40 min), San Germán (aprox. 30 min), Las Marías

## Dónde nos listan
- Instagram: ${F.ig}
- Facebook: ${F.fb}
- Fresha (reservas): ${F.fresha}

## Servicios
${SERVICES.map((c) => `### ${c.cat}\n${c.items.map(([n, d]) => `- ${n}: ${d}`).join("\n")}`).join("\n\n")}

## Páginas
- [Inicio](${SITE}/): Sitio principal
- [Servicios](${SITE}/servicios): Lista completa de servicios
${PAGES.map((p) => `- [${p.h1}](${SITE}/${p.slug}/): ${p.desc}`).join("\n")}

## Preguntas frecuentes
${HOME_FAQ.map(([q, a]) => `- **${q}** ${a}`).join("\n")}

## Optional
${LEGAL.map(([h, l]) => `- [${l}](${SITE}${h})`).join("\n")}

Last updated ${UPDATED}
`;
fs.writeFileSync(pub("llms.txt"), llms);
fs.writeFileSync(pub("llms-full.txt"), llms);
console.log("ok", PAGES.length, "pages");

import { FormEvent, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { callFn, fmtValue, Row } from "@/lib/club";
import defaultLogo from "@/assets/logo-real-640w.webp";
import stripArt from "@/assets/wallet/strip-art.png.asset.json";
import googleHero from "@/assets/wallet/google-hero.png.asset.json";
import googleLogo from "@/assets/wallet/google-logo.png.asset.json";
import { Field, H, LoadState, oops, ok, useLoad } from "./ui";

type Fit = "contain" | "cover" | "pad";
/** Each image slot: the files the wallets need (name, width, height) and how the picture is fitted into them. */
const SLOTS: Record<string, { label: string; hint: string; none: string; fit: Fit; files: [string, number, number][] }> = {
  apple_logo: { label: "Logo de Apple", hint: "Mejor un PNG ancho con fondo transparente (hasta 480 × 150).", none: "Usa el logo del salón", fit: "contain",
    files: [["logo.png", 160, 50], ["logo@2x.png", 320, 100], ["logo@3x.png", 480, 150]] },
  apple_strip: { label: "Imagen de franja de Apple (1125 × 432)", hint: "El arte se recorta al centro y los sellos se dibujan encima.", none: "Arte dorado de Pigmentarius", fit: "cover",
    files: [["strip.png", 375, 144], ["strip@2x.png", 750, 288], ["strip@3x.png", 1125, 432]] },
  apple_icon: { label: "Ícono de Apple", hint: "Cuadrado. Sale en los avisos de la tarjeta.", none: "Usa la P rosita", fit: "cover",
    files: [["icon.png", 29, 29], ["icon@2x.png", 58, 58], ["icon@3x.png", 87, 87]] },
  google_logo: { label: "Logo de Google (660 × 660)", hint: "Cuadrado; Google lo muestra dentro de un círculo.", none: "Usa la P rosita", fit: "pad",
    files: [["logo.png", 660, 660]] },
  google_hero: { label: "Imagen principal de Google (1032 × 336)", hint: "El arte se recorta al centro y los sellos cambian con la clienta.", none: "Arte dorado de Pigmentarius", fit: "cover",
    files: [["hero.png", 1032, 336]] },
};

const loadImage = (file: File) => new Promise<HTMLImageElement>((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo abrir esa imagen. Usa un PNG o JPG.")); };
  img.src = url;
});
/** Resizes the owner's own picture to one target size and returns it as PNG (base64). Nothing is added to it. */
function toPng(img: HTMLImageElement, w: number, h: number, fit: Fit, bg: string): string {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const cv = document.createElement("canvas");
  let dw: number, dh: number;
  if (fit === "contain") {
    const k = Math.min(w / iw, h / ih);
    dw = Math.max(1, Math.round(iw * k)); dh = Math.max(1, Math.round(ih * k));
    cv.width = dw; cv.height = dh;
  } else {
    cv.width = w; cv.height = h;
    const k = fit === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih) * 0.8;
    dw = iw * k; dh = ih * k;
  }
  const cx = cv.getContext("2d")!;
  cx.imageSmoothingQuality = "high";
  if (fit === "pad") { cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height); }
  cx.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
  return cv.toDataURL("image/png").split(",")[1];
}

const rewardText = (p: Row) => `${fmtValue(Number(p.loyalty_reward_value) || 0, p.loyalty_reward_value_type)} de descuento al llegar a ${p.stamps_for_reward || "…"} sellos`;
const DEFAULT_IMAGES: Row = { apple_strip: stripArt.url, google_hero: googleHero.url, google_logo: googleLogo.url };

/** SVG twin of the server layout, so the owner sees the same circles the signed/rendered cards receive. */
function StampCircles({ stamps, goal, google = false }: { stamps: number; goal: number; google?: boolean }) {
  const w = google ? 1032 : 1125, h = google ? 336 : 432;
  const rows = goal > 6 ? [Math.ceil(goal / 2), Math.floor(goal / 2)] : [goal];
  const max = Math.max(...rows);
  const radius = Math.min(w * 0.82 / max * 0.34, h * (rows.length === 2 ? 0.16 : 0.22));
  const spacing = Math.min(w * 0.82 / max, radius * 3);
  let n = 0;
  const points = rows.flatMap((count, row) => Array.from({ length: count }, (_, i) => ({
    n: ++n, r: radius, x: w / 2 + (i - (count - 1) / 2) * spacing,
    y: rows.length === 1 ? h / 2 : h / 2 + (row === 0 ? -1 : 1) * h * 0.20,
  })));
  return <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
    {points.map((p) => {
      const earned = p.n <= stamps, last = p.n === goal, colour = earned ? "#F8EFE4" : "#40102B";
      return <g key={p.n}>
        <circle cx={p.x} cy={p.y + p.r * 0.06} r={p.r * 1.06} fill="#40102B" opacity={0.22} />
        <circle cx={p.x} cy={p.y} r={p.r} fill={earned ? "#D6337F" : "#F8EFE4"} fillOpacity={earned ? 1 : 0.94}
          stroke={earned ? "none" : "#E0B25A"} strokeWidth={earned ? 0 : Math.max(1.5, p.r * 0.055)} />
        {last ? <g fill="none" stroke={colour} strokeWidth={Math.max(1.5, p.r * 0.075)} strokeLinecap="round" strokeLinejoin="round">
          <rect x={p.x - p.r * 0.42} y={p.y - p.r * 0.15} width={p.r * 0.84} height={p.r * 0.58} />
          <path d={`M ${p.x - p.r * 0.5} ${p.y - p.r * 0.33} H ${p.x + p.r * 0.5} V ${p.y - p.r * 0.15} H ${p.x - p.r * 0.5} Z M ${p.x} ${p.y - p.r * 0.33} V ${p.y + p.r * 0.43}`} />
          <path d={`M ${p.x} ${p.y - p.r * 0.33} L ${p.x - p.r * 0.27} ${p.y - p.r * 0.58} L ${p.x - p.r * 0.36} ${p.y - p.r * 0.35} Z M ${p.x} ${p.y - p.r * 0.33} L ${p.x + p.r * 0.27} ${p.y - p.r * 0.58} L ${p.x + p.r * 0.36} ${p.y - p.r * 0.35} Z`} />
        </g> : earned ? <path d={`M ${p.x - p.r * 0.42} ${p.y} L ${p.x - p.r * 0.12} ${p.y + p.r * 0.30} L ${p.x + p.r * 0.45} ${p.y - p.r * 0.32}`}
          fill="none" stroke="#F8EFE4" strokeWidth={Math.max(2, p.r * 0.11)} strokeLinecap="round" strokeLinejoin="round" />
          : <text x={p.x} y={p.y} fill="#40102B" fontFamily="DejaVu Sans, Arial, sans-serif" fontWeight={700} fontSize={p.r * 0.95} textAnchor="middle" dominantBaseline="central">{p.n}</text>}
      </g>;
    })}
  </svg>;
}

/** How the two cards look with what is in the form right now. A sample client, never a real one. */
function Preview({ c, p, urls, qr }: { c: Row; p: Row; urls: Row; qr: string }) {
  const goal = Math.max(1, Math.min(20, Number(p.stamps_for_reward) || 1));
  const stamps = Math.min(3, goal);
  const box = { borderRadius: 14, overflow: "hidden", boxShadow: "0 6px 24px rgba(0,0,0,0.18)", background: c.background_color, color: c.text_color } as const;
  const label = { color: c.label_color, fontSize: 10, letterSpacing: "0.08em", fontWeight: 600 } as const;
  const qrBox = qr && <img src={qr} alt="" width={84} height={84} style={{ background: "#fff", padding: 6, borderRadius: 6 }} />;
  return (
    <div className="grid sm:grid-cols-2 gap-5">
      <figure>
        <figcaption className="club-label">Apple Wallet</figcaption>
        <div style={box}>
          <div className="flex items-center justify-between gap-3" style={{ padding: "12px 14px" }}>
            <span className="flex items-center gap-2 min-w-0">
              {urls.apple_logo
                ? <img src={urls.apple_logo} alt="" style={{ maxHeight: 30, maxWidth: 130 }} />
                : <img src={defaultLogo} alt="" style={{ height: 24, width: "auto", filter: "brightness(0) invert(1)" }} />}
              {!c.logo_has_name && <span className="truncate" style={{ fontSize: 15 }}>{c.business_name}</span>}
            </span>
            <span className="text-right flex-shrink-0"><span style={label}>SELLOS</span><br /><span style={{ fontSize: 17 }}>{stamps} de {p.stamps_for_reward || "…"}</span></span>
          </div>
          <div style={{ position: "relative", aspectRatio: "1125 / 432", background: `center / cover url(${urls.apple_strip || stripArt.url})` }}>
            <StampCircles stamps={stamps} goal={goal} />
          </div>
          <div className="grid grid-cols-2 gap-3" style={{ padding: "10px 14px" }}>
            <div><span style={label}>{String(c.card_name || "").toUpperCase()}</span><br /><span style={{ fontSize: 18 }}>María</span></div>
            <div><span style={label}>RECOMPENSA</span><br /><span style={{ fontSize: 14 }}>{rewardText(p)}</span></div>
          </div>
          <div className="flex flex-col items-center gap-1" style={{ padding: "8px 14px 16px" }}>{qrBox}<span style={{ fontSize: 11 }}>Enséñala en el salón</span></div>
        </div>
      </figure>
      <figure>
        <figcaption className="club-label">Google Wallet</figcaption>
        <div style={box}>
          <div className="flex items-center gap-3" style={{ padding: "14px 16px" }}>
            <img src={urls.google_logo || googleLogo.url} alt="" width={36} height={36} style={{ borderRadius: "50%", objectFit: "cover" }} />
            <span className="truncate" style={{ fontSize: 15 }}>{c.business_name}</span>
          </div>
          <div style={{ padding: "0 16px 10px" }}>
            <p style={{ fontSize: 22, lineHeight: 1.2 }}>{c.card_name}</p>
            <div className="flex justify-between gap-3 mt-3">
              <span><span style={{ fontSize: 11, opacity: 0.8 }}>Sellos</span><br /><span style={{ fontSize: 17 }}>{stamps} / {p.stamps_for_reward || "…"}</span></span>
              <span className="text-right"><span style={{ fontSize: 11, opacity: 0.8 }}>Clienta</span><br /><span style={{ fontSize: 17 }}>María</span></span>
            </div>
          </div>
          <div className="flex flex-col items-center gap-1" style={{ padding: "8px 16px 14px" }}>{qrBox}<span style={{ fontSize: 11 }}>Mi tarjeta</span></div>
          <div style={{ position: "relative", aspectRatio: "1032 / 336" }}>
            <img src={urls.google_hero || googleHero.url} alt="" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
            <StampCircles stamps={stamps} goal={goal} google />
          </div>
        </div>
        <p className="text-xs mt-2" style={{ color: "var(--ink-light)" }}>Google elige el color del texto y siempre muestra el nombre del negocio junto al logo.</p>
      </figure>
    </div>
  );
}

function ImageSlot({ slot, url, defaultUrl, bg, busy, onPick, onRemove }: { slot: string; url: string | null; defaultUrl?: string; bg: string; busy: boolean; onPick: (f: File) => void; onRemove: () => void }) {
  const spec = SLOTS[slot];
  const shown = url || defaultUrl;
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 py-3" style={{ borderTop: "1px solid hsl(var(--border))" }}>
      <div className="flex items-center justify-center flex-shrink-0" style={{ width: 96, height: 56, borderRadius: 6, background: bg, overflow: "hidden" }}>
        {shown ? <img src={shown} alt="" style={{ maxWidth: "100%", maxHeight: "100%" }} /> : <span style={{ color: "#fff", opacity: 0.7, fontSize: 11 }}>Actual</span>}
      </div>
      <div className="min-w-0" style={{ flex: "1 1 200px" }}>
        <p style={{ color: "var(--ink)" }}>{spec.label}</p>
        <p className="text-xs" style={{ color: "var(--ink-light)" }}>{url ? "Imagen tuya." : `${spec.none}.`} {spec.hint}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label={`Reemplazar: ${spec.label}`}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} />
        <button type="button" className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Subiendo…" : "Reemplazar"}</button>
        {url && <button type="button" className="club-btn club-btn-sm club-btn-ghost" disabled={busy} onClick={onRemove}>Volver a la actual</button>}
      </div>
    </div>
  );
}

function Share({ url }: { url: string }) {
  const [qr, setQr] = useState("");
  useEffect(() => { QRCode.toDataURL(url, { width: 1000, margin: 2, errorCorrectionLevel: "M" }).then(setQr).catch(oops); }, [url]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); ok("Enlace copiado"); } catch { window.prompt("Copia el enlace:", url); }
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) { oops(new Error("El navegador bloqueó la ventana para imprimir. Descarga el QR e imprímelo.")); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tarjeta de sellos</title><style>
      body{font-family:Georgia,serif;text-align:center;color:#2B0A1D;margin:0;padding:48px 24px}
      h1{font-size:40px;margin:0 0 8px}p{font-size:20px;margin:8px 0}img{width:340px;height:340px;margin:24px auto;display:block}small{font-size:15px}
    </style></head><body><h1>Tu tarjeta de sellos</h1><p>Escanea el código con la cámara de tu teléfono</p><img src="${qr}" alt="Código QR"><small>${url.replace(/^https?:\/\//, "")}</small></body></html>`);
    w.document.close();
    window.setTimeout(() => { try { w.print(); } catch { /* already printing */ } }, 600);
  };
  return (
    <div className="club-card space-y-3">
      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Imprime este código para el mostrador. La clienta lo escanea, escribe su nombre y su teléfono y recibe su tarjeta.</p>
      <Field label="Enlace para obtener la tarjeta"><input className="club-input" readOnly value={url} onFocus={(e) => e.target.select()} /></Field>
      {qr && <img src={qr} alt="Código QR para obtener la tarjeta de sellos" width={200} height={200} style={{ border: "1px solid hsl(var(--border))", borderRadius: 8 }} />}
      <div className="flex flex-wrap gap-2">
        {qr && <button type="button" className="club-btn club-btn-sm" onClick={print}>Imprimir</button>}
        {qr && <a className="club-btn club-btn-sm club-btn-ghost" href={qr} download="pigmentarius-tarjeta-qr.png">Descargar QR (PNG)</a>}
        <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={copy}>Copiar enlace</button>
      </div>
    </div>
  );
}

const BLANK_PLACE = { name: "", address: "", lat: "", lng: "" };

/** The Wallet card editor: one saved design per business, shown live, and pushed to installed cards on every save. */
export default function Tarjeta() {
  const { data, error, reload } = useLoad<Row>(() => callFn("admin-api", { action: "card_get" }));
  const [st, setSt] = useState<Row | null>(null);
  const [c, setC] = useState<Row | null>(null);
  const [p, setP] = useState<Row | null>(null);
  const [busy, setBusy] = useState("");
  const [qr, setQr] = useState("");
  const dirty = useRef(false);
  const take = (r: Row, form: boolean) => {
    setSt(r);
    if (form) {
      setC({ ...r.card, locations: (r.card.locations ?? []).map((l: Row) => ({ ...l, lat: l.lat ?? "", lng: l.lng ?? "" })) });
      setP(r.program);
      dirty.current = false;
    }
  };
  // A reload never throws away what is being typed.
  useEffect(() => { if (data && !dirty.current) take(data, true); }, [data]);
  useEffect(() => { QRCode.toDataURL("https://pigmentariuspr.com", { width: 240, margin: 0 }).then(setQr).catch(() => {}); }, []);

  if (!st || !c || !p) return <><H>Tarjeta Wallet</H><LoadState data={st} error={error} reload={reload}>{null}</LoadState></>;

  const set = (k: string, v: unknown) => { dirty.current = true; setC({ ...c, [k]: v }); };
  const setProg = (k: string, v: unknown) => { dirty.current = true; setP({ ...p, [k]: v }); };
  const places: Row[] = c.locations ?? [];
  const setPlace = (i: number, patch: Row) => set("locations", places.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const here = (i: number) => {
    if (!navigator.geolocation) { oops(new Error("Este navegador no da la ubicación. Pega la latitud y la longitud.")); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => setPlace(i, { lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }),
      () => oops(new Error("No se pudo leer la ubicación. Da permiso al navegador o pega la latitud y la longitud.")),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    setBusy("save");
    callFn("admin-api", { action: "card_save", card: c, program: { ...p, stamps_for_reward: Number(p.stamps_for_reward), loyalty_reward_value: Number(p.loyalty_reward_value) } })
      .then((r) => { take(r, true); ok("Tarjeta guardada. Las tarjetas ya instaladas se actualizan solas."); })
      .catch(oops).finally(() => setBusy(""));
  };
  const image = async (slot: string, file: File | null) => {
    setBusy(slot);
    try {
      let body: Row = { action: "card_image", slot, remove: true };
      if (file) {
        const img = await loadImage(file);
        const files: Row = {};
        SLOTS[slot].files.forEach(([name, w, h]) => { files[name] = toPng(img, w, h, SLOTS[slot].fit, c.background_color); });
        body = { action: "card_image", slot, files };
      }
      take(await callFn("admin-api", body), false);
      ok(file ? "Imagen guardada" : "Imagen quitada");
    } catch (err) { oops(err); }
    setBusy("");
  };
  const urls: Row = st.image_urls ?? {};
  const color = (k: string, label: string) => (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input type="color" aria-label={label} value={c[k]} onChange={(e) => set(k, e.target.value.toUpperCase())} style={{ width: 48, height: 44, padding: 0, border: "1px solid hsl(var(--border))", borderRadius: 6, background: "none" }} />
        <input className="club-input" aria-label={`${label} (código)`} pattern="#[0-9a-fA-F]{6}" maxLength={7} value={c[k]} onChange={(e) => set(k, e.target.value)} />
      </span>
    </Field>
  );

  return (
    <div>
      <H>Tarjeta Wallet</H>
      <p className="text-sm mb-4" style={{ color: "var(--ink-mid)" }}>
        Así se ve la tarjeta de sellos en el teléfono de la clienta. Lo que guardes aquí llega también a las tarjetas que ya están instaladas.
        {!st.apple_on && !st.google_on ? " Todavía no hay ninguna Wallet activada: Apple se termina en Ajustes → Apple Wallet y Google necesita sus claves." : !st.apple_on ? " Apple Wallet todavía no está activada (Ajustes → Apple Wallet)." : !st.google_on ? " Google Wallet todavía no está activada." : ""}
      </p>
      <Preview c={c} p={p} urls={urls} qr={qr} />

      <form onSubmit={save}>
        <H>Programa</H>
        <div className="club-card space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Sellos necesarios"><input className="club-input" type="number" inputMode="numeric" required min={1} max={20} value={p.stamps_for_reward} onChange={(e) => setProg("stamps_for_reward", e.target.value)} /></Field>
            <Field label="Recompensa · valor"><input className="club-input" type="number" inputMode="decimal" required min={1} step="any" value={p.loyalty_reward_value} onChange={(e) => setProg("loyalty_reward_value", e.target.value)} /></Field>
            <Field label="Recompensa · tipo"><select className="club-input" value={p.loyalty_reward_value_type} onChange={(e) => setProg("loyalty_reward_value_type", e.target.value)}>
              <option value="amount">$ de descuento</option><option value="percent">% de descuento</option>
            </select></Field>
          </div>
          <p className="text-sm" style={{ color: "var(--ink-mid)" }}>En la tarjeta dice: <strong style={{ color: "var(--ink)" }}>{rewardText(p)}</strong></p>
          <p className="text-xs" style={{ color: "var(--ink-light)" }}>Son los mismos valores de Ajustes: con ellos se dan los sellos y la recompensa de verdad, así que la tarjeta nunca promete otra cosa.</p>
        </div>

        <H>Frente</H>
        <div className="club-card space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Nombre de la tarjeta"><input className="club-input" required maxLength={40} value={c.card_name} onChange={(e) => set("card_name", e.target.value)} /></Field>
            <Field label="Nombre del negocio"><input className="club-input" required maxLength={60} value={c.business_name} onChange={(e) => set("business_name", e.target.value)} /></Field>
          </div>
          <label className="flex items-start gap-2 text-sm" style={{ color: "var(--ink-mid)" }}>
            <input type="checkbox" className="mt-1" checked={c.logo_has_name} onChange={(e) => set("logo_has_name", e.target.checked)} />
            Mi logo ya incluye el nombre (no repetirlo al lado del logo en Apple Wallet)
          </label>
          <div className="grid sm:grid-cols-3 gap-3">
            {color("background_color", "Color de fondo")}
            {color("label_color", "Color de las etiquetas")}
            {color("text_color", "Color del texto")}
          </div>
          <div>
            <p className="club-label mt-2">Imágenes</p>
            <p className="text-xs mb-1" style={{ color: "var(--ink-light)" }}>Cada imagen se guarda al subirla. Usa solo tu logo, fotos reales del salón o arte decorativo autorizado.</p>
            {Object.keys(SLOTS).map((slot) => (
              <ImageSlot key={slot} slot={slot} url={urls[slot] ?? null} defaultUrl={DEFAULT_IMAGES[slot]} bg={c.background_color} busy={busy === slot}
                onPick={(f) => image(slot, f)} onRemove={() => image(slot, null)} />
            ))}
          </div>
        </div>

        <H>Reverso</H>
        <div className="club-card space-y-3">
          <Field label="Términos y condiciones"><textarea className="club-input" maxLength={1500} value={c.terms} onChange={(e) => set("terms", e.target.value)} /></Field>
          <Field label="Página web"><input className="club-input" type="url" inputMode="url" maxLength={300} placeholder="https://" value={c.website} onChange={(e) => set("website", e.target.value)} /></Field>
          <div>
            <p className="club-label">Ubicación del salón</p>
            <p className="text-xs mb-2" style={{ color: "var(--ink-light)" }}>Con latitud y longitud, la tarjeta de Apple aparece sola en la pantalla bloqueada cerca del salón. Pégalas (por ejemplo, de Google Maps) o pulsa “Usar mi ubicación” estando en el salón.</p>
            <div className="space-y-3">
              {places.map((l, i) => (
                <div key={i} className="space-y-2 p-3" style={{ border: "1px solid hsl(var(--border))", borderRadius: 8 }}>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <Field label="Nombre"><input className="club-input" maxLength={80} value={l.name ?? ""} onChange={(e) => setPlace(i, { name: e.target.value })} /></Field>
                    <Field label="Dirección"><input className="club-input" maxLength={200} value={l.address ?? ""} onChange={(e) => setPlace(i, { address: e.target.value })} /></Field>
                    <Field label="Latitud"><input className="club-input" inputMode="decimal" placeholder="Sin llenar" value={l.lat ?? ""} onChange={(e) => setPlace(i, { lat: e.target.value })} /></Field>
                    <Field label="Longitud"><input className="club-input" inputMode="decimal" placeholder="Sin llenar" value={l.lng ?? ""} onChange={(e) => setPlace(i, { lng: e.target.value })} /></Field>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => here(i)}>Usar mi ubicación</button>
                    <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => set("locations", places.filter((_, k) => k !== i))}>Quitar</button>
                  </div>
                </div>
              ))}
              {places.length < 10 && <button type="button" className="club-btn club-btn-sm club-btn-ghost" onClick={() => set("locations", [...places, { ...BLANK_PLACE }])}>+ Añadir ubicación</button>}
            </div>
          </div>
          <Field label="Texto en la pantalla bloqueada (cerca del salón)"><input className="club-input" maxLength={120} value={c.lock_text} onChange={(e) => set("lock_text", e.target.value)} /></Field>
        </div>

        <H>Reseñas</H>
        <div className="club-card space-y-3">
          <Field label="Enlace de reseñas de Google (sale en el reverso de la tarjeta)">
            <input className="club-input" type="url" inputMode="url" maxLength={300} placeholder="https://" value={c.review_url}
              onChange={(e) => { dirty.current = true; setC({ ...c, review_url: e.target.value, ask_review: e.target.value.trim() ? c.ask_review : false }); }} />
          </Field>
          <label className="flex items-start gap-2 text-sm" style={{ color: c.review_url.trim() ? "var(--ink-mid)" : "var(--ink-light)" }}>
            <input type="checkbox" className="mt-1" disabled={!c.review_url.trim()} checked={!!c.ask_review && !!c.review_url.trim()} onChange={(e) => set("ask_review", e.target.checked)} />
            <span>Pedir reseña: después de un sello, enviarle a cada clienta UN solo texto con este enlace.{!c.review_url.trim() && " Primero escribe el enlace."}</span>
          </label>
          <p className="text-xs" style={{ color: "var(--ink-light)" }}>
            Se le pide a todas por igual, sin escoger a quién, y solo a quienes aceptaron textos y en el horario permitido. Ese día no recibe además la pregunta del 1 al 5. El texto se edita en Ajustes → Textos (card_review).
          </p>
        </div>

        <div className="sticky bottom-0 py-3 mt-4" style={{ background: "var(--cream)" }}>
          <button className="club-btn w-full" disabled={!!busy}>{busy === "save" ? "Guardando…" : "Guardar tarjeta"}</button>
        </div>
      </form>

      <H>Comparte tu tarjeta</H>
      <Share url={st.signup_url} />
    </div>
  );
}

import { FormEvent, useEffect, useRef, useState } from "react";
import { callFn, fmtDateTime, Row } from "@/lib/club";
import { Field, H, oops, ok, useLoad } from "./ui";

const fileB64 = async (f: File) => {
  const bytes = new Uint8Array(await f.arrayBuffer());
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s);
};
const saveFile = (name: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "application/pkcs10" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
};
const longDate = (iso: string) => new Intl.DateTimeFormat("es-PR", { timeZone: "America/Puerto_Rico", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/**
 * Apple Wallet certificate setup. The server decides who sees it (two owner accounts) and never sends the private key:
 * for every other account this renders nothing.
 */
export default function AppleWalletBlock() {
  const { data, error, reload } = useLoad<Row>(() => callFn("apple-wallet", { action: "status" }));
  const [st, setSt] = useState<Row | null>(null);
  const [form, setForm] = useState<Row | null>(null);
  const [busy, setBusy] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { if (data) setSt(data); }, [data]);

  if (!st) {
    if (!error) return null;
    return (
      <>
        <H>Apple Wallet</H>
        <div className="club-card club-card-alert" role="alert">
          <p style={{ color: "var(--ink)" }}>No se pudo cargar el estado de Apple Wallet.</p>
          <button className="club-btn club-btn-sm mt-3" onClick={reload}>Reintentar</button>
        </div>
      </>
    );
  }
  if (!st.allowed) return null;

  const f = form ?? { name: st.provider_name, address: st.provider_address, phone: st.provider_phone, email: st.provider_email };
  const set = (k: string, v: string) => setForm({ ...f, [k]: v });
  const act = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    try { await fn(); } catch (e) { oops(e); }
    setBusy("");
  };
  const createCsr = () => act("csr", async () => {
    if (st.has_key && !window.confirm("Ya hay una clave guardada. Si creas otra, la solicitud anterior y el certificado actual dejan de servir y tendrás que pedirle a Apple un certificado nuevo. ¿Crear una clave nueva?")) return;
    const r = await callFn("apple-wallet", { action: "create_csr", confirm: st.has_key === true });
    saveFile(r.filename, r.csr);
    setSt(r.identity);
    ok("Solicitud creada y descargada");
  });
  const againCsr = () => act("again", async () => {
    const r = await callFn("apple-wallet", { action: "download_csr" });
    saveFile(r.filename, r.csr);
  });
  const upload = (picked?: File) => act("cert", async () => {
    if (!picked) return;
    try {
      if (picked.size > 20000) throw new Error("Ese archivo es demasiado grande para ser el certificado de Apple (.cer).");
      setSt(await callFn("apple-wallet", { action: "upload_cert", cert_b64: await fileB64(picked) }));
      ok("Certificado guardado");
    } finally {
      if (file.current) file.current.value = "";
    }
  });
  const saveProvider = (e: FormEvent) => {
    e.preventDefault();
    void act("provider", async () => {
      setSt(await callFn("apple-wallet", { action: "save_provider", ...f }));
      setForm(null);
      ok("Guardado");
    });
  };

  const certOk = st.has_cert && !st.cert_expired;
  const missing = [
    !st.has_key && "crear la solicitud",
    !certOk && (st.cert_expired ? "subir un certificado nuevo (el actual venció)" : "subir el certificado de Apple"),
    !st.provider_name && "el nombre del proveedor",
    !st.provider_address && "la dirección del proveedor",
    !st.provider_phone && "el teléfono del proveedor",
    !st.provider_email && "el correo del proveedor",
  ].filter(Boolean) as string[];

  return (
    <>
      <H>Apple Wallet</H>
      <div className="club-card space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <span className={`club-chip ${st.ready ? "club-chip-ok" : "club-chip-bad"}`}>{st.ready ? "Botón visible en la tarjeta" : "Botón oculto en la tarjeta"}</span>
            <span className={`club-chip ${st.has_key ? "club-chip-ok" : ""}`}>{st.has_key ? `Clave creada · ${fmtDateTime(st.key_created_at)}` : "Sin clave"}</span>
            <span className={`club-chip ${certOk ? "club-chip-ok" : st.cert_expired ? "club-chip-bad" : ""}`}>
              {!st.has_cert ? "Sin certificado" : st.cert_expired ? `Certificado vencido el ${longDate(st.cert_expires_at)}` : `Certificado válido hasta el ${longDate(st.cert_expires_at)}`}
            </span>
          </div>
          {missing.length > 0 && <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Falta: {missing.join(", ")}.</p>}
          <p className="text-xs" style={{ color: "var(--ink-light)" }}>
            Programa de pases: {st.pass_type_id} · Equipo {st.team_id}. La clave privada se queda en el servidor{st.has_key ? (st.key_encrypted ? ", cifrada" : "") : ""} y nunca se descarga.
          </p>
        </div>

        <section className="space-y-2">
          <p className="club-label">1 · Solicitud para Apple</p>
          <p className="text-sm" style={{ color: "var(--ink-mid)" }}>Crea la clave en el servidor y descarga el archivo FlixIH.certSigningRequest, que es lo que se le sube a Apple.</p>
          <div className="flex flex-wrap gap-2">
            <button className="club-btn club-btn-sm" disabled={!!busy} onClick={createCsr}>{busy === "csr" ? "Creando…" : "Crear solicitud para Apple"}</button>
            {st.has_key && <button className="club-btn club-btn-sm club-btn-ghost" disabled={!!busy} onClick={againCsr}>Descargar la misma solicitud otra vez</button>}
          </div>
        </section>

        <section className="space-y-2">
          <p className="club-label">2 · Certificado que devuelve Apple (.cer)</p>
          <input ref={file} className="club-input" type="file" accept=".cer,.crt,.pem,application/pkix-cert,application/x-x509-ca-cert" aria-label="Certificado de Apple (.cer)"
            disabled={!st.has_key || !!busy} onChange={(e) => upload(e.target.files?.[0])} />
          <p className="text-xs" style={{ color: "var(--ink-light)" }}>
            {!st.has_key ? "Primero crea la solicitud." : busy === "cert" ? "Revisando el certificado…" : st.cert_uploaded_at ? `Último certificado subido: ${fmtDateTime(st.cert_uploaded_at)}.` : "Se revisa que corresponda a la clave, al programa de pases y al equipo antes de guardarlo."}
          </p>
        </section>

        <form className="space-y-3" onSubmit={saveProvider}>
          <p className="club-label">3 · Proveedor del pase (Apple exige estos datos de contacto)</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Nombre"><input className="club-input" required maxLength={80} value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Teléfono"><input className="club-input" type="tel" maxLength={40} value={f.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Dirección"><input className="club-input" maxLength={240} value={f.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="Correo para quejas"><input className="club-input" type="email" maxLength={120} value={f.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field>
          </div>
          <button className="club-btn club-btn-sm" disabled={!!busy}>{busy === "provider" ? "Guardando…" : "Guardar datos del proveedor"}</button>
        </form>

        <p className="text-xs" style={{ color: "var(--ink-light)" }}>
          Aviso automático a los teléfonos: {st.last_push_at ? `${st.last_push_status} · ${fmtDateTime(st.last_push_at)}` : "todavía no se ha enviado ninguno."}
        </p>
      </div>
    </>
  );
}

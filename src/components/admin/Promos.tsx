import { FormEvent, useState } from "react";
import { addDays, CATEGORIES, db, fmtValue, q, Row, todayPR } from "@/lib/club";
import { promoDays, promoText } from "@/lib/promo";
import { Empty, Field, H, LoadState, oops, ok, useLoad } from "./ui";

const DAYS: [number, string][] = [[2, "Martes"], [3, "Miércoles"], [4, "Jueves"], [5, "Viernes"], [6, "Sábado"]];
const blank = (): Row => ({ code: "", title: "", value: 10, value_type: "amount", days: [2], service_ids: [], starts_on: todayPR(), ends_on: addDays(todayPR(), 30), once_per_client: true, active: true });
const shortDay = (d: string) => new Intl.DateTimeFormat("es-PR", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00Z`));

/** Promotions with a code the client uses on /reservar or says at the salon. Owners only. */
export default function Promos() {
  const { data, error, reload } = useLoad(async () => {
    const [promos, services, used] = await Promise.all([
      q(db.from("promos").select("*").order("created_at", { ascending: false })),
      q(db.from("services").select("id, name_es, category").eq("active", true).order("sort_order")),
      q(db.from("appointments").select("promo_id, status").not("promo_id", "is", null).limit(5000)),
    ]);
    return { promos, services, used };
  });
  const [f, setF] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }));
  const flip = (k: string, v: unknown) => set(k, f?.[k].includes(v) ? f[k].filter((x: unknown) => x !== v) : [...(f?.[k] ?? []), v]);
  const names = (p: Row) => (p.service_ids?.length ? (data?.services ?? []).filter((s: Row) => p.service_ids.includes(s.id)).map((s: Row) => s.name_es) : []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f) return;
    setBusy(true);
    try {
      const row = { code: f.code, title: f.title.trim(), value: Number(f.value), value_type: f.value_type, days: f.days, service_ids: f.service_ids, starts_on: f.starts_on || null, ends_on: f.ends_on || null, once_per_client: f.once_per_client, active: f.active };
      await q(f.id ? db.from("promos").update(row).eq("id", f.id) : db.from("promos").insert(row));
      ok("Promoción guardada");
      setF(null);
      reload();
    } catch (err) {
      oops((err as Error).message.includes("promos_code_key") ? new Error("Ya hay una promoción con ese código. Escoge otro.") : err);
    } finally { setBusy(false); }
  };
  const turn = async (p: Row) => {
    try { await q(db.from("promos").update({ active: !p.active }).eq("id", p.id)); reload(); } catch (e) { oops(e); }
  };
  const copy = async (text: string, msg: string) => {
    try { await navigator.clipboard.writeText(text); ok(msg); } catch { window.prompt("Copia:", text); }
  };

  return (
    <div>
      <H right={!f && <button className="club-btn club-btn-sm" onClick={() => setF(blank())}>+ Promoción</button>}>Promociones</H>
      {!f && <p className="text-sm mb-4" style={{ color: "var(--ink-mid)" }}>Un código que la clienta pone al reservar en la página, o dice en el salón si llega sin cita. El descuento se aplica al cobrar.</p>}
      {f && (
        <form onSubmit={submit} className="club-card space-y-4 mb-6">
          <Field label="¿Qué es la oferta?"><input className="club-input" required maxLength={120} placeholder="Ejemplo: Martes de keratina" value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Descuento"><input className="club-input" required type="number" inputMode="decimal" min={1} max={f.value_type === "percent" ? 100 : 1500} value={f.value} onChange={(e) => set("value", e.target.value)} /></Field>
            <Field label="Tipo"><select className="club-input" value={f.value_type} onChange={(e) => set("value_type", e.target.value)}><option value="amount">$ menos</option><option value="percent">% menos</option></select></Field>
          </div>
          <Field label="Código"><input className="club-input" required minLength={3} maxLength={16} autoCapitalize="characters" autoCorrect="off" placeholder="MARTES10" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></Field>
          <div role="group" aria-label="Días">
            <span className="club-label">¿Qué días sirve?</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(([n, l]) => <button key={n} type="button" aria-pressed={f.days.includes(n)} className={`club-chip ${f.days.includes(n) ? "club-chip-ok" : ""}`} style={{ minHeight: 44 }} onClick={() => flip("days", n)}>{l}</button>)}
            </div>
            <p className="text-xs mt-2" style={{ color: "var(--ink-light)" }}>{f.days.length ? `Solo los ${promoDays(f.days)}.` : "Ninguno marcado: sirve cualquier día."}</p>
          </div>
          <div role="group" aria-label="Servicios">
            <span className="club-label">¿Para qué servicios?</span>
            <p className="text-xs mb-2" style={{ color: "var(--ink-light)" }}>{f.service_ids.length ? `${f.service_ids.length} escogidos.` : "Ninguno marcado: sirve para todos."}</p>
            <div className="max-h-72 overflow-y-auto space-y-3">
              {Object.entries(CATEGORIES).map(([cat, label]) => {
                const rows = (data?.services ?? []).filter((s: Row) => s.category === cat);
                return rows.length > 0 && (
                  <div key={cat}>
                    <p className="text-sm mb-1" style={{ color: "var(--ink-mid)" }}>{label}</p>
                    <div className="flex flex-wrap gap-2">{rows.map((s: Row) => <button key={s.id} type="button" aria-pressed={f.service_ids.includes(s.id)} className={`club-chip ${f.service_ids.includes(s.id) ? "club-chip-ok" : ""}`} style={{ minHeight: 40 }} onClick={() => flip("service_ids", s.id)}>{s.name_es}</button>)}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Empieza"><input className="club-input" type="date" value={f.starts_on ?? ""} onChange={(e) => set("starts_on", e.target.value)} /></Field>
            <Field label="Termina"><input className="club-input" type="date" min={f.starts_on || undefined} value={f.ends_on ?? ""} onChange={(e) => set("ends_on", e.target.value)} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm" style={{ color: "var(--ink)" }}><input type="checkbox" className="w-5 h-5" checked={f.once_per_client} onChange={(e) => set("once_per_client", e.target.checked)} /> Cada clienta la usa una sola vez</label>
          <div className="flex gap-2"><button className="club-btn" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</button><button type="button" className="club-btn club-btn-ghost" onClick={() => setF(null)}>Cerrar</button></div>
        </form>
      )}
      <LoadState data={data} error={error} reload={reload}>
        {data?.promos.length === 0 && !f ? <Empty>Todavía no hay promociones.</Empty> : (
          <div className="space-y-3">
            {data?.promos.map((p: Row) => {
              const uses = data.used.filter((a: Row) => a.promo_id === p.id && !["cancelled", "no_show"].includes(a.status));
              const over = p.ends_on && p.ends_on < todayPR();
              const text = promoText(p, names(p));
              return (
                <div key={p.id} className="club-card space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-serif text-xl" style={{ color: "var(--ink)" }}>{p.title}</p>
                    <span className={`club-chip ${p.active && !over ? "club-chip-ok" : ""}`}>{over ? "Terminó" : p.active ? "Activa" : "Apagada"}</span>
                  </div>
                  <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
                    <strong style={{ color: "var(--ink)" }}>{p.code}</strong> · {fmtValue(p.value, p.value_type)} menos · {names(p).join(", ") || "todos los servicios"} · {p.days.length ? promoDays(p.days) : "cualquier día"}{p.ends_on ? ` · hasta el ${shortDay(p.ends_on)}` : ""}
                  </p>
                  <p className="text-sm" style={{ color: "var(--ink-mid)" }}>{uses.length} {uses.length === 1 ? "cita" : "citas"} con este código · {uses.filter((a: Row) => a.status === "completed").length} ya vinieron</p>
                  <p className="text-sm" style={{ padding: 12, borderRadius: 12, background: "var(--cream-alt)", color: "var(--ink)" }}>{text}</p>
                  <div className="flex flex-wrap gap-2">
                    <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => copy(text, "Mensaje copiado")}>Copiar mensaje</button>
                    <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => copy(`https://pigmentariuspr.com/reservar?codigo=${p.code}`, "Enlace copiado")}>Copiar enlace</button>
                    <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => setF({ ...p })}>Editar</button>
                    <button className="club-btn club-btn-sm club-btn-ghost" onClick={() => turn(p)}>{p.active ? "Apagar" : "Prender"}</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </LoadState>
    </div>
  );
}

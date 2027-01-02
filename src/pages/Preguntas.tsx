import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { withQuery } from "@/lib/query";
import { usePageMeta } from "@/hooks/usePageMeta";
import { callFn, CATEGORIES, Row } from "@/lib/club";
import { Answers, answeredIds, DAYS, DURATIONS, Q, SECTIONS, withPrefill } from "@/lib/intake";
import { MENSAJES } from "@/lib/intake-mensajes";
import "./preguntas.css";

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" className="pq-chip" aria-pressed={on} onClick={onClick}>{children}</button>
);
const obj = (v: unknown): Row => (v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {});

function Hours({ value, onChange }: { value: unknown; onChange: (v: Row) => void }) {
  const v = obj(value);
  const put = (k: string, patch: Row | null) => {
    const n = { ...v };
    if (patch) n[k] = { ...(n[k] ?? { from: "09:00", to: "17:00" }), ...patch }; else delete n[k];
    onChange(n);
  };
  return (
    <div>
      {DAYS.map(([k, name]) => (
        <div key={k} className="pq-day">
          <Chip on={!!v[k]} onClick={() => put(k, v[k] ? null : {})}>{name}</Chip>
          {v[k] && (
            <span className="pq-times">
              <input type="time" className="club-input" aria-label={`${name}: desde`} value={v[k].from ?? ""} onChange={(e) => put(k, { from: e.target.value })} />
              a
              <input type="time" className="club-input" aria-label={`${name}: hasta`} value={v[k].to ?? ""} onChange={(e) => put(k, { to: e.target.value })} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function People({ q, value, onChange }: { q: Q; value: unknown; onChange: (v: Row[]) => void }) {
  const list: Row[] = Array.isArray(value) ? value : [];
  return (
    <div>
      {list.map((p, i) => (
        <div key={i} className="pq-box">
          {(q.fields ?? []).map((f) => (
            <Question key={f.id} q={f} value={p[f.id]} services={[]} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, [f.id]: v } : x)))} />
          ))}
          <button type="button" className="pq-link mt-2" onClick={() => onChange(list.filter((_, j) => j !== i))}>Quitar a esta persona</button>
        </div>
      ))}
      <button type="button" className="club-btn club-btn-ghost w-full mt-3" onClick={() => onChange([...list, {}])}>{q.add ?? "+ Añadir"}</button>
    </div>
  );
}

function Services({ value, services, onChange }: { value: unknown; services: Row[]; onChange: (v: Row) => void }) {
  const v = obj(value);
  const put = (s: Row, k: string, x: string) => {
    const cur = v[s.id] ?? {};
    onChange({ ...v, [s.id]: { ...cur, name: s.name_es, [k]: cur[k] === x ? "" : x } });
  };
  const type = (s: Row, k: string, x: string) => onChange({ ...v, [s.id]: { ...(v[s.id] ?? {}), name: s.name_es, [k]: x } });
  if (!services.length) return <p className="pq-hint">No hay servicios guardados todavía.</p>;
  let cat = "";
  return (
    <div>
      {services.map((s) => {
        const a = v[s.id] ?? {};
        const head = s.category !== cat ? <p className="pq-cat">{CATEGORIES[s.category] ?? s.category}</p> : null;
        cat = s.category;
        return (
          <div key={s.id}>
            {head}
            <div className="pq-box">
              <p className="pq-q-label">{s.name_es}</p>
              <p className="pq-small">¿Lo ofrecen?</p>
              <div className="pq-chips">{["Sí", "No"].map((o) => <Chip key={o} on={a.offer === o} onClick={() => put(s, "offer", o)}>{o}</Chip>)}</div>
              {a.offer !== "No" && (
                <>
                  <p className="pq-small">¿Cuánto dura?</p>
                  <div className="pq-chips">{DURATIONS.map((o) => <Chip key={o} on={a.duration === o} onClick={() => put(s, "duration", o)}>{o}</Chip>)}</div>
                  <p className="pq-small">Precio (opcional)</p>
                  <div className="pq-chips">
                    {["Desde", "Fijo"].map((o) => <Chip key={o} on={a.price_type === o} onClick={() => put(s, "price_type", o)}>{o}</Chip>)}
                  </div>
                  <input className="club-input" inputMode="decimal" maxLength={20} placeholder="$" aria-label={`Precio de ${s.name_es}`} value={a.price ?? ""} onChange={(e) => type(s, "price", e.target.value)} />
                  <p className="pq-small">¿Requiere depósito?</p>
                  <div className="pq-chips">{["Sí", "No"].map((o) => <Chip key={o} on={a.deposit === o} onClick={() => put(s, "deposit", o)}>{o}</Chip>)}</div>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Question({ q, value, onChange, services }: { q: Q; value: unknown; onChange: (v: unknown) => void; services: Row[] }) {
  const text = typeof value === "string" ? value : "";
  const many: string[] = Array.isArray(value) ? value : [];
  return (
    <div className="pq-q">
      <p className="pq-q-label">{q.label}</p>
      {q.hint && <p className="pq-hint">{q.hint}</p>}
      {q.sms?.map((m) => <p key={m} className="pq-sms">{m}</p>)}
      {(q.rec || q.why) && <p className="pq-tip">{q.rec && <strong>Te recomiendo: {q.rec}. </strong>}{q.why}</p>}
      {(q.type === "text" || q.type === "tel" || q.type === "email") && (
        <input className="club-input" type={q.type} inputMode={q.type === "tel" ? "tel" : q.type === "email" ? "email" : undefined} autoComplete="off"
          maxLength={200} aria-label={q.label} placeholder={q.placeholder} value={text} onChange={(e) => onChange(e.target.value)} />
      )}
      {q.type === "long" && <textarea className="club-input" maxLength={1500} aria-label={q.label} placeholder={q.placeholder} value={text} onChange={(e) => onChange(e.target.value)} />}
      {q.type === "one" && (
        <>
          <div className="pq-chips" role="group" aria-label={q.label}>
            {q.options?.map((o) => <Chip key={o} on={text === o} onClick={() => onChange(text === o ? "" : o)}>{o}</Chip>)}
          </div>
          {q.other && (
            <input className="club-input" maxLength={200} aria-label={`${q.label} Otra respuesta`} placeholder="Otra respuesta"
              value={q.options?.includes(text) ? "" : text} onChange={(e) => onChange(e.target.value)} />
          )}
        </>
      )}
      {q.type === "many" && (
        <div className="pq-chips" role="group" aria-label={q.label}>
          {q.options?.map((o) => <Chip key={o} on={many.includes(o)} onClick={() => onChange(many.includes(o) ? many.filter((x) => x !== o) : [...many, o])}>{o}</Chip>)}
        </div>
      )}
      {q.type === "hours" && <Hours value={value} onChange={onChange} />}
      {q.type === "people" && <People q={q} value={value} onChange={onChange} />}
      {q.type === "services" && <Services value={value} services={services} onChange={onChange} />}
    </div>
  );
}

const Shell = ({ children, title = "Preguntas para la dueña" }: { children: React.ReactNode; title?: string }) => (
  <main id="main" className="pq"><div className="pq-wrap">
    <p className="kicker" style={{ color: "var(--ink-mid)" }}>Pigmentarius · {title}</p>
    {children}
  </div></main>
);

const Preguntas = () => {
  // /mensajes is the second questionnaire: texts, stamp card and discounts. Same private link key, same saved answers.
  const msg = useLocation().pathname.startsWith("/mensajes");
  usePageMeta(msg ? "Mensajes y descuentos | Pigmentarius" : "Preguntas | Pigmentarius", "Formulario privado del salón.", msg ? "/mensajes" : "/preguntas", { noindex: true });
  const [sp, setSp] = useSearchParams();
  const k = sp.get("k") ?? "";
  const { data, error, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["intake", k],
    queryFn: () => callFn("club-public", { action: "intake_get", k }),
    enabled: k.length >= 20, retry: false, refetchOnWindowFocus: false, staleTime: Infinity,
  });
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { if (data && !answers) setAnswers(msg ? ((data.answers as Answers) ?? {}) : withPrefill((data.answers as Answers) ?? {})); }, [data, answers, msg]);
  // Questions answered on an earlier visit are skipped, so she only sees what is still missing.
  const sections = useMemo(() => {
    if (msg) return MENSAJES;
    const done = answeredIds(((data?.answers as Answers) ?? {}));
    const left = SECTIONS.map((s) => ({ ...s, questions: s.questions.filter((q) => !done.has(q.id)) })).filter((s) => s.questions.length);
    return left.length ? left : SECTIONS;
  }, [data, msg]);
  const save = useMutation({ mutationFn: (submit: boolean) => callFn("club-public", { action: "intake_save", k, answers: { ...(answers ?? {}), ...(msg && submit ? { m_enviado: new Date().toISOString() } : {}) }, submit }) });

  const total = sections.length;
  const step = Math.min(total - 1, Math.max(0, (Number(sp.get("p")) || 1) - 1));
  const sec = sections[step];

  if (k.length < 20 || (error && (error as Error).message === "bad_key")) {
    return <Shell><h1 className="display mt-4" style={{ fontSize: "2.4rem" }}>Enlace <em>no válido</em></h1>
      <p className="mt-4" style={{ color: "var(--ink-mid)" }}>Este enlace no abre el formulario. Pide de nuevo el enlace completo y ábrelo tal como te llegó.</p></Shell>;
  }
  if (isLoading || (!answers && !error)) return <Shell><p className="mt-8" role="status" style={{ color: "var(--ink-light)" }}>Cargando…</p></Shell>;
  if (!answers) {
    return <Shell><p className="mt-8" role="alert">No se pudo cargar el formulario. Revisa tu conexión a internet.</p>
      <button className="club-btn mt-4" disabled={isFetching} onClick={() => refetch()}>Intentar de nuevo</button></Shell>;
  }
  if (done) {
    return <Shell><h1 className="display mt-4" style={{ fontSize: "2.6rem" }}>¡Gracias! <em>Recibido</em></h1>
      <p className="mt-4" style={{ color: "var(--ink-mid)" }}>Tus respuestas quedaron guardadas. Si quieres cambiar algo, abre este mismo enlace otra vez: todo estará como lo dejaste.</p>
      <button className="club-btn club-btn-ghost mt-6" onClick={() => setDone(false)}>Revisar mis respuestas</button></Shell>;
  }

  // Every move saves the section first, so nothing is lost if she closes the page.
  const go = async (n: number) => {
    try {
      await save.mutateAsync(false);
      setSp((p) => { const x = new URLSearchParams(p); x.set("p", String(n + 1)); return x; });
      window.scrollTo(0, 0);
    } catch { /* the error line below offers to try again */ }
  };
  const send = async () => {
    try { await save.mutateAsync(true); setDone(true); window.scrollTo(0, 0); } catch { /* shown below */ }
  };

  return (
    <Shell title={msg ? "Mensajes y descuentos" : undefined}>
      <p className="pq-step mt-4" aria-live="polite">Parte {step + 1} de {total}</p>
      <div className="pq-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step + 1} aria-label="Progreso"><span style={{ width: `${((step + 1) / total) * 100}%` }} /></div>
      <h1 className="display" style={{ fontSize: "2.4rem" }}>{sec.title}</h1>
      <p className="mt-2" style={{ color: "var(--ink-mid)" }}>{sec.intro} Todas las preguntas son opcionales: salta la que quieras.</p>
      {step === 0 && (msg ? answers.m_enviado : data?.submitted_at) && <p className="pq-hint mt-3">Ya enviaste este formulario. Puedes cambiar lo que quieras y enviarlo otra vez.</p>}

      {sec.learn?.map((l) => (
        <section key={l.title} className="pq-learn"><h2>{l.title}</h2><p>{l.body}</p></section>
      ))}
      {sec.questions.filter((q) => !q.show || q.show(answers)).map((q) => (
        <Question key={q.id} q={q} value={answers[q.id]} services={(data?.services as Row[]) ?? []} onChange={(v) => setAnswers((a) => ({ ...(a ?? {}), [q.id]: v }))} />
      ))}

      <div className="pq-foot">
        {save.isError && <p role="alert" className="text-sm text-center mb-2" style={{ color: "hsl(0 60% 40%)" }}>No se pudo guardar. Revisa tu conexión y toca el botón otra vez.</p>}
        <div>
          {step > 0 && <button type="button" className="club-btn club-btn-ghost" disabled={save.isPending} onClick={() => go(step - 1)}>Atrás</button>}
          {step < total - 1
            ? <button type="button" className="club-btn flex-1" disabled={save.isPending} onClick={() => go(step + 1)}>{save.isPending ? "Guardando…" : "Siguiente"}</button>
            : <button type="button" className="club-btn flex-1" disabled={save.isPending} onClick={send}>{save.isPending ? "Enviando…" : "Enviar"}</button>}
        </div>
      </div>
    </Shell>
  );
};

export default withQuery(Preguntas);

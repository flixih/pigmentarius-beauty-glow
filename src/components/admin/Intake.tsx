import { db, fmtDateTime, q, Row } from "@/lib/club";
import { answerLines, SECTIONS } from "@/lib/intake";
import { MENSAJES } from "@/lib/intake-mensajes";
import { Empty, LoadState, ok, useLoad } from "./ui";

/** The owner questionnaire: its private link and the latest answers, readable. */
export default function IntakeBlock({ token }: { token: string }) {
  const url = `https://pigmentariuspr.com/preguntas?k=${token}`;
  const { data, error, reload } = useLoad<Row[]>(() => q(db.from("onboarding_answers").select("*").order("updated_at", { ascending: false }).limit(1)));
  const row = data?.[0];
  const copy = async (link: string) => {
    try { await navigator.clipboard.writeText(link); ok("Enlace copiado"); } catch { window.prompt("Copia el enlace:", link); }
  };
  return (
    <div className="space-y-3">
      <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
        Un formulario privado con las preguntas del salón. Quien tenga el enlace puede llenarlo; las respuestas solo se ven aquí y no cambian ningún ajuste.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="club-btn club-btn-sm" onClick={() => copy(url)}>Copiar link del formulario del salón</button>
        <button className="club-btn club-btn-sm" onClick={() => copy(`https://pigmentariuspr.com/mensajes?k=${token}`)}>Copiar link de mensajes y descuentos</button>
        <button className="club-btn club-btn-sm club-btn-ghost" onClick={reload}>Actualizar respuestas</button>
      </div>
      <LoadState data={data} error={error} reload={reload}>
        {!row ? <Empty>Todavía nadie ha llenado el formulario.</Empty> : (
          <div className="club-card space-y-5">
            <p className="text-sm" style={{ color: "var(--ink-mid)" }}>
              {row.submitted_at ? `Enviado el ${fmtDateTime(row.submitted_at)}.` : "Empezado, todavía sin enviar."} Último cambio: {fmtDateTime(row.updated_at)}.
            </p>
            {[...SECTIONS, ...MENSAJES].map((sec) => {
              const items = sec.questions.map((x) => ({ x, lines: answerLines(x, row.answers?.[x.id]) })).filter((i) => i.lines.length > 0);
              return (
                <section key={sec.key}>
                  <h3 className="font-serif text-xl mb-2" style={{ color: "var(--ink)" }}>{sec.title}</h3>
                  {items.length === 0 ? <p className="text-sm" style={{ color: "var(--ink-light)" }}>Sin respuestas.</p> : (
                    <dl className="space-y-3">
                      {items.map(({ x, lines }) => (
                        <div key={x.id}>
                          <dt className="text-sm" style={{ color: "var(--ink-mid)" }}>{x.label}</dt>
                          {lines.map((l, i) => <dd key={i} className="break-words" style={{ color: "var(--ink)" }}>{l}</dd>)}
                        </div>
                      ))}
                    </dl>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </LoadState>
    </div>
  );
}

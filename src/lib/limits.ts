// The owner's own limits for a day (her answers in the questionnaire, December 2026), so the calendar warns
// before it fills a day past what she does, like four brows at four in the afternoon.
import { prDate, Row, toLocalInput } from "./club";

const BROWS = new Set([
  "f3e59847-1389-5dbe-a81c-33cf6b3eb1cc", // Cejas Permanentes
  "9de6c725-cdd4-44e9-8112-bfe84b15a555", // Microblading
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c03", // Retoque de Cejas
]);
const LINER = new Set(["73bd26c7-f095-4f0d-909d-a253f3a62e82"]); // Delineado Permanente
const HIGHLIGHTS = new Set(["281c4626-911b-4d2f-be7a-89be561c83c7", "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c01"]); // Highlights, Balayage

export const LIMITS = {
  browsPerDay: 2, // "Dos cejas y una línea de ojos"
  linerPerDay: 1,
  pmuDays: [2, 3, 4, 5, 6], // martes a sábado
  pmuLatestStart: 13 * 60, // "la última cejas permanentes … desde la 1:00pm"
  breakAfterPmu: 15, // minutos
  highlightsPerDay: (dow: number) => (dow === 5 || dow === 6 ? 2 : 1), // uno diario; viernes y sábado dos
};

const OFF = ["cancelled", "no_show"];
const minOf = (iso: string) => { const t = toLocalInput(iso); return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); };
const dowOf = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const pmu = (id?: string | null) => !!id && (BROWS.has(id) || LINER.has(id));

/** Plain-language warnings for putting this appointment on this day; empty when it fits her rules. */
export function dayWarnings(
  a: { id?: string; service_id?: string | null; staff_id?: string | null; start_at: string; end_at: string },
  day: Row[],
): string[] {
  const out: string[] = [];
  const date = prDate(a.start_at);
  const others = day.filter((x) => x.id !== a.id && x.start_at && !OFF.includes(x.status) && prDate(x.start_at) === date);
  const count = (set: Set<string>) => others.filter((x) => set.has(x.service_id)).length;
  const s = minOf(a.start_at);
  const e = minOf(a.end_at);
  const sid = a.service_id ?? "";
  if (BROWS.has(sid) && count(BROWS) >= LIMITS.browsPerDay) out.push(`Ese día ya hay ${count(BROWS)} cejas (el máximo es ${LIMITS.browsPerDay}).`);
  if (LINER.has(sid) && count(LINER) >= LIMITS.linerPerDay) out.push("Ese día ya hay una línea de ojos (el máximo es 1).");
  if (pmu(sid) && !LIMITS.pmuDays.includes(dowOf(date))) out.push("Las cejas y la línea de ojos se hacen de martes a sábado.");
  if (BROWS.has(sid) && s > LIMITS.pmuLatestStart) out.push("Las cejas permanentes se empiezan hasta la 1:00 PM.");
  if (HIGHLIGHTS.has(sid)) {
    const max = LIMITS.highlightsPerDay(dowOf(date));
    if (count(HIGHLIGHTS) >= max) out.push(`Ese día ya hay ${count(HIGHLIGHTS)} highlights o balayage (el máximo es ${max}).`);
  }
  if (a.staff_id) {
    const mine = others.filter((x) => x.staff_id === a.staff_id && x.end_at);
    const tight = mine.some((x) => {
      const xs = minOf(x.start_at);
      const xe = minOf(x.end_at);
      return (pmu(sid) && xs >= e && xs < e + LIMITS.breakAfterPmu) || (pmu(x.service_id) && s >= xe && s < xe + LIMITS.breakAfterPmu);
    });
    if (tight) out.push("Falta el descanso de 15 minutos después de unas cejas o una línea.");
  }
  return out;
}

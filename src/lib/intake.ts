// The owner questionnaire (/preguntas): one list of sections and questions, used by the form
// and by the readable answers in /admin → Ajustes. Answers are kept as-is; they never change settings.
import { CATEGORIES } from "@/lib/club";

export type Q = {
  id: string;
  label: string;
  hint?: string;
  type: "text" | "long" | "tel" | "email" | "one" | "many" | "hours" | "people" | "services";
  options?: string[];
  /** Lets her type her own answer next to the chips. */
  other?: boolean;
  /** For "people": the questions asked about each person. */
  fields?: Q[];
  add?: string;
  placeholder?: string;
  /** Only ask this when the earlier answer calls for it. */
  show?: (a: Answers) => boolean;
  /** The option we recommend, the reason, and example texts shown above the choices. */
  rec?: string;
  why?: string;
  sms?: string[];
};
export type Section = { key: string; title: string; intro: string; questions: Q[]; learn?: { title: string; body: string }[] };
export type Answers = Record<string, unknown>;

export const DAYS: [string, string][] = [["dom", "Domingo"], ["lun", "Lunes"], ["mar", "Martes"], ["mie", "Miércoles"], ["jue", "Jueves"], ["vie", "Viernes"], ["sab", "Sábado"]];
export const DURATIONS = ["15 min", "30 min", "45 min", "60 min", "90 min", "2 h", "3 h", "4 h+"];
const YN = ["Sí", "No"];
const CATS = Object.values(CATEGORIES);

const BASE: Section[] = [
  { key: "A", title: "El salón", intro: "Lo básico: cuándo abren y cómo las encuentran.", questions: [
    { id: "a_horario", type: "hours", label: "¿Qué días abre el salón y a qué hora?", hint: "Toca cada día que abren y ajusta la hora. Hoy la página dice: martes a sábado, 9:00 am a 5:00 pm." },
    { id: "a_cerrado", type: "many", label: "¿Qué fechas estará cerrado el salón en los próximos 3 meses?", options: ["25 dic", "1 ene", "6 ene"] },
    { id: "a_cerrado_otras", type: "text", label: "Otras fechas cerradas", placeholder: "Ej.: 14 feb, Semana Santa" },
    { id: "a_direccion", type: "one", label: "¿La dirección “Plaza del Valle Mall, Suite 1, Añasco” está correcta?", options: YN },
    { id: "a_direccion_nueva", type: "text", label: "Si no, ¿cuál es la correcta?", show: (a) => a.a_direccion === "No" },
    { id: "a_tel", type: "one", label: "¿El teléfono para clientas es el (787) 826-1684?", options: YN },
    { id: "a_tel_nuevo", type: "tel", label: "Si no, ¿cuál es?", show: (a) => a.a_tel === "No" },
    { id: "a_alertas", type: "tel", label: "Teléfono o WhatsApp donde quieres recibir los avisos del salón", hint: "Ahí llegan las solicitudes de cita y las calificaciones bajas." },
    { id: "a_pagos", type: "many", label: "¿Qué métodos de pago aceptan?", options: ["Efectivo", "ATH Móvil", "Tarjeta", "Otro"] },
    { id: "a_pagos_otro", type: "text", label: "Si marcaste “Otro”, ¿cuál?", show: (a) => Array.isArray(a.a_pagos) && a.a_pagos.includes("Otro") },
    { id: "a_sin_cita", type: "one", label: "¿Aceptan clientas sin cita?", options: ["Sí", "No", "A veces"] },
  ] },
  { key: "B", title: "El equipo", intro: "Cómo organizas a tu equipo y quién va a usar el iPad.", questions: [
    { id: "b_semanal", type: "long", label: "¿Cómo organizas a las empleadas cada semana?", hint: "Cuéntalo como si se lo explicaras a alguien nuevo: a quién llamas, qué día, cómo decides quién viene y cuántas necesitas. En Goldie hay 5 estilistas más, además de ti y Lía." },
    { id: "b_ipad", type: "people", label: "Personas que van a usar el iPad del salón", hint: "Solo nombre y correo. No escribas contraseñas aquí.", add: "+ Añadir persona", fields: [
      { id: "nombre", type: "text", label: "Nombre" },
      { id: "correo", type: "email", label: "Correo electrónico" },
      { id: "rol", type: "one", label: "Tipo de cuenta", options: ["Dueña", "Empleada"] },
    ] },
  ] },
  { key: "C", title: "Servicios", intro: "Repasa cada servicio. Si no sabes algo, déjalo en blanco.", questions: [
    { id: "services", type: "services", label: "Servicios del salón" },
    { id: "c_faltan", type: "long", label: "¿Qué servicios faltan en esta lista?", hint: "Te puse los que tienes en Goldie y no están en la página. Borra los que no quieras que salgan." },
    { id: "c_precios_web", type: "one", label: "¿Quieres mostrar los precios en la página web?", options: YN },
  ] },
  { key: "D", title: "Citas", intro: "Las reglas para reservar.", questions: [
    { id: "d_aviso", type: "one", label: "¿Con cuánto tiempo mínimo de aviso se puede pedir una cita?", options: ["El mismo día", "1 día antes", "2 días antes", "1 semana antes"], other: true },
    { id: "d_adelanto", type: "one", label: "¿Con cuánta anticipación máxima se puede reservar?", options: ["2 semanas", "1 mes", "2 meses", "3 meses", "Sin límite"], other: true },
    { id: "d_confirmar", type: "one", label: "Cuando llega una solicitud de cita, ¿cómo se confirma?", options: ["A mano, una por una", "Automáticamente"] },
    { id: "d_tarde", type: "one", label: "¿Cuánto esperan a una clienta que llega tarde?", options: ["5 min", "10 min", "15 min", "20 min", "30 min"], other: true },
    { id: "d_cancelacion", type: "one", label: "¿Cuál es la política de cancelación?", options: ["No hay política", "Avisar 24 horas antes", "Avisar 48 horas antes"], other: true },
  ] },
  { key: "H", title: "Tu ritmo de trabajo", intro: "Miré tus citas de Goldie desde enero 2025. En Goldie solo tú haces los retoques de cejas, los de microblading y los faciales. Con esto el calendario no te pone más trabajo del que tú haces, como 4 cejas a las 4 de la tarde.", questions: [
    { id: "h_pmu_max", type: "one", label: "¿Cuántas cejas o líneas permanentes como máximo en un día? (contando retoques)", hint: "En Goldie casi siempre hiciste 1 al día, a veces 2. Solo 6 días hiciste 3.", options: ["1", "2", "3"], other: true },
    { id: "h_pmu_nuevas", type: "one", label: "De esas, ¿cuántas pueden ser cejas nuevas (primera vez)?", hint: "En Goldie casi nunca hiciste más de unas cejas nuevas en un día.", options: ["1", "2", "Igual que arriba"] },
    { id: "h_pmu_hora", type: "one", label: "¿Hasta qué hora se puede EMPEZAR unas cejas o una línea?", hint: "En Goldie la mitad empezaron a las 9:00 am y ninguna empezó después de las 2:30 pm.", options: ["11:00 am", "12:00 pm", "1:00 pm", "2:00 pm", "3:00 pm"], other: true },
    { id: "h_pmu_dias", type: "many", label: "¿Qué días haces cejas y línea permanente?", hint: "El sábado es tu día más lleno.", options: ["Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] },
    { id: "h_nueva_dura", type: "one", label: "¿Cuánto tiempo hay que separar para unas cejas nuevas?", hint: "En Goldie casi todas decían 1 hora. Si de verdad te toma más, el calendario debe separar más.", options: ["1 hora", "1 h 30 min", "2 horas", "2 h 30 min", "3 horas"], other: true },
    { id: "h_retoque_dura", type: "one", label: "¿Y para un retoque?", hint: "En Goldie pusiste 1 h 30 min la mayoría de las veces.", options: ["1 hora", "1 h 30 min", "2 horas"], other: true },
    { id: "h_descanso", type: "one", label: "¿Cuánto descanso necesitas después de unas cejas, antes de la próxima clienta?", options: ["Nada", "15 min", "30 min", "45 min", "1 hora"] },
    { id: "h_max_citas", type: "one", label: "¿Cuántas citas en total (de todo) como máximo para ti en un día?", hint: "Tu día más lleno en Goldie tuvo 7.", options: ["4", "5", "6", "8", "Sin límite"], other: true },
    { id: "h_doble", type: "one", label: "¿Se pueden poner 2 clientas contigo a la misma hora?", hint: "En Goldie pasó unas 50 veces, por ejemplo mientras un tinte procesa.", options: ["Nunca", "Solo si una está procesando (tinte, keratina)", "Sí"] },
    { id: "h_almuerzo", type: "one", label: "¿Quieres una hora de almuerzo bloqueada?", options: ["No", "12:00 a 1:00", "12:30 a 1:30", "1:00 a 2:00"], other: true },
    { id: "h_otro", type: "long", label: "¿Alguna otra regla para tu día?", placeholder: "Ej.: nada de cejas el sábado después de las 12" },
  ] },
  { key: "I", title: "Reservar con depósito", intro: "Para que la clienta aparte su cita pagando y no se pierdan turnos.", questions: [
    { id: "i_dep_servicios", type: "many", label: "¿Qué servicios piden depósito para reservar?", hint: "En Goldie anotaste depósitos casi siempre en cejas y retoques.", options: ["Cejas nuevas", "Retoque de cejas", "Línea de ojos", "Balayage", "Keratina y alisados", "Color y highlights", "Todos", "Ninguno"] },
    { id: "i_dep_cejas", type: "one", label: "Depósito para cejas nuevas", hint: "En Goldie casi siempre fue $75.", options: ["$50", "$75", "$100", "50% del precio"], other: true },
    { id: "i_dep_retoque", type: "one", label: "Depósito para retoques", options: ["$25", "$50", "$75", "No piden"], other: true },
    { id: "i_dep_otros", type: "one", label: "Depósito para los demás servicios que lo piden", options: ["$20", "$25", "$50"], other: true },
    { id: "i_dep_como", type: "many", label: "¿Cómo pagaría la clienta el depósito?", hint: "Con tarjeta en la página la cita queda reservada sola. Con ATH Móvil alguien tiene que mirar que el pago llegó.", options: ["Tarjeta en la página", "ATH Móvil"] },
    { id: "i_dep_descuenta", type: "one", label: "¿El depósito se descuenta del precio final?", options: YN },
    { id: "i_dep_cancela", type: "one", label: "Si la clienta cancela, ¿qué pasa con el depósito?", options: ["Se pierde siempre", "Se devuelve si avisa 24 horas antes", "Se devuelve si avisa 48 horas antes", "Queda como crédito para otra cita"], other: true },
    { id: "i_dep_noshow", type: "one", label: "Si no llega y no avisa:", options: ["Pierde el depósito", "Pierde el depósito y la próxima vez paga completo para reservar"], other: true },
    { id: "i_sin_dep", type: "one", label: "Los servicios SIN depósito, ¿la clienta los puede reservar sola en la página?", options: ["Sí, queda confirmada", "Sí, pero alguien la aprueba", "No, solo llamando"] },
  ] },
  { key: "J", title: "Fácil como Goldie", intro: "Para que lo nuevo se sienta igual de fácil que Goldie.", questions: [
    { id: "j_usa", type: "many", label: "¿Qué haces en Goldie casi todos los días?", options: ["Ver las citas del día", "Añadir una cita", "Mover una cita", "Cancelar una cita", "Bloquear horas o días", "Ver el historial de una clienta", "Cobrar", "Mandar recordatorios"] },
    { id: "j_donde", type: "many", label: "¿Dónde lo vas a usar más?", options: ["Mi iPhone", "El iPad del salón", "Computadora"] },
    { id: "j_vista", type: "one", label: "Cuando abres el calendario, ¿qué quieres ver primero?", options: ["El día de hoy", "La semana", "Solo mis citas"] },
    { id: "j_letra", type: "one", label: "Tamaño de las letras", options: ["Normal", "Grande"] },
    { id: "j_gusta", type: "long", label: "¿Qué es lo que más te gusta de Goldie?" },
    { id: "j_molesta", type: "long", label: "¿Qué te molesta de Goldie o qué quieres que sea distinto?" },
  ] },
  { key: "E", title: "Tarjeta de sellos y premios", intro: "Así está hoy el Club. Cambia solo lo que quieras distinto.", questions: [
    { id: "e_sellos", type: "one", label: "¿Cuántos sellos hacen falta para el premio? (hoy: 5)", options: ["4", "5", "6", "8", "10"], other: true },
    { id: "e_premio", type: "text", label: "¿Cuál es el premio al llenar la tarjeta? (hoy: $15 de descuento)" },
    { id: "e_premio_dura", type: "one", label: "¿Cuánto tiempo tiene la clienta para usar ese premio?", options: ["30 días", "60 días", "90 días", "6 meses", "No vence"], other: true },
    { id: "e_un_sello_dia", type: "one", label: "¿Solo un sello por día, aunque se haga varios servicios?", options: YN },
    { id: "e_segunda", type: "one", label: "Descuento por la segunda visita (hoy: 15%)", options: ["10%", "15%", "20%", "No dar"], other: true },
    { id: "e_cumple", type: "one", label: "Regalo de cumpleaños (hoy: 10%)", options: ["10%", "15%", "20%", "No dar"], other: true },
    { id: "e_referida", type: "one", label: "Premio por traer a una amiga (hoy: $10)", options: ["$5", "$10", "$15", "$20", "No dar"], other: true },
    { id: "e_referida_quien", type: "one", show: (a) => a.e_referida !== "No dar", label: "¿Quién recibe ese premio?", options: ["La que invita", "La amiga nueva", "Las dos"] },
    { id: "e_perdida_dias", type: "one", label: "¿Después de cuántos días sin venir una clienta cuenta como perdida? (hoy: 60)", options: ["45 días", "60 días", "90 días", "120 días"], other: true },
    { id: "e_perdida_oferta", type: "one", label: "¿Qué le ofreces para que vuelva? (hoy: 10%)", options: ["10%", "15%", "20%", "Nada"], other: true },
    { id: "e_combinar", type: "one", label: "¿Se pueden combinar descuentos?", options: ["Sí", "No", "Depende"] },
  ] },
  { key: "F", title: "Mensajes", intro: "Cómo quieres que el salón les escriba a las clientas.", questions: [
    { id: "f_citas", type: "one", label: "¿Está bien enviar textos a las clientas sobre sus citas?", options: YN },
    { id: "f_promos", type: "one", label: "¿Está bien enviarles promociones?", options: YN },
    { id: "f_promos_frecuencia", type: "one", show: (a) => a.f_promos !== "No", label: "¿Cada cuánto, como máximo?", options: ["1 al mes", "2 al mes", "1 por semana"], other: true },
    { id: "f_idioma", type: "one", label: "¿En qué idioma?", options: ["Español", "Inglés", "Según la clienta"] },
    { id: "f_horas", type: "one", label: "¿A qué horas se pueden enviar? (hoy: 9 am a 7 pm)", options: ["9 am a 7 pm", "9 am a 5 pm", "10 am a 6 pm"], other: true },
    { id: "f_firma", type: "text", label: "¿Con qué nombre firmamos los textos? (hoy: Pigmentarius)" },
    { id: "f_resena", type: "one", label: "¿Pedimos una reseña de Google después de cada visita?", options: YN },
    { id: "f_ejemplo", type: "long", label: "Escribe un ejemplo corto de cómo tú le escribirías a una clienta", hint: "Así los textos suenan como tú." },
  ] },
  { key: "G", title: "Sobre ti y fotos", intro: "Para hablar de ti con datos reales.", questions: [
    { id: "g_anos", type: "text", label: "¿Cuántos años de experiencia tienes?", placeholder: "Ej.: 22" },
    { id: "g_certs", type: "long", label: "¿Qué certificaciones tienes?" },
    { id: "g_especialista", type: "one", label: "¿Es correcto decir “especialista certificada”?", options: ["Sí", "No", "No sé"] },
    { id: "g_especialista_cual", type: "text", show: (a) => a.g_especialista === "Sí", label: "Si es correcto, ¿certificada en qué?" },
    { id: "g_promover", type: "many", label: "¿Qué servicios quieres promover más?", options: CATS },
    { id: "g_fotos", type: "many", label: "¿De qué trabajos tienes fotos reales que puedas enviar por WhatsApp?", options: ["Cabello", "Cejas", "Uñas", "Láser", "Ninguna por ahora"] },
    { id: "g_registrado", type: "one", label: "¿El salón está registrado como negocio?", hint: "Solo sí o no. No hace falta ningún número.", options: ["Sí", "No", "No sé"] },
    { id: "g_otro", type: "long", label: "¿Algo más que quieras que haga la página o el panel?" },
  ] },
];

/** Every part ends with an open box so she can write anything the questions missed. */
export const SECTIONS: Section[] = BASE.map((sec) => sec.key === "A" ? sec : {
  ...sec,
  questions: [...sec.questions, { id: `${sec.key.toLowerCase()}_nota`, type: "long", label: "¿Algo más sobre esto? Escribe aquí lo que quieras." }],
});

const t12 = (t: string) => {
  const [h, m] = String(t ?? "").split(":").map(Number);
  if (!Number.isFinite(h)) return "";
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const obj = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});

/** One answer as readable lines; empty when she skipped it. */
export function answerLines(q: Q, v: unknown): string[] {
  switch (q.type) {
    case "many":
      return Array.isArray(v) && v.length ? [v.join(", ")] : [];
    case "hours": {
      const h = obj(v);
      return DAYS.filter(([k]) => h[k]).map(([k, name]) => `${name}: ${t12(h[k].from)} a ${t12(h[k].to)}`);
    }
    case "people":
      return (Array.isArray(v) ? v : []).map((p) => (q.fields ?? []).map((f) => answerLines(f, obj(p)[f.id]).join(", ")).filter(Boolean).join(" · ")).filter(Boolean);
    case "services":
      return Object.values(obj(v)).map((s: any) => {
        const bits = [
          s.offer ? `lo ofrece: ${s.offer}` : "", s.duration ?? "",
          s.price ? `${s.price_type === "Fijo" ? "precio fijo" : "desde"} ${String(s.price).startsWith("$") ? s.price : `$${s.price}`}` : "",
          s.deposit ? `depósito: ${s.deposit}` : "",
        ].filter(Boolean);
        return bits.length ? `${s.name}: ${bits.join(" · ")}` : "";
      }).filter(Boolean);
    default: {
      const s = typeof v === "string" ? v.trim() : "";
      return s ? [s] : [];
    }
  }
}

/** True when an answer holds nothing: blank text, no choices, or only blank people. */
export function isEmpty(v: unknown): boolean {
  if (v == null) return true;
  if (typeof v === "string") return !v.trim();
  if (Array.isArray(v)) return v.every((x) => (x && typeof x === "object" ? Object.values(x).every(isEmpty) : isEmpty(x)));
  if (typeof v === "object") return Object.values(v).every(isEmpty);
  return false;
}

// What we already know (Goldie history, or what the owner told us), shown as answers she can change.
const PREFILL_SERVICES: Record<string, Record<string, string>> = {
  // Told by the owner
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c01": { name: "Balayage", offer: "Sí", duration: "4 h+", deposit: "Sí" },
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c02": { name: "Laminado de Cejas", offer: "Sí", duration: "60 min", price_type: "Fijo", price: "65" },
  "c44087b4-7439-4cf6-804f-a6b3cef2a3aa": { name: "Wax y Diseño de Cejas", offer: "Sí", price_type: "Fijo", price: "13" },
  // From her Goldie menu (lengths and prices as she had them there)
  "57d777eb-d4ce-4e54-ad1c-aa3771a9157e": { name: "Corte de Cabello", offer: "Sí", duration: "30 min", price_type: "Desde", price: "$25 - $35" },
  "1b13d0f0-2a98-4f70-bd78-8ebe7a0a9d9f": { name: "Coloración", offer: "Sí", duration: "90 min" },
  "281c4626-911b-4d2f-be7a-89be561c83c7": { name: "Highlights", offer: "Sí", duration: "3 h" },
  "8bf9375d-a654-4e49-9d9e-bb4f4a01ffdc": { name: "Keratina", offer: "Sí", duration: "90 min", price_type: "Desde", price: "$75 - $150" },
  "627563f8-a890-4012-897d-b811d2856c76": { name: "Botox Capilar", offer: "Sí", duration: "90 min" },
  "10c7616c-df18-466a-9e5a-93f2e48c1aa5": { name: "Brazilian Blowout", offer: "Sí", duration: "90 min", price_type: "Desde", price: "99" },
  "9de6c725-cdd4-44e9-8112-bfe84b15a555": { name: "Microblading", offer: "Sí", duration: "2 h", deposit: "Sí" },
  "cd5f4717-6d65-44e9-81f7-10fe8feca346": { name: "Sombreado de Cejas (Ombré)", offer: "Sí", duration: "60 min" },
  "f3e59847-1389-5dbe-a81c-33cf6b3eb1cc": { name: "Cejas Permanentes", offer: "Sí", duration: "60 min", price_type: "Fijo", price: "250", deposit: "Sí" },
  "b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c03": { name: "Retoque de Cejas", offer: "Sí", duration: "90 min", deposit: "Sí" },
  "73bd26c7-f095-4f0d-909d-a253f3a62e82": { name: "Delineado Permanente", offer: "Sí", duration: "60 min", price_type: "Fijo", price: "170" },
  "42b5c161-315a-4223-87b4-da2d2c8d2129": { name: "Láser · Rostro Completo", offer: "Sí", duration: "60 min" },
  "4369aed5-9a4e-41da-af26-720b94801f9b": { name: "Láser · Bigote", offer: "Sí", duration: "15 min", price_type: "Fijo", price: "25" },
  "581be707-7f46-4e00-a1e9-7ad0917af4b6": { name: "Láser · Mentón", offer: "Sí", price_type: "Fijo", price: "25" },
  "148d71e0-c18a-4a69-9658-e8a962674ee1": { name: "Láser · Axilas", offer: "Sí", duration: "60 min" },
  "336b473b-f016-45c8-bc74-a9ac4a7a22a4": { name: "Láser · Piernas Completas", offer: "Sí", duration: "60 min" },
  "3935dcb1-0eda-4eb1-a5ed-d61e7fe9198c": { name: "Shellac / Gel", offer: "Sí", duration: "60 min", price_type: "Fijo", price: "20" },
  "db7e67be-dcf4-430b-b4bf-34a34bcf1aeb": { name: "Pedicura", offer: "Sí", duration: "60 min" },
  "8dec4e59-3ca8-4d9d-b16e-1120af584e40": { name: "Facial Rejuvenecedor", offer: "Sí", duration: "60 min" },
};
const PREFILL: Answers = {
  c_faltan: "De Goldie: Blower, Plancha, Brushing ($25 - $45), Ondas ($12 - $25), Trenza ($20 - $40), Peinado Profesional, Maquillaje ($55 - $60), Extensiones, Henna Brows, Black Diva, Pure Brazilian ($110 - $200), Cera Fría, Miracle Blend, Mascarilla, Tóner, Mechones, Color de Fantasía, Depilación.",
};

/** Saved answers with what we already know filled in where she has not answered yet. */
export function withPrefill(saved: Answers): Answers {
  const out: Answers = { ...saved };
  for (const [id, v] of Object.entries(PREFILL)) if (isEmpty(out[id])) out[id] = v;
  const svc = { ...((out.services as Record<string, Record<string, string>>) ?? {}) };
  for (const [id, v] of Object.entries(PREFILL_SERVICES)) {
    const cur = svc[id] ?? {};
    const merged: Record<string, string> = { ...cur };
    for (const [k, x] of Object.entries(v)) if (isEmpty(merged[k])) merged[k] = x;
    svc[id] = merged;
  }
  out.services = svc;
  return out;
}

/** Questions she already answered last time; the form skips them (they still show in /admin). */
export function answeredIds(saved: Answers): Set<string> {
  const done = new Set<string>();
  for (const sec of SECTIONS) for (const q of sec.questions) {
    if (q.type === "services") continue;
    if (!isEmpty(saved[q.id]) || (q.show && !q.show(saved) && sec.questions.some((p) => p !== q && !isEmpty(saved[p.id])))) done.add(q.id);
  }
  return done;
}

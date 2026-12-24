// Everything the home page shows that someone may want to change later:
// photos, service rows, gallery order and reviews. Business facts mirror scripts/seo-data.mjs.

import coverMain from "@/assets/pg-07.webp";
import coverSide from "@/assets/copper-hair.webp";

import pg01 from "@/assets/pg-01.webp";
import pg02 from "@/assets/pg-02.webp";
import pg03 from "@/assets/pg-03.webp";
import pg04 from "@/assets/pg-04.webp";
import pg05 from "@/assets/pg-05.webp";
import pg06 from "@/assets/pg-06.webp";
import pg08 from "@/assets/pg-08.webp";
import pg09 from "@/assets/pg-09.webp";
import pg10 from "@/assets/pg-10.webp";
import pg11 from "@/assets/pg-11.webp";
import pg12 from "@/assets/pg-12.webp";
import pg13 from "@/assets/pg-13.webp";
import redCurls from "@/assets/red-curls.webp";
import straight from "@/assets/straight-hair.webp";
import svcKeratina from "@/assets/svc-keratina.webp";
import svcMicro from "@/assets/svc-microblading.webp";
import svcLaser from "@/assets/laser-treatment.webp";
import svcPedi from "@/assets/svc-pedicura.webp";

import windyPortrait from "@/assets/windy-02.webp";
import windyAtWork from "@/assets/windy-04.webp";

export type L = { es: string; en: string };

export const FACTS = {
  phone: "(787) 826-1684",
  tel: "tel:+17878261684",
  maps: "https://www.google.com/maps/dir/?api=1&destination=18.2992483,-67.1669118",
  reviewsUrl: "https://maps.google.com/?q=Pigmentarius+Hair+Brow+Salon+Añasco+Puerto+Rico",
  street: "Plaza del Valle Mall, Suite 1",
  city: "Añasco, Puerto Rico 00610",
  rating: "4.8",
  reviews: "215+",
  instagram: "https://www.instagram.com/pigmentariushs/",
  facebook: "https://www.facebook.com/pigmentariuspr/",
};

export const COVER = { main: coverMain, side: coverSide };

// `cat` matches the service category in the booking form, so a row can preselect it.
export const SERVICES: { cat: string; name: L; desc: L; img: string }[] = [
  { cat: "hair_color", img: pg03, name: { es: "Color & Highlights", en: "Color & Highlights" }, desc: { es: "Color vibrante, mechas y balayage con dimensión.", en: "Vibrant color, highlights and balayage with dimension." } },
  { cat: "keratin", img: svcKeratina, name: { es: "Keratina & Botox Capilar", en: "Keratin & Hair Botox" }, desc: { es: "Control del frizz y un cabello más suave.", en: "Frizz control and softer hair." } },
  { cat: "cut", img: pg06, name: { es: "Corte", en: "Haircut" }, desc: { es: "Para cabello rizado, liso, fino o grueso.", en: "For curly, straight, fine or thick hair." } },
  { cat: "brows", img: pg12, name: { es: "Wax y Diseño de Cejas", en: "Brow Wax & Design" }, desc: { es: "Diseño con cera que enmarca tu rostro.", en: "Wax design that frames your face." } },
  { cat: "microblading", img: svcMicro, name: { es: "Microblading", en: "Microblading" }, desc: { es: "Trazos finos semipermanentes, hechos a tu medida.", en: "Fine semi-permanent strokes, made for you." } },
  { cat: "permanent_makeup", img: pg13, name: { es: "Maquillaje Permanente", en: "Permanent Makeup" }, desc: { es: "Cejas, labios y delineado semipermanentes.", en: "Semi-permanent brows, lips and eyeliner." } },
  { cat: "laser", img: svcLaser, name: { es: "Depilación Láser", en: "Laser Hair Removal" }, desc: { es: "Rostro, axilas, piernas y bikini.", en: "Face, underarms, legs and bikini." } },
  { cat: "nails", img: svcPedi, name: { es: "Uñas & Pedicura", en: "Nails & Pedicure" }, desc: { es: "Shellac, gel y pedicura.", en: "Shellac, gel and pedicure." } },
];

// Real work only, in the order it appears in the lookbook. Files are in src/assets/look
// (same size, lightly colour-corrected copies of the salon's own photos).
const look = import.meta.glob("@/assets/look/*.webp", { eager: true, import: "default" }) as Record<string, string>;
export const LOOKBOOK: string[] = Object.keys(look).sort().map((k) => look[k]);

// What each lookbook photo shows (alt text), by file name. Describe only what is visible; add a line for each new photo.
const LOOK_ALT: Record<string, L> = {
  "01": { es: "Cabello largo oscuro con mechas fucsia y ondas", en: "Long dark hair with fuchsia streaks and waves" },
  "02": { es: "Cabello largo y lacio teñido de rojo intenso, visto de espalda", en: "Long straight hair dyed deep red, seen from behind" },
  "03": { es: "Melena rubia platino lisa a la altura de los hombros", en: "Sleek platinum blonde shoulder-length bob" },
  "04": { es: "Cabello largo con ondas, base oscura y mechas rosadas", en: "Long wavy hair, dark base with pink highlights" },
  "05": { es: "Cabello largo color cobrizo con ondas, visto de espalda", en: "Long wavy copper hair, seen from behind" },
  "06": { es: "Corte bob recto en cabello castaño oscuro y liso", en: "Straight bob cut on sleek dark brown hair" },
  "07": { es: "Highlights rubios sobre cabello castaño largo y lacio", en: "Blonde highlights on long straight brown hair" },
  "08": { es: "Cabello largo con ondas en tonos rojo y vino", en: "Long wavy hair in red and wine tones" },
  "09": { es: "Cabello largo, lacio y oscuro, visto de espalda frente al logo del salón", en: "Long straight dark hair, seen from behind in front of the salon logo" },
  "10": { es: "Cabello castaño lacio y brillante a media espalda", en: "Shiny straight brown hair to mid-back" },
  "11": { es: "Cejas antes y después del trabajo en el salón", en: "Brows before and after work at the salon" },
  "12": { es: "Cejas antes y después del trabajo en el salón", en: "Brows before and after work at the salon" },
};
const lookName = (k: string) => k.split("/").pop()!.replace(/\.webp$/, "");
export const LOOKBOOK_ALT: L[] = Object.keys(look).sort().map((k) => LOOK_ALT[lookName(k)] ?? { es: "Trabajo hecho en Pigmentarius", en: "Work done at Pigmentarius" });

export const REVIEWS: L[] = [
  { es: "Viajé desde Pennsylvania y finalmente logré el rubio que siempre quise. El Botox capilar con colágeno quedó absolutamente hermoso.", en: "I flew from Pennsylvania and finally got the blonde I always wanted. The collagen hair Botox was absolutely beautiful." },
  { es: "¡Me siento renacida! Windy me dio un corte rizado con capas largas y quedé impactada. Definitivamente aquí es donde ocurre la magia.", en: "I feel reborn! Windy gave me a curly cut with long layers and I was amazed. This is definitely where the magic happens." },
  { es: "¡Una experiencia para repetir! Te llaman Princesa y te tratan de show. Windy está súper pendiente de todas las clientas.", en: "An experience worth repeating! They call you Princess and treat you like royalty. Windy is attentive to every client." },
  { es: "Quedé encantada con el servicio. Su trabajo es excelente y la atención ni se diga. Lo recomiendo 100%.", en: "I was delighted with the service. The work is excellent and the attention is unmatched. 100% recommend." },
  { es: "Este lugar es como ir al Mayo Clinic pero para el cabello. Nunca volveré a otro salón.", en: "This place is like going to the Mayo Clinic but for your hair. I will never go anywhere else." },
  { es: "El tratamiento de cirugía plástica capilar me dejó completamente enamorada del resultado. Increíble profesionalismo.", en: "The hair treatment left me completely in love with the results. Incredible professionalism." },
];

export const WINDY = { portrait: windyPortrait, atWork: windyAtWork };

// ── Opening hours: Tuesday–Saturday 9:00–17:00, Puerto Rico time (UTC-4 all year) ──
export const OPEN_DAYS = [2, 3, 4, 5, 6];
/** Days the salon is closed even though they fall on an open weekday (YYYY-MM-DD, Puerto Rico). */
export const CLOSED_DATES = ["2026-12-25", "2027-01-01", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09"];
/** Whether the salon opens on this date (YYYY-MM-DD). */
export const isOpenDate = (d: string) => OPEN_DAYS.includes(new Date(`${d}T12:00:00Z`).getUTCDay()) && !CLOSED_DATES.includes(d);
const OPEN_MIN = 9 * 60;
const CLOSE_MIN = 17 * 60;
const DAY_NAMES: L[] = [
  { es: "domingo", en: "Sunday" }, { es: "lunes", en: "Monday" }, { es: "martes", en: "Tuesday" }, { es: "miércoles", en: "Wednesday" },
  { es: "jueves", en: "Thursday" }, { es: "viernes", en: "Friday" }, { es: "sábado", en: "Saturday" },
];

export function salonStatus(now = new Date()): { open: boolean; today: number; text: L } {
  const pr = new Date(now.getTime() - 4 * 3600e3);
  const day = pr.getUTCDay();
  const min = pr.getUTCHours() * 60 + pr.getUTCMinutes();
  const ymd = (offset: number) => new Date(pr.getTime() + offset * 864e5).toISOString().slice(0, 10);
  const openToday = isOpenDate(ymd(0));
  if (openToday && min >= OPEN_MIN && min < CLOSE_MIN) {
    return { open: true, today: day, text: { es: "Abierto ahora · cierra a las 5:00 PM", en: "Open now · closes at 5:00 PM" } };
  }
  if (openToday && min < OPEN_MIN) {
    return { open: false, today: day, text: { es: "Cerrado · abre hoy a las 9:00 AM", en: "Closed · opens today at 9:00 AM" } };
  }
  let ahead = 1;
  while (!isOpenDate(ymd(ahead)) && ahead < 60) ahead++;
  const next = (day + ahead) % 7;
  const tomorrow = ahead === 1;
  return {
    open: false,
    today: day,
    text: {
      es: `Cerrado · abre ${tomorrow ? "mañana" : ahead < 7 ? `el ${DAY_NAMES[next].es}` : `el ${DAY_NAMES[next].es} ${new Date(`${ymd(ahead)}T12:00:00Z`).getUTCDate()}`} a las 9:00 AM`,
      en: `Closed · opens ${tomorrow ? "tomorrow" : ahead < 7 ? DAY_NAMES[next].en : `${DAY_NAMES[next].en} the ${new Date(`${ymd(ahead)}T12:00:00Z`).getUTCDate()}`} at 9:00 AM`,
    },
  };
}

export const HOURS: { days: number[]; label: L; time: L }[] = [
  { days: [2, 3, 4, 5], label: { es: "Martes a viernes", en: "Tuesday to Friday" }, time: { es: "9:00 AM – 5:00 PM", en: "9:00 AM – 5:00 PM" } },
  { days: [6], label: { es: "Sábado", en: "Saturday" }, time: { es: "9:00 AM – 5:00 PM", en: "9:00 AM – 5:00 PM" } },
  { days: [0, 1], label: { es: "Domingo y lunes", en: "Sunday and Monday" }, time: { es: "Cerrado", en: "Closed" } },
];

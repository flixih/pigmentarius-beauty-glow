// Wording shared by the promotions screen, campaigns and /reservar.
import { fmtValue, Row } from "./club";

const ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** "martes y miércoles" */
export const promoDays = (days: number[], es = true) => {
  const l = [...days].sort((a, b) => a - b).map((d) => (es ? ES : EN)[d]);
  return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ${es ? "y" : "and"} ${l[l.length - 1]}`;
};
/** The text message for a promo. One segment for most names once the STOP line is added. */
export const promoText = (p: Row, services: string[]) =>
  `${p.days?.length ? `${promoDays(p.days).replace(/^./, (c) => c.toUpperCase())} en Pigmentarius` : "En Pigmentarius"}: ${fmtValue(p.value, p.value_type)} menos en ${services.length === 1 ? services[0] : services.length === 2 ? services.join(" y ") : services.length ? "servicios escogidos" : "tu servicio"}. Reserva pigmentariuspr.com/reservar?codigo=${p.code} o llega y di ${p.code}.`;

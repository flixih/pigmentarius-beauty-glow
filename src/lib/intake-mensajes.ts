// The owner's second questionnaire (/mensajes): texts, the stamp card and discounts. Each question teaches first
// (why, an example text, what we recommend) and then asks. Numbers about her salon come from her own Goldie history.
import type { Answers, Section } from "./intake";

const YA = "Ya me lo dijiste en el otro formulario; cámbialo solo si quieres.";
const on = (k: string, v: string) => (a: Answers) => a[k] === v;

export const MENSAJES: Section[] = [
  { key: "M1", title: "Lo básico", intro: "Dos minutos para entender cómo funcionan los textos. Nada se envía hasta que tú digas que sí.",
    learn: [
      { title: "Hay dos clases de textos", body: "Los de CITAS avisan algo que ella necesita: “tu cita está confirmada”, “mañana tienes cita”. Los de OFERTAS venden: un descuento, un regalo, una promoción. Se manejan aparte y cada uno tiene su botón para prender y apagar." },
      { title: "Para ofertas, ella tiene que decir que sí", body: "La ley de Estados Unidos, que también aplica en Puerto Rico, pide el permiso escrito de la clienta antes de mandarle promociones. Tus clientas de Goldie todavía no lo han dado, así que no les podemos mandar ofertas de golpe. Lo dan solitas cuando sacan la tarjeta del Club o marcan la cajita al reservar." },
      { title: "Cuesta centavos, pero suma", body: "Cada texto cuesta más o menos 1 a 2 centavos. 500 clientas son unos $5 a $10 por promoción. Por eso los textos son cortos y sin emojis: con emojis cuesta el doble o más." },
    ],
    questions: [
      { id: "m_permiso", type: "many", label: "¿Cómo les pedimos permiso a tus clientas?", rec: "Cuando saca su tarjeta del Club", why: "Ella recibe algo a cambio (su tarjeta y sus premios), por eso dice que sí más fácil.",
        options: ["Cuando saca su tarjeta del Club", "Con un letrero y código QR en el salón", "Cuando reserva en la página", "La empleada le pregunta al cobrar"] },
      { id: "m_unavez", type: "one", label: "445 clientas vinieron una sola vez. ¿Cómo las invitamos al Club?", why: "No han dado permiso para ofertas, así que no se les puede mandar un texto masivo. Lo seguro es pedírselo en persona o que vean la oferta en tus redes y se apunten ellas mismas.",
        options: ["Instagram y Facebook con un código", "Letrero con QR en el salón", "Las dos cosas"], rec: "Las dos cosas", other: true },
      { id: "m_gancho", type: "one", label: "¿Le damos algo por unirse?", why: "Un regalito pequeño por unirse llena la lista más rápido. Si no quieres regalar nada, también sirve: la tarjeta ya es una razón.",
        options: ["No, la tarjeta es suficiente", "Un sello gratis para empezar", "$5 en su próxima visita"], rec: "Un sello gratis para empezar", other: true },
    ] },
  { key: "M2", title: "Textos de citas", intro: "Estos evitan que se te queden huecos. Son los primeros que yo prendería.",
    learn: [{ title: "¿Para qué sirve un recordatorio?", body: "Los estudios con citas médicas encuentran lo mismo una y otra vez: cuando la gente recibe un texto recordándole, falta menos. Y si ella contesta NO, te enteras con tiempo para llenar ese espacio." }],
    questions: [
      { id: "m_confirma", type: "one", label: "Cuando la cita queda puesta, ¿le mandamos la confirmación?", sms: ["Hola Carmen, tu cita de Highlights está confirmada: viernes 15 de enero a las 10:00 AM. -Pigmentarius"], options: ["Sí", "No"], rec: "Sí" },
      { id: "m_recuerda", type: "one", label: "¿Cuándo le recordamos la cita?", sms: ["Carmen, mañana viernes a las 10:00 AM tienes cita de Highlights. Responde SI para confirmar o NO para cambiarla. -Pigmentarius"],
        options: ["1 día antes", "2 días antes", "1 día antes y otra vez el mismo día", "No recordar"], rec: "1 día antes", why: "Un día antes todavía hay tiempo de darle ese espacio a otra." },
      { id: "m_noconfirma", type: "one", label: "Si no contesta el recordatorio, ¿qué hacemos?", options: ["El iPad avisa para llamarla", "Nada, la cita sigue", "Mandarle otro texto"], rec: "El iPad avisa para llamarla" },
      { id: "m_hueco", type: "one", label: "Si alguien cancela, ¿avisamos a clientas que quieren ese espacio?", sms: ["Ana, se abrió un espacio viernes 15 a las 10:00 AM. Si lo quieres, llama al (787) 826-1684 o reserva en pigmentariuspr.com/reservar"],
        why: "Solo a las que pidieron que les avisaran. Se llena el hueco sin dar descuento.", options: ["Sí", "No"], rec: "Sí" },
    ] },
  { key: "M3", title: "La tarjeta de sellos", intro: "Queda así: 5 sellos para las clientas leales, premio de $10, y 7 días para usarlo.",
    learn: [
      { title: "Mira lo que dice tu Goldie", body: "Desde enero de 2025, de 847 clientas que vinieron, 100 han venido 5 veces o más y solo 21 han llegado a 10. Con 10 sellos casi nadie veía el premio, por eso ahora son 5." },
      { title: "Ojo con los 7 días", body: "De las clientas que regresan, la mitad tarda más de 50 días entre una visita y otra. Un premio que vence en 7 días se vence antes de que ella vuelva. Eso molesta en vez de alegrar. Yo le daría 60 días." },
      { title: "¿Cuánto estás regalando de verdad?", body: "Si ella gasta $30 por visita, en 5 visitas dejó $150. Un premio de $10 es como un 7% de descuento. En 10 visitas dejó $300 y los mismos $10 son como un 3%. Entre 5% y 10% es lo sano." },
      { title: "Regalar un servicio cuesta menos que regalar dinero", body: "Un tratamiento o un diseño de cejas de $13 se siente como un regalo grande, y a ti te cuesta producto y 15 minutos. Además prueba algo nuevo y después lo paga." },
    ],
    questions: [
      { id: "m_premio", type: "one", label: "¿Qué gana al llenarla?", options: ["$10 de descuento", "$15 de descuento", "10% de descuento", "Un servicio pequeño gratis"], rec: "$10 de descuento", other: true },
      { id: "m_premio_cual", type: "text", label: "¿Qué servicio le regalarías?", placeholder: "Ej.: wax y diseño de cejas", show: on("m_premio", "Un servicio pequeño gratis") },
      { id: "m_vence", type: "one", label: "¿Cuánto tiempo tiene para usarlo?", options: ["7 días", "30 días", "60 días", "90 días"], rec: "60 días" },
      { id: "m_mitad", type: "one", label: "¿Un premio chiquito a mitad de camino?", why: "Por ejemplo, a los 3 sellos. Con una tarjeta de 5 casi no hace falta.", options: ["No", "Sí, $5", "Sí, un detalle en el salón"], rec: "No", other: true },
      { id: "m_fuera", type: "many", label: "¿En qué servicios NO se pueden usar los premios ni descuentos?", why: "10% en un corte de $30 son $3. 10% en unas cejas de $270 son $27. En los servicios caros conviene no dar por ciento.",
        options: ["Cejas Permanentes", "Microblading", "Retoque de cejas", "Delineado", "Cirugía Capilar", "Láser", "Se pueden usar en todo"] },
    ] },
  { key: "M4", title: "Descuentos que salen solos", intro: "Estos los manda el sistema sin que nadie haga nada. Escoge cuáles te gustan.",
    learn: [
      { title: "Dónde está el dinero", body: "De 847 clientas, 445 vinieron una sola vez. Y 626 llevan más de 60 días sin venir. Traer de vuelta a alguien que ya te conoce es más fácil que buscar una nueva. Por eso los dos mejores descuentos son el de la segunda visita y el de “te extrañamos”." },
      { title: "¿% o $?", body: "El % es bueno en servicios baratos. El $ es mejor cuando quieres saber exactamente cuánto vas a dar, y para ella es más fácil de entender. “$10 menos” se entiende al momento." },
    ],
    questions: [
      { id: "m_segunda", type: "one", label: "Segunda visita: a la que vino por primera vez", hint: "En el otro formulario dijiste que no. Te lo vuelvo a preguntar porque más de la mitad ha venido una sola vez.", sms: ["Carmen, gracias por tu primera visita. Vuelve antes del 2 de marzo y recibe $5 de descuento con el código PIG-7K2M. -Pigmentarius"],
        options: ["No dar", "$5 menos", "$10 menos", "10% menos"], rec: "$5 menos", other: true },
      { id: "m_cumple", type: "one", label: "Cumpleaños", hint: "Hoy: 10% todo el mes.", sms: ["¡Feliz mes de cumpleaños, Carmen! Tienes 10% de descuento todo el mes con el código PIG-4HXR. -Pigmentarius"],
        options: ["10% todo el mes", "$10 menos todo el mes", "Un servicio pequeño gratis", "Solo felicitarla", "Nada"], rec: "10% todo el mes", other: true },
      { id: "m_vuelve", type: "one", label: "“Te extrañamos”: lleva tiempo sin venir", hint: "Escrito como tú le hablas a tus clientas.", sms: ["Hola Carmen, te saluda Windy. Hace tiempito que no sé de ti. Tienes 10% de descuento, código PIG-9QLA. Reserva: pigmentariuspr.com/reservar"],
        options: ["10% menos", "$10 menos", "Solo saludarla, sin descuento", "Nada"], rec: "Solo saludarla, sin descuento", other: true, why: "Prueba primero el saludo solo: si regresan así, no tuviste que rebajar nada. Si en un mes no funciona, le ponemos el descuento." },
      { id: "m_vuelve_dias", type: "one", label: "¿Después de cuántos días sin venir?", why: "De las que regresan, 3 de cada 4 lo hacen antes de 120 días. A los 60 muchas todavía vienen solas.", options: ["60 días", "90 días", "120 días"], rec: "90 días", show: (a) => a.m_vuelve !== "Nada" },
      { id: "m_toca", type: "one", label: "“Ya te toca”: cuando pasó el tiempo normal de su servicio", sms: ["Hola Carmen, ya te toca tu Keratina. Reserva en pigmentariuspr.com/reservar o llama al (787) 826-1684. -Pigmentarius"], why: "No lleva descuento y suena a que te acuerdas de ella.", options: ["Sí", "No"], rec: "Sí" },
      { id: "m_amiga", type: "one", label: "Trae a una amiga", hint: "Hoy: $5 para la que invita, cuando la amiga viene por primera vez.", sms: ["Carmen, Ana vino por primera vez gracias a ti. Ganaste $5 de descuento, código PIG-3TWE, válido hasta el 2 de marzo."],
        options: ["$5 para la que invita", "$10 para la que invita", "$5 para cada una", "Nada"], rec: "$5 para cada una", why: "Cuando las dos ganan, es más fácil decírselo a una amiga.", other: true },
      { id: "m_juntar", type: "one", label: "¿Puede usar dos descuentos en la misma visita?", hint: YA, options: ["No, uno por visita", "Sí"], rec: "No, uno por visita" },
    ] },
  { key: "M5", title: "Promociones del mes", intro: "Dijiste que 1 al mes como máximo. Está perfecto. Aquí escoges las ideas que te gustan.",
    learn: [
      { title: "Tu día más flojo es el martes", body: "En 2026 tuviste 135 visitas los martes y 428 los sábados. Un descuento que se puede usar cualquier día te regala dinero el sábado, que ya está lleno. Uno solo para martes y miércoles te llena los huecos." },
      { title: "Cómo se ve una promoción buena", body: "Una sola cosa, con fecha para terminar y qué hacer. Mala: “¡Tenemos muchas ofertas este mes, visítanos!”. Buena: “Martes y miércoles de febrero: wax de cejas por $10. Reserva en…”." },
    ],
    questions: [
      { id: "m_flojos", type: "one", label: "¿Qué día quieres llenar con una oferta?", sms: ["Martes en Pigmentarius: $10 menos en Keratina. Reserva pigmentariuspr.com/reservar?codigo=MARTES10 o llega y di MARTES10."],
        why: "Ella toca el enlace y reserva con el descuento puesto, o llega sin cita y dice el código. El iPad te enseña quién lo usó.", options: ["Solo martes", "Martes y miércoles", "Otro día", "Ninguno"], rec: "Solo martes", other: true },
      { id: "m_promo_serv", type: "many", label: "¿En qué servicios la quieres dar?", why: "Escoge algo que se haga rápido o que deje buena ganancia. No hace falta rebajar lo que ya se vende solo.", options: ["Keratina", "Botox Capilar", "Brazilian Blowout", "Corte", "Color", "Wax de cejas", "Laminado de cejas", "Uñas y pedicura", "Facial", "Láser", "Cualquier servicio"] },
      { id: "m_promo_cuanto", type: "one", label: "¿Cuánto descuento?", options: ["$5 menos", "$10 menos", "$15 menos", "10% menos", "20% menos"], rec: "$10 menos", other: true, why: "$10 en una keratina de $75 es un 13%. En un corte de $25 es un 40%: ahí mejor $5." },
      { id: "m_promo_codigo", type: "text", label: "¿Qué palabra usamos de código?", hint: "Corta y fácil de decir.", placeholder: "Ej.: MARTES10, WINDY, PRINCESA" },
      { id: "m_promo_vez", type: "one", label: "¿Cuántas veces la puede usar cada clienta?", options: ["Una sola vez", "Todos los martes mientras dure"], rec: "Una sola vez" },
      { id: "m_fechas", type: "many", label: "¿En qué fechas quieres hacer algo?", options: ["San Valentín", "Día de las Madres", "Graduaciones y prom", "Verano", "Regreso a clases", "Black Friday", "Navidad", "Aniversario del salón"], why: "Diciembre es tu mes más lleno: ahí conviene mandar “reserva temprano” en vez de un descuento." },
      { id: "m_ideas", type: "many", label: "¿Qué tipo de oferta te gusta más?", options: ["Dinero menos ($10 menos)", "Por ciento menos (10%)", "Un extra gratis (tratamiento con tu color)", "Paquete (color y corte juntos)", "Precio especial para amigas que vienen juntas", "Certificados de regalo"] },
      { id: "m_extra", type: "text", label: "¿Qué extra podrías regalar que te cueste poco?", placeholder: "Ej.: mascarilla, tóner, diseño de cejas" },
      { id: "m_nunca", type: "long", label: "¿Hay algo que nunca quieres rebajar?" },
      { id: "m_apruebo", type: "one", label: "Antes de mandar una promoción:", options: ["Yo la leo y la apruebo", "Roy la aprueba", "Que salga sola"], rec: "Yo la leo y la apruebo" },
    ] },
  { key: "M6", title: "Cómo suenas tú", intro: "Los textos salen con tu nombre, así que deben sonar como tú.",
    questions: [
      { id: "m_tono", type: "one", label: "¿Cuál suena más como tú?", sms: ["A: Hola Carmen, te saluda Windy. Hace tiempito que no sé de ti. Cuando quieras arreglarte el cabello, estoy a la orden.", "B: Hola princesa! Te saluda Windy. Te extraño por el salón, cuándo vienes a verme?", "C: Hola Carmen. Le recordamos que puede reservar su próxima cita en Pigmentarius Salón."],
        options: ["A: cariñosa", "B: bien cercana", "C: formal"], rec: "A: cariñosa" },
      { id: "m_tuyo", type: "long", label: "Escribe cómo tú le dirías a una clienta que venga este mes", placeholder: "Como si le escribieras por WhatsApp" },
      { id: "m_prender", type: "one", label: "¿Con qué empezamos?", why: "Empezar solo con los de citas deja ver que todo sale bien antes de mandar ofertas.", options: ["Solo los textos de citas", "Citas y descuentos automáticos", "Todo"], rec: "Solo los textos de citas" },
      { id: "m_dudas", type: "long", label: "¿Dudas o ideas? Escribe lo que quieras." },
    ] },
];

import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/usePageMeta";

export type LegalSlug = "privacidad" | "cookies" | "terminos" | "accesibilidad";
type Doc = { title: string; desc: string; body: [string, string[]][] };
const EMAIL = "pigmentariusforms@gmail.com";
const PHONE = "(787) 826-1684";

const DOCS: Record<LegalSlug, Record<"es" | "en", Doc>> = {
  privacidad: {
    es: { title: "Política de privacidad", desc: "Cómo Pigmentarius Hair & Brow Salon trata tus datos personales.", body: [
      ["Qué datos recogemos", ["Si nos envías una solicitud de cita, recogemos: nombre, apellido, teléfono o email, servicio, fecha y hora deseadas y tu mensaje. Si tu servicio pide depósito, el pago lo procesa Stripe o ATH Móvil: nosotros guardamos la cantidad y la referencia del pago, nunca los números de tu tarjeta.", "Junto con tu registro al Club o tu solicitud de cita guardamos qué enlace o anuncio te trajo al sitio (por ejemplo, “Instagram” o el nombre de una campaña), sin cookies ni píxeles de seguimiento.", "Si te unes al Club Pigmentarius para tener tu tarjeta de sellos, recogemos tu nombre y tu teléfono móvil (obligatorios) y, si los das, tu email, tu mes de cumpleaños, tu idioma y cómo prefieres pasar tu cita. Con ellos creamos tu tarjeta, registramos tus visitas, sellos y recompensas y te reconocemos en el salón. Los mensajes de texto son opcionales y se piden en una casilla aparte."]],
      ["Cómo se procesan", [`La solicitud se envía mediante una función de nuestro servidor (send-booking, alojada en Supabase) que la reenvía por email a ${EMAIL}.`]],
      ["Para qué y por cuánto tiempo", ["Usamos los datos solo para coordinar tu cita y para llevar tu tarjeta del Club, y los guardamos mientras hagan falta para eso o hasta que nos pidas eliminarlos. No vendemos tus datos ni los compartimos para mercadeo."]],
      ["Terceros", ["Proveedor de hosting del sitio, Supabase (procesamiento del formulario) y Google Maps solo si abres el enlace o cargas el mapa. Los enlaces a Instagram, Facebook y Fresha te llevan a sitios con sus propias políticas.", "Si añades tu tarjeta a Apple Wallet o Google Wallet, Apple o Google reciben lo que la tarjeta muestra: tu nombre, tus sellos y tu recompensa. La tarjeta de Apple Wallet la emite nuestro proveedor FlixIH. Los mensajes de texto se envían por medio de Twilio, que recibe tu número y el mensaje.", "El equipo del salón entra a un panel privado con su correo y contraseña; esa sesión se guarda solo en el navegador del equipo."]],
      ["Mensajes de texto", ["Si te unes al Club Pigmentarius o pides una cita y das tu consentimiento, Pigmentarius Hair & Brow Salon te envía mensajes de texto: confirmaciones y recordatorios de citas, recompensas del Club y ofertas ocasionales. La frecuencia de los mensajes varía. Pueden aplicar tarifas de mensajes y datos de tu proveedor. Responde STOP para dejar de recibirlos o AYUDA para ayuda. El consentimiento no es condición de compra.", `No vendemos ni compartimos tu número de teléfono ni tu consentimiento con terceros para fines de mercadeo. Para preguntas, llama al ${PHONE}.`]],
      ["Tus derechos y cómo pedir que borremos tus datos", [`Puedes pedir acceso, corrección o eliminación de tus datos, incluida tu tarjeta del Club, escribiendo a ${EMAIL} o llamando al ${PHONE}. Dinos el teléfono con el que te registraste. También puedes quitar la tarjeta de tu Wallet en cualquier momento.`]],
      ["Menores", ["Este sitio no está dirigido a menores de 13 años y no recogemos datos de ellos a sabiendas (COPPA)."]],
      ["Estadísticas de visitas", ["Usamos las estadísticas de visitas de Lovable, la plataforma donde está alojado el sitio. No usan cookies, no guardan nada en tu dispositivo, no conservan direcciones IP y no identifican a quien visita. Lovable recoge estos datos para nosotros; la política de privacidad de Lovable (https://lovable.dev/privacy) explica cómo los trata.", "Registran: las páginas visitadas, desde dónde llegaste, tu país, navegador, sistema operativo y tipo de dispositivo, cuánto tiempo te quedas, la velocidad de carga de las páginas, los errores y los botones y enlaces que tocas. Los datos detallados se guardan 90 días y los resúmenes diarios un año.", "Registramos los clics para todas las visitas, salvo que tu navegador envíe la señal Global Privacy Control. Contamos estadísticas básicas para todas las visitas: páginas visitadas, tiempo en la página, velocidad de carga y errores. Esto no usa cookies y no te identifica.", "No usamos publicidad ni píxeles de seguimiento."]],
      ["Cookie del proveedor de hosting", ["Nuestro proveedor de hosting pone una sola cookie estrictamente necesaria. Sirve para que todas las páginas que cargas vengan de la misma versión del sitio. No contiene información sobre ti y vence en un máximo de 7 días."]],
    ]},
    en: { title: "Privacy policy", desc: "How Pigmentarius Hair & Brow Salon handles your personal data.", body: [
      ["What we collect", ["If you send an appointment request we collect: first name, last name, phone or email, service, preferred date and time, and your message. If your service asks for a deposit, Stripe or ATH Móvil processes the payment: we keep the amount and the payment reference, never your card numbers.", "Together with your Club sign-up or booking request we keep which link or ad brought you to the site (for example “Instagram” or a campaign name), with no cookies or tracking pixels.", "If you join the Pigmentarius Club to get your stamp card, we collect your name and mobile phone (required) and, if you give them, your email, birthday month, language and how you prefer to spend your appointment. We use them to create your card, record your visits, stamps and rewards, and recognise you at the salon. Text messages are optional and asked for in a separate box."]],
      ["How it is processed", [`The request is sent through a server function (send-booking, hosted on Supabase) that forwards it by email to ${EMAIL}.`]],
      ["Purpose and retention", ["We use the data only to schedule your appointment and to run your Club card, and keep it as long as needed for that or until you ask us to delete it. We do not sell your data or share it for marketing."]],
      ["Third parties", ["Website hosting, Supabase (form processing) and Google Maps only if you open the link or load the map. Instagram, Facebook and Fresha links lead to sites with their own policies.", "If you add your card to Apple Wallet or Google Wallet, Apple or Google receive what the card shows: your first name, your stamps and your reward. The Apple Wallet card is issued by our provider FlixIH. Text messages are sent through Twilio, which receives your number and the message.", "The salon team signs in to a private panel with email and password; that session is stored only in the browser the team uses."]],
      ["Text messages", ["If you join the Pigmentarius Club or request an appointment and give your consent, Pigmentarius Hair & Brow Salon sends you text messages: appointment confirmations and reminders, Club rewards and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.", `We never sell or share your phone number or your consent with third parties for marketing. Questions? Call ${PHONE}.`]],
      ["Your rights and how to ask us to delete your data", [`Request access, correction or deletion of your data, including your Club card, by emailing ${EMAIL} or calling ${PHONE}. Tell us the phone number you signed up with. You can also remove the card from your Wallet at any time.`]],
      ["Children", ["This site is not directed to children under 13 and we do not knowingly collect their data (COPPA)."]],
      ["Visit statistics", ["We use the visit statistics of Lovable, the platform that hosts this site. They use no cookies, store nothing on your device, don't keep IP addresses and don't identify visitors. Lovable collects this data for us. Lovable's privacy policy (https://lovable.dev/privacy) explains how it handles it.", "They record: the pages visited, where you came from, your country, browser, operating system and device type, how long you stay, how fast pages load, errors, and which buttons and links you click. Detailed data is kept for 90 days and daily summaries for a year.", "We record clicks for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.", "We use no advertising or tracking pixels."]],
      ["Hosting provider cookie", ["Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days."]],
    ]},
  },
  cookies: {
    es: { title: "Política de cookies", desc: "Almacenamiento que usa el sitio de Pigmentarius.", body: [
      ["Solo almacenamiento esencial", ["No usamos cookies de analítica ni publicidad. Nuestro proveedor de hosting pone una sola cookie estrictamente necesaria: sirve para que todas las páginas que cargas vengan de la misma versión del sitio, no contiene información sobre ti y vence en un máximo de 7 días.", "Además, el sitio guarda en tu navegador (localStorage) únicamente: tu preferencia de idioma, tu preferencia de tema y, si aplica, tu elección de consentimiento, el enlace o anuncio por el que llegaste (30 días) y el enlace de tu tarjeta del Club."]],
      ["Cómo borrarlo", ["Puedes borrarlo en la configuración de tu navegador en cualquier momento."]],
    ]},
    en: { title: "Cookie policy", desc: "Storage used by the Pigmentarius website.", body: [
      ["Essential storage only", ["We use no analytics or advertising cookies. Our hosting provider sets one strictly necessary cookie: it makes sure every page you load comes from the same version of the site, holds no information about you and expires within 7 days.", "Besides that, the site stores in your browser (localStorage) only: your language preference, your theme preference and, if applicable, your consent choice, the link or ad you arrived from (30 days) and your Club card link."]],
      ["How to clear it", ["You can clear it in your browser settings at any time."]],
    ]},
  },
  terminos: {
    es: { title: "Términos de uso", desc: "Términos de uso del sitio de Pigmentarius Hair & Brow Salon.", body: [
      ["Sitio informativo", ["Este sitio es informativo. La disponibilidad y los precios de los servicios se confirman en consulta."]],
      ["Microblading, maquillaje permanente y láser", ["Los resultados varían por persona. Se realiza una consulta y se completa un formulario de consentimiento informado en el salón. Los clientes deben tener 18 años o más (o venir con su tutor donde la ley lo permita). Las contraindicaciones se revisan en el salón. No hacemos afirmaciones médicas ni garantizamos resultados."]],
      ["Mensajes de texto", ["Si te unes al Club Pigmentarius o pides una cita y das tu consentimiento, Pigmentarius Hair & Brow Salon te envía mensajes de texto: confirmaciones y recordatorios de citas, recompensas del Club y ofertas ocasionales. La frecuencia de los mensajes varía. Pueden aplicar tarifas de mensajes y datos de tu proveedor. Responde STOP para dejar de recibirlos o AYUDA para ayuda. El consentimiento no es condición de compra.", `No vendemos ni compartimos tu número de teléfono ni tu consentimiento con terceros para fines de mercadeo. Para preguntas, llama al ${PHONE}.`]],
      ["Reseñas", ["Las reseñas mostradas son reseñas reales de Google."]],
      ["Fotos", [`Las fotos son propiedad de Pigmentarius. Las fotos de clientes y de antes y después se muestran con su permiso; cualquier cliente puede pedir que se retire su foto escribiendo a ${EMAIL}.`]],
      ["Ley aplicable", ["Estos términos se rigen por las leyes de Puerto Rico."]],
    ]},
    en: { title: "Terms of use", desc: "Terms of use for the Pigmentarius Hair & Brow Salon website.", body: [
      ["Informational site", ["This site is informational. Service availability and prices are confirmed on consultation."]],
      ["Microblading, permanent makeup and laser", ["Results vary by person. A consultation and an informed-consent form are completed at the salon. Clients must be 18 or older (or accompanied by a guardian where the law allows). Contraindications are reviewed on site. We make no medical claims or guarantees."]],
      ["Text messages", ["If you join the Pigmentarius Club or request an appointment and give your consent, Pigmentarius Hair & Brow Salon sends you text messages: appointment confirmations and reminders, Club rewards and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.", `We never sell or share your phone number or your consent with third parties for marketing. Questions? Call ${PHONE}.`]],
      ["Reviews", ["Reviews shown are real Google reviews."]],
      ["Photos", [`Photos belong to Pigmentarius. Client and before/after photos are shown with permission; any client may request removal by emailing ${EMAIL}.`]],
      ["Governing law", ["These terms are governed by the laws of Puerto Rico."]],
    ]},
  },
  accesibilidad: {
    es: { title: "Declaración de accesibilidad", desc: "Compromiso de accesibilidad de Pigmentarius (WCAG 2.1 AA).", body: [
      ["Nuestro compromiso", ["Buscamos que este sitio cumpla con las pautas WCAG 2.1 nivel AA y lo revisamos de forma continua."]],
      ["Contacto", [`Si encuentras una barrera, llama al ${PHONE} o escribe a ${EMAIL}. Respondemos en un máximo de 2 días laborables.`]],
    ]},
    en: { title: "Accessibility statement", desc: "Pigmentarius accessibility commitment (WCAG 2.1 AA).", body: [
      ["Our commitment", ["We aim for this site to meet WCAG 2.1 level AA and review it continuously."]],
      ["Contact", [`If you find a barrier, call ${PHONE} or email ${EMAIL}. We respond within 2 business days.`]],
    ]},
  },
};

const Legal = ({ slug }: { slug: LegalSlug }) => {
  const { lang } = useLanguage();
  const doc = DOCS[slug][lang === "en" ? "en" : "es"];
  usePageMeta(`${doc.title} | Pigmentarius Hair & Brow Salon`, doc.desc, `/${slug}`);
  return (
    <div style={{ background: "var(--cream)", color: "var(--ink)" }}>
      <Navbar />
      <main id="main" className="max-w-3xl mx-auto px-5 md:px-6 pb-20" style={{ paddingTop: "calc(var(--nav-h) + 40px)" }}>
        <Link to="/" className="text-sm link-hover" style={{ color: "var(--ink-mid)" }}>← {lang === "es" ? "Inicio" : "Home"}</Link>
        <h1 className="display mt-6 mb-10" style={{ fontSize: "clamp(2.5rem, 6vw, 4rem)" }}>{doc.title}</h1>
        {doc.body.map(([h, ps]) => (
          <section key={h} className="mb-6">
            <h2 className="font-serif text-2xl mb-2" style={{ fontWeight: 500 }}>{h}</h2>
            {ps.map((p) => <p key={p} className="leading-relaxed mb-3" style={{ color: "var(--ink-mid)" }}>{p}</p>)}
          </section>
        ))}
        <p className="text-sm mt-10" style={{ color: "var(--ink-mid)" }}>{lang === "es" ? "Actualizado" : "Updated"}: 2026-12-23</p>
      </main>
      <Footer />
    </div>
  );
};

export default Legal;

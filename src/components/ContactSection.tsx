import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, HOURS, salonStatus } from "@/lib/home-content";

/** Visit: where it is, when it's open, and the phone number as big as the headline. */
const ContactSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const status = salonStatus();

  return (
    <section id="contacto" className="py-20 md:py-32" style={{ background: "var(--cream)" }}>
      <div className="wrap">
        <a href={FACTS.tel} className="visit-phone display tnum block" aria-label={es ? `Llamar al ${FACTS.phone}` : `Call ${FACTS.phone}`} style={{ fontSize: "clamp(2.9rem, 11.5vw, 10rem)", lineHeight: 0.95, letterSpacing: "-0.03em" }}>
          {FACTS.phone}
        </a>
        <p className="mt-4 md:mt-6" style={{ color: "var(--ink-mid)" }}>{es ? "Llama para reservar o preguntar precios." : "Call to book or ask about prices."}</p>

        <div className="grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-10 mt-12 md:mt-20 pt-10" style={{ borderTop: "1px solid var(--line)" }}>
          <div className="col-span-12 md:col-span-4">
            <h2 className="label">{es ? "Visítanos" : "Visit us"}</h2>
            <address className="not-italic mt-4 font-serif" style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)", lineHeight: 1.2, fontWeight: 500 }}>
              {FACTS.street}<br />{FACTS.city}
            </address>
            <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="tlink mt-5">{es ? "Cómo llegar" : "Get directions"}</a>
          </div>

          <div className="col-span-12 md:col-span-4">
            <h2 className="label">{es ? "Horario" : "Hours"}</h2>
            <table className="mt-4 w-full tnum" style={{ maxWidth: 340 }}>
              <tbody>
                {HOURS.map((h) => {
                  const today = h.days.includes(status.today);
                  return (
                    <tr key={h.label.es} style={{ fontWeight: today ? 700 : 400, color: today ? "var(--ink)" : "var(--ink-mid)" }}>
                      <th scope="row" className="text-left py-1.5 pr-4 font-[inherit]">{h.label[lang]}</th>
                      <td className="text-right py-1.5 whitespace-nowrap">{h.time[lang]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="flex items-center gap-2.5 mt-4 text-sm font-medium" style={{ color: "var(--ink-mid)" }}>
              <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{ background: status.open ? "#1E8A4C" : "var(--ink-light)" }} />
              {status.text[lang]}
            </p>
          </div>

          <div className="col-span-12 md:col-span-4 flex flex-col items-start">
            <h2 className="label">{es ? "Tu cita" : "Your appointment"}</h2>
            <p className="mt-4" style={{ color: "var(--ink-mid)", maxWidth: "30ch" }}>
              {es ? "Dinos qué servicio quieres y qué día te conviene. Te confirmamos por texto." : "Tell us the service you want and the day that suits you. We confirm by text."}
            </p>
            <Link to="/reservar" className="btn mt-6">{es ? "Reservar cita" : "Book appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
            <div className="flex gap-6 mt-8">
              <a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="tlink">Instagram</a>
              <a href={FACTS.facebook} target="_blank" rel="noopener noreferrer" className="tlink">Facebook</a>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .visit-phone { transition: color 200ms ease; }
        @media (hover: hover) and (pointer: fine) { .visit-phone:hover { color: var(--pink); } }
      `}</style>
    </section>
  );
};

export default ContactSection;

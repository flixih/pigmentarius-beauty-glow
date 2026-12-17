import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, HOURS, salonStatus } from "@/lib/home-content";
import Rise from "@/components/Rise";

/** Visit: the phone number as big as a headline, then where and when. */
const ContactSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const status = salonStatus();

  return (
    <section id="contacto" data-theme="teal" className="pt-24 md:pt-40 pb-20 md:pb-32">
      <div className="wrap">
        <p className="settle script" style={{ fontSize: "clamp(1.5rem, 3vw, 2.6rem)" }}>{es ? "Llámanos, te esperamos" : "Call us, we're waiting for you"}</p>
        <a href={FACTS.tel} aria-label={es ? `Llamar al ${FACTS.phone}` : `Call ${FACTS.phone}`} className="visit-phone block mt-2">
          <Rise as="p" className="display tnum c-accent" style={{ fontSize: "clamp(2.4rem, 10.6vw, 11.5rem)", lineHeight: 0.9, letterSpacing: "-0.035em", whiteSpace: "nowrap" }} lines={[FACTS.phone]} />
        </a>

        <div className="grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-12 mt-14 md:mt-24 pt-10" style={{ borderTop: "1.5px solid var(--fg)" }}>
          <div className="settle col-span-12 md:col-span-4">
            <h2 className="label">{es ? "Visítanos" : "Visit us"}</h2>
            <address className="not-italic mt-4 font-serif" style={{ fontSize: "clamp(1.45rem, 2.3vw, 2rem)", lineHeight: 1.12, fontWeight: 700, letterSpacing: "-0.015em", textWrap: "balance" }}>
              {FACTS.street}<br />{FACTS.city}
            </address>
            <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="tlink mt-6">{es ? "Cómo llegar" : "Get directions"}</a>
          </div>

          <div className="settle col-span-12 md:col-span-4" style={{ ["--d" as string]: 1 }}>
            <h2 className="label">{es ? "Horario" : "Hours"}</h2>
            <table className="mt-4 w-full tnum" style={{ maxWidth: 360 }}>
              <tbody>
                {HOURS.map((h) => {
                  const today = h.days.includes(status.today);
                  return (
                    <tr key={h.label.es} style={{ fontWeight: today ? 700 : 400, color: today ? "var(--fg)" : "var(--fg2)" }}>
                      <th scope="row" className="text-left py-1.5 pr-4 font-[inherit]">{h.label[lang]}</th>
                      <td className="text-right py-1.5 whitespace-nowrap">{h.time[lang]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="flex items-center gap-2.5 mt-5 label" style={{ color: "var(--fg)" }}>
              <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{ background: status.open ? "#5BE08D" : "var(--accent)" }} />
              {status.text[lang]}
            </p>
          </div>

          <div className="settle col-span-12 md:col-span-4 flex flex-col items-start" style={{ ["--d" as string]: 2 }}>
            <h2 className="label">{es ? "Tu cita" : "Your appointment"}</h2>
            <p className="mt-4" style={{ color: "var(--fg2)", maxWidth: "30ch" }}>
              {es ? "Dinos qué servicio quieres y qué día te conviene. Te confirmamos por texto." : "Tell us the service you want and the day that suits you. We confirm by text."}
            </p>
            <Link to="/reservar" className="btn mt-7">{es ? "Reservar cita" : "Book appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
            <div className="flex gap-7 mt-9">
              <a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="tlink">Instagram</a>
              <a href={FACTS.facebook} target="_blank" rel="noopener noreferrer" className="tlink">Facebook</a>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .visit-phone .display { transition: color 260ms ease; }
        @media (hover: hover) and (pointer: fine) { .visit-phone:hover .display { color: var(--fg); } }
      `}</style>
    </section>
  );
};

export default ContactSection;

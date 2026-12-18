import { ArrowRight, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, HOURS, salonStatus } from "@/lib/home-content";

/** Visit: address, hours, phone and a map, all in one place. */
const ContactSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const status = salonStatus();

  return (
    <section id="contacto" className="sec sec-dark">
      <div className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-12 items-stretch">
        <div className="settle col-span-12 lg:col-span-6">
          <p className="kicker">{es ? "Visítanos" : "Visit us"}</p>
          <h2 className="display h2 mt-3">{es ? <>Te esperamos en <em>Añasco</em></> : <>We’re waiting for you in <em>Añasco</em></>}</h2>

          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7">
            <div>
              <dt className="kicker">{es ? "Dirección" : "Address"}</dt>
              <dd className="mt-2">{FACTS.street}<br />{FACTS.city}</dd>
            </div>
            <div>
              <dt className="kicker">{es ? "Teléfono" : "Phone"}</dt>
              <dd className="mt-2"><a href={FACTS.tel} className="font-serif tnum inline-flex items-center min-h-[44px]" style={{ fontSize: "1.6rem", fontWeight: 600 }}>{FACTS.phone}</a></dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="kicker">{es ? "Horario" : "Hours"}</dt>
              <dd className="mt-2">
                <table className="w-full tnum" style={{ maxWidth: 380 }}>
                  <tbody>
                    {HOURS.map((h) => {
                      const today = h.days.includes(status.today);
                      return (
                        <tr key={h.label.es} style={{ fontWeight: today ? 700 : 400, color: today ? "var(--fg)" : "var(--fg2)" }}>
                          <th scope="row" className="text-left py-1 pr-4 font-[inherit]">{h.label[lang]}</th>
                          <td className="text-right py-1 whitespace-nowrap">{h.time[lang]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="flex items-center gap-2.5 mt-3 font-medium">
                  <span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: status.open ? "#58D68D" : "#B89AA6" }} />{status.text[lang]}
                </p>
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3 mt-9">
            <Link to="/reservar" className="btn">{es ? "Reserva tu cita" : "Book your appointment"}<ArrowRight size={17} aria-hidden="true" /></Link>
            <a href={FACTS.tel} className="btn btn-line"><Phone size={16} aria-hidden="true" />{es ? "Llamar" : "Call"}</a>
            <a href={FACTS.maps} target="_blank" rel="noopener noreferrer" className="btn btn-line"><MapPin size={16} aria-hidden="true" />{es ? "Cómo llegar" : "Directions"}</a>
          </div>
        </div>

        <div className="settle col-span-12 lg:col-span-6" style={{ ["--d" as string]: 1 }}>
          <div className="map-frame h-full min-h-[320px] lg:min-h-[460px] overflow-hidden" style={{ borderRadius: 8, background: "var(--berry-deep)" }}>
            <iframe title={es ? "Mapa: Pigmentarius en Plaza del Valle Mall, Añasco" : "Map: Pigmentarius at Plaza del Valle Mall, Añasco"}
              src="https://www.google.com/maps?q=18.2992483,-67.1669118&z=16&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full min-h-[320px] lg:min-h-[460px] block" style={{ border: 0 }} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;

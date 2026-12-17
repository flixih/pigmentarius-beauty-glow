import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { WINDY } from "@/lib/home-content";

const FounderSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";

  return (
    <section id="nosotros" className="sec sec-paper">
      <div className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-10 items-center">
        <div className="settle col-span-12 md:col-span-5">
          <div className="relative max-w-[460px] mx-auto md:mx-0">
            <span aria-hidden="true" className="absolute inset-0 -translate-x-3 translate-y-3 md:-translate-x-4 md:translate-y-4" style={{ borderRadius: 8, boxShadow: "inset 0 0 0 1.5px var(--gold-dark)" }} />
            <div className="photo relative aspect-[4/5]" style={{ borderRadius: 8 }}>
              <img src={WINDY.atWork} alt={es ? "Windy Arroyo trabajando el cabello de una clienta" : "Windy Arroyo working on a client's hair"} loading="lazy" />
            </div>
          </div>
        </div>

        <div className="settle col-span-12 md:col-span-7" style={{ ["--d" as string]: 1 }}>
          <p className="kicker">{es ? "Quién te atiende" : "Who takes care of you"}</p>
          <h2 className="display h2 mt-3">{es ? <>Windy Arroyo, <em>más de 20 años</em> de experiencia</> : <>Windy Arroyo, <em>over 20 years</em> of experience</>}</h2>
          <div className="mt-6 space-y-4 prose-p">
            <p>{es
              ? "Wildaliz “Windy” Arroyo es la mente y el corazón detrás de Pigmentarius Hair & Brow Salon en Añasco. Ha construido un espacio donde cada clienta es tratada con cariño, profesionalismo y pasión."
              : "Wildaliz “Windy” Arroyo is the mind and heart behind Pigmentarius Hair & Brow Salon in Añasco. She has built a space where every client is treated with warmth, professionalism and passion."}</p>
            <p>{es
              ? "Es especialista certificada en microblading, maquillaje permanente y coloración avanzada. Sus clientas viajan desde estados como Pennsylvania solo para estar en sus manos."
              : "She is a certified specialist in microblading, permanent makeup and advanced color. Clients travel from as far as Pennsylvania just to be in her hands."}</p>
          </div>
          <p className="script mt-7 pl-5" style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)", lineHeight: 1.25, maxWidth: "24em", borderLeft: "3px solid var(--pink)" }}>
            {es ? "“Desde el primer contacto, cada clienta es recibida como una princesa.”" : "“From the very first contact, every client is welcomed like a princess.”"}
          </p>
          <Link to="/reservar" className="btn mt-9">{es ? "Reservar con Windy" : "Book with Windy"}<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
};

export default FounderSection;

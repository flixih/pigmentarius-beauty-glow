import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { WINDY } from "@/lib/home-content";

/** Windy. Her studio portrait is shot on black, so the whole section goes black and she stands in it. */
const FounderSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";

  return (
    <section id="nosotros" className="relative overflow-hidden" style={{ background: "var(--night)", color: "var(--cream)" }}>
      <div className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16">
        <div className="col-span-12 lg:col-span-5 lg:order-1 order-2 flex items-end justify-center lg:justify-start">
          <img src={WINDY.portrait} alt={es ? "Wildaliz “Windy” Arroyo, fundadora de Pigmentarius" : "Wildaliz “Windy” Arroyo, founder of Pigmentarius"}
            loading="lazy" className="block w-full h-auto max-w-[420px] lg:max-w-[520px]"
            style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 12%)", maskImage: "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 12%)", WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />
        </div>

        <div className="col-span-12 lg:col-span-7 order-1 lg:order-2 pt-20 md:pt-32 lg:pb-32 flex flex-col justify-center">
          <h2 className="display" style={{ fontSize: "clamp(3.4rem, 9vw, 6rem)", lineHeight: 0.92 }}>
            Windy <em>Arroyo</em>
          </h2>
          <p className="label mt-5" style={{ color: "rgba(255,252,250,0.7)" }}>{es ? "Fundadora y dueña de Pigmentarius" : "Founder and owner of Pigmentarius"}</p>

          <div className="mt-8 space-y-5" style={{ color: "rgba(255,252,250,0.82)", maxWidth: "56ch" }}>
            <p>{es
              ? "Wildaliz “Windy” Arroyo es la mente y el corazón detrás de Pigmentarius Hair & Brow Salon en Añasco. Con más de 20 años de experiencia, ha construido un espacio donde cada clienta es tratada con cariño, profesionalismo y pasión."
              : "Wildaliz “Windy” Arroyo is the mind and heart behind Pigmentarius Hair & Brow Salon in Añasco. With over 20 years of experience, she has built a space where every client is treated with warmth, professionalism and passion."}</p>
            <p>{es
              ? "Es especialista certificada en microblading, maquillaje permanente y coloración avanzada. Sus clientas viajan desde estados como Pennsylvania solo para estar en sus manos."
              : "She is a certified specialist in microblading, permanent makeup and advanced color. Clients travel from as far as Pennsylvania just to be in her hands."}</p>
          </div>

          <p className="font-serif mt-9" style={{ fontSize: "clamp(1.5rem, 2.8vw, 2.25rem)", fontStyle: "italic", lineHeight: 1.15, maxWidth: "20em", textWrap: "balance" }}>
            {es ? "“Desde el primer contacto, cada clienta es recibida como una princesa.”" : "“From the very first contact, every client is welcomed like a princess.”"}
          </p>

          <div className="mt-10 mb-4 lg:mb-0">
            <Link to="/reservar" className="btn btn-paper">{es ? "Reservar con Windy" : "Book with Windy"}<ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FounderSection;

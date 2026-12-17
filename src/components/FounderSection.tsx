import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { WINDY } from "@/lib/home-content";
import Rise from "@/components/Rise";

const fade = "linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 12%)";

/** Windy. Her studio portrait is shot on black, so the whole page goes black and she stands in it. */
const FounderSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";

  return (
    <section id="nosotros" data-theme="night" className="relative overflow-hidden pt-24 md:pt-36"
      style={{ background: "#090706", color: "#FFF5EC", ["--bg" as string]: "#090706", ["--fg" as string]: "#FFF5EC", ["--fg2" as string]: "#CDBFBB", ["--accent" as string]: "#FF3D9A", ["--rule" as string]: "rgba(255,245,236,0.2)" }}>
      <div className="wrap">
        <Rise className="display" style={{ fontSize: "clamp(3.6rem, 15.5vw, 16rem)", lineHeight: 0.82 }}
          lines={[<>Windy</>, <span className="block lg:pl-[18vw]"><em className="c-accent">Arroyo</em></span>]} />
      </div>

      <div className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16 mt-10 lg:-mt-[9vw]">
        <div className="col-span-12 lg:col-span-5 order-2 lg:order-1 flex items-end justify-center lg:justify-start">
          <img src={WINDY.portrait} alt={es ? "Wildaliz “Windy” Arroyo, fundadora de Pigmentarius" : "Wildaliz “Windy” Arroyo, founder of Pigmentarius"}
            loading="lazy" className="block w-full h-auto max-w-[440px] lg:max-w-[560px]"
            style={{ WebkitMaskImage: fade, maskImage: fade, WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />
        </div>

        <div className="col-span-12 lg:col-span-6 lg:col-start-7 order-1 lg:order-2 lg:pt-[13vw] pb-6 lg:pb-32">
          <p className="settle label" style={{ color: "var(--fg)" }}>{es ? "Fundadora y dueña · más de 20 años" : "Founder and owner · over 20 years"}</p>
          <div className="mt-7 space-y-5" style={{ color: "var(--fg2)", maxWidth: "54ch", fontSize: "1.125rem" }}>
            <p className="settle">{es
              ? "Wildaliz “Windy” Arroyo es la mente y el corazón detrás de Pigmentarius Hair & Brow Salon en Añasco. Ha construido un espacio donde cada clienta es tratada con cariño, profesionalismo y pasión."
              : "Wildaliz “Windy” Arroyo is the mind and heart behind Pigmentarius Hair & Brow Salon in Añasco. She has built a space where every client is treated with warmth, professionalism and passion."}</p>
            <p className="settle" style={{ ["--d" as string]: 1 }}>{es
              ? "Es especialista certificada en microblading, maquillaje permanente y coloración avanzada. Sus clientas viajan desde estados como Pennsylvania solo para estar en sus manos."
              : "She is a certified specialist in microblading, permanent makeup and advanced color. Clients travel from as far as Pennsylvania just to be in her hands."}</p>
          </div>
          <p className="settle script mt-10" style={{ fontSize: "clamp(1.6rem, 3vw, 2.6rem)", lineHeight: 1.12, maxWidth: "18em", textWrap: "balance", ["--d" as string]: 2 }}>
            {es ? "“Desde el primer contacto, cada clienta es recibida como una princesa.”" : "“From the very first contact, every client is welcomed like a princess.”"}
          </p>
          <div className="settle mt-10" style={{ ["--d" as string]: 3 }}>
            <Link to="/reservar" className="btn">{es ? "Reservar con Windy" : "Book with Windy"}<ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FounderSection;

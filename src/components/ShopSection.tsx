import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS } from "@/lib/home-content";
import Rise from "@/components/Rise";

const ShopSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";

  const products = [
    { name: { es: "Reparación capilar", en: "Hair repair" }, desc: { es: "Mascarillas, aceites y tratamientos de uso profesional para mantener tu cabello en casa.", en: "Masks, oils and professional-grade treatments to maintain your hair at home." } },
    { name: { es: "Mantenimiento de keratina", en: "Keratin maintenance" }, desc: { es: "Shampoos y acondicionadores sin sal para prolongar los resultados de tu keratina.", en: "Salt-free shampoos and conditioners to extend your keratin results." } },
    { name: { es: "Protección del color", en: "Color protection" }, desc: { es: "Protege la vibrancia y la intensidad de tu color entre visitas al salón.", en: "Protect the vibrancy of your color between salon visits." } },
    { name: { es: "Mascarillas capilares", en: "Hair masks" }, desc: { es: "Hidratación profunda y nutrición para todo tipo de cabello, especialmente el rizado.", en: "Deep hydration for all hair types, especially curly." } },
    { name: { es: "Estilizado", en: "Styling" }, desc: { es: "Cremas, geles y sprays profesionales para lograr el estilo en casa.", en: "Professional creams, gels and sprays to get the style at home." } },
  ];

  return (
    <section id="tienda" data-theme="cream" className="py-24 md:py-36">
      <div className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-10">
        <div className="col-span-12 lg:col-span-5">
          <Rise className="display" style={{ fontSize: "clamp(2.6rem, 5.6vw, 5.4rem)" }}
            lines={es ? ["Lleva el", "salón", "a tu casa."] : ["Bring the", "salon", "home."]} />
          <p className="prose-p mt-6" style={{ maxWidth: "40ch" }}>
            {es
              ? "Los mismos productos que usamos en el salón, disponibles para ti. Escríbenos o llámanos para disponibilidad."
              : "The same products we use in the salon, available for you. Message or call us for availability."}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-8">
            <a href={FACTS.instagram} target="_blank" rel="noopener noreferrer" className="btn">{es ? "Escribir por Instagram" : "Message on Instagram"}</a>
            <Link to="/tienda" className="tlink">{es ? "Ver la tienda" : "See the shop"}</Link>
          </div>
        </div>

        <ul className="col-span-12 lg:col-span-7" style={{ borderBottom: "1.5px solid var(--fg)" }}>
          {products.map((p) => (
            <li key={p.name.es} className="grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-8 gap-y-1 py-5" style={{ borderTop: "1.5px solid var(--fg)" }}>
              <h3 className="font-serif" style={{ fontSize: "clamp(1.3rem, 2vw, 1.7rem)", fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.015em" }}>{p.name[lang]}</h3>
              <p className="text-[0.9375rem]" style={{ color: "var(--fg2)" }}>{p.desc[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default ShopSection;

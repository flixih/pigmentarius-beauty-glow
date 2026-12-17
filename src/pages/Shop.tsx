import { Link } from "react-router-dom";
import { ArrowLeft, Check, ExternalLink } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { usePageMeta } from "@/hooks/usePageMeta";
import ledMask from "@/assets/led-mask.jpg";

// Price and rating are not shown here: they change on Amazon and would go stale.
const product = {
  name: { es: "Máscara LED de terapia de luz roja", en: "Red light therapy LED mask" },
  description: {
    es: "Máscara facial LED portátil con 4 modos de luz, roja e infrarroja, batería recargable, control remoto y temporizador. Para usar en casa o de viaje.",
    en: "Portable LED face mask with 4 light modes, red and infrared, rechargeable battery, remote control and timer. For use at home or while traveling.",
  },
  features: {
    es: ["4 modos de terapia de luz", "Batería recargable de 2000 mAh", "Control remoto incluido", "400 LEDs", "Infrarrojo 850 nm y luz roja", "Temporizador"],
    en: ["4 light therapy modes", "2000 mAh rechargeable battery", "Remote control included", "400 LEDs", "850 nm infrared and red light", "Timer"],
  },
  url: "https://www.amazon.com/NVBOTY-LED-light-therapy-mask/dp/B0DGTFQNKJ/",
};

const Shop = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  usePageMeta("Tienda | Pigmentarius Hair & Brow Salon", "Productos de belleza recomendados por Pigmentarius Hair & Brow Salon en Añasco, Puerto Rico.", "/tienda");

  return (
    <div style={{ background: "var(--cream)", minHeight: "100vh" }}>
      <Navbar />
      <main id="main" style={{ paddingTop: "var(--nav-h)" }}>
        <div className="wrap pt-10 md:pt-16 pb-16 md:pb-24">
          <Link to="/" className="tlink text-sm"><ArrowLeft size={15} aria-hidden="true" />{es ? "Inicio" : "Home"}</Link>
          <h1 className="display mt-8" style={{ fontSize: "clamp(2.75rem, 8vw, 6rem)" }}>
            {es ? <>Lo que <em>recomendamos</em></> : <>What we <em>recommend</em></>}
          </h1>
          <p className="prose-p mt-5">
            {es ? "Productos que usamos o recomendamos para cuidarte en casa entre visitas." : "Products we use or recommend for caring for yourself at home between visits."}
          </p>

          <article className="grid md:grid-cols-2 gap-10 md:gap-16 mt-12 md:mt-16 items-center">
            <div className="photo overflow-hidden" style={{ borderRadius: 6, background: "var(--paper)" }}>
              <img src={ledMask} alt={product.name[lang]} className="w-full h-auto object-cover aspect-square" loading="lazy" />
            </div>
            <div>
              <h2 className="display" style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.8rem)" }}>{product.name[lang]}</h2>
              <p className="prose-p mt-4">{product.description[lang]}</p>
              <ul className="mt-6 space-y-2">
                {product.features[lang].map((f) => (
                  <li key={f} className="flex items-center gap-2" style={{ color: "var(--ink)" }}>
                    <Check size={16} aria-hidden="true" style={{ color: "var(--pink-dark)", flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <a className="btn" href={product.url} target="_blank" rel="noopener noreferrer">
                  {es ? "Ver precio en Amazon" : "See price on Amazon"} <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
              <p className="text-sm mt-3" style={{ color: "var(--ink-mid)" }}>
                {es ? "Se abre Amazon para ver el precio actual y comprar." : "Opens Amazon to see the current price and buy."}
              </p>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Shop;

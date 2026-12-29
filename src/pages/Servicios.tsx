import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Phone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { usePageMeta } from "@/hooks/usePageMeta";

// Real Pigmentarius photos
import svcKeratina     from "@/assets/svc-keratina.webp";
import svcMicroblading from "@/assets/svc-microblading.webp";
import svcCejas        from "@/assets/svc-cejas.webp";
import svcLaser        from "@/assets/svc-laser.webp";
import pg01 from "@/assets/pg-01.webp";
import pg02 from "@/assets/pg-02.webp";
import pg03 from "@/assets/pg-03.webp";
import pg04 from "@/assets/pg-04.webp";
import pg05 from "@/assets/pg-05.webp";
import pg06 from "@/assets/pg-06.webp";
import pg07 from "@/assets/pg-07.webp";
import pg08 from "@/assets/pg-08.webp";
import pg09 from "@/assets/pg-09.webp";
import catLaser from "@/assets/laser-treatment.webp";
import catNails from "@/assets/svc-pedicura.webp";
import { SRCSET } from "@/lib/image-sizes";

const Servicios = () => {
  const { lang } = useLanguage();
  usePageMeta("Servicios | Pigmentarius Hair & Brow Salon, Añasco PR", "Cabello, cejas, microblading, maquillaje permanente, depilación láser, uñas y facial en Añasco, PR. Precios y reservas en línea.", "/servicios");

  const allServices = [
    {
      category: { es: "Cabello", en: "Hair" },
      items: [
        { photo: pg02,         name: { es: "Corte de Cabello",         en: "Haircut"              }, price: { es: "$25 – $35", en: "$25 – $35" }, desc: { es: "Especialistas en rizado, liso, fino o grueso.",                        en: "Specialists in curly, straight, fine or thick hair."            } },
        { photo: pg04,         name: { es: "Coloración",               en: "Hair Color"            }, price: { es: "Desde $65", en: "From $65" }, desc: { es: "Color vibrante con productos profesionales.",                           en: "Vibrant color with professional products."                      } },
        { photo: pg03,         name: { es: "Highlights",               en: "Highlights"            }, price: { es: "Desde $85", en: "From $85" }, desc: { es: "Mechas de aspecto natural.",                                           en: "Natural-looking highlights."                                    } },
        { photo: pg03,         name: { es: "Balayage",                 en: "Balayage"              }, price: { es: "Desde $110", en: "From $110" }, desc: { es: "Color pintado a mano. Toma más de 4 horas y requiere depósito.",        en: "Hand-painted color. Takes over 4 hours and requires a deposit." } },
        { photo: svcKeratina,  name: { es: "Keratina",                 en: "Keratin Treatment"     }, price: { es: "$75 – $150", en: "$75 – $150" }, desc: { es: "Ayuda a controlar el frizz con la humedad de PR.",                     en: "Helps control frizz in PR's humid climate."                     } },
        { photo: pg01,         name: { es: "Botox Capilar",            en: "Hair Botox"            }, price: { es: "Desde $85", en: "From $85" }, desc: { es: "Rejuvenecimiento profundo con colágeno.",                              en: "Deep rejuvenation with collagen for silky hair."                } },
        { photo: pg05,         name: { es: "Cirugía Plástica Capilar", en: "Hair Repair Treatment" }, price: { es: "Desde $180", en: "From $180" }, desc: { es: "Tratamiento intensivo para cabello muy dañado.",                       en: "Intensive repair for severely damaged hair."                    } },
        { photo: pg06,         name: { es: "Brazilian Blowout",        en: "Brazilian Blowout"     }, price: { es: "Desde $99", en: "From $99" }, desc: { es: "Alisado suave y duradero con brillo intenso.",                         en: "Smooth, long-lasting straightening with intense shine."         } },
      ],
    },
    {
      category: { es: "Cejas & Maquillaje Permanente", en: "Brows & Permanent Makeup" },
      items: [
        { photo: svcMicroblading, name: { es: "Microblading",                 en: "Microblading"         }, price: { es: "Desde $270", en: "From $270" }, desc: { es: "Trazos ultra finos semi-permanentes. Retoque incluido.", en: "Ultra-fine semi-permanent strokes. Touch-up included."  } },
        { photo: svcCejas,        name: { es: "Wax y Diseño de Cejas",        en: "Brow Wax & Design"    }, price: { es: "$13", en: "$13" }, desc: { es: "Diseño con cera que enmarca tu rostro.",              en: "Wax design that frames your face."                       } },
        { photo: svcCejas,        name: { es: "Laminado de Cejas",            en: "Brow Lamination"      }, price: { es: "$65", en: "$65" }, desc: { es: "Cejas peinadas y fijadas para que se vean más llenas.", en: "Brows brushed up and set to look fuller."              } },
        { photo: svcCejas,        name: { es: "Cejas Permanentes",            en: "Permanent Brows"      }, price: { es: "$270", en: "$270" }, desc: { es: "Cejas tradicionales de maquillaje permanente.",      en: "Traditional permanent makeup brows."                    } },
        { photo: svcCejas,        name: { es: "Retoque de Cejas",             en: "Brow Touch-Up"        }, price: { es: "$175", en: "$175" }, desc: { es: "Retoque para cejas permanentes que ya tienes.",       en: "Touch-up for permanent brows you already have."         } },
        { photo: svcMicroblading, name: { es: "Delineado Permanente",         en: "Permanent Eyeliner"   }, price: { es: "$175", en: "$175" }, desc: { es: "Ojos definidos sin maquillaje diario.",               en: "Defined eyes without daily makeup."                     } },
      ],
    },
    {
      category: { es: "Depilación Láser", en: "Laser Hair Removal" },
      items: [
        { photo: svcLaser, name: { es: "Rostro Completo",   en: "Full Face"       }, price: { es: "Desde $50", en: "From $50" }, desc: { es: "Tratamiento completo de rostro.",              en: "Full face laser treatment."               } },
        { photo: svcLaser, name: { es: "Bigote",            en: "Upper Lip"       }, price: { es: "$25", en: "$25" }, desc: { es: "Depilación láser del labio superior.",         en: "Laser hair removal on the upper lip."     } },
        { photo: svcLaser, name: { es: "Mentón",            en: "Chin"            }, price: { es: "$25", en: "$25" }, desc: { es: "Depilación láser del mentón.",                 en: "Laser hair removal on the chin."          } },
        { photo: svcLaser, name: { es: "Axilas",            en: "Underarms"       }, price: { es: "$30", en: "$30" }, desc: { es: "Depilación láser de axilas.",                  en: "Laser hair removal on the underarms."     } },
        { photo: svcLaser, name: { es: "Piernas Completas", en: "Full Legs"       }, price: { es: "Desde $150", en: "From $150" }, desc: { es: "Depilación láser de piernas completas.",       en: "Laser hair removal on the full legs."     } },
        { photo: svcLaser, name: { es: "Zona Bikini",       en: "Bikini Area"     }, price: { es: "Desde $60", en: "From $60" }, desc: { es: "Tratamiento de zona bikini clásica.",         en: "Classic bikini area treatment."           } },
        { photo: svcLaser, name: { es: "Laser Brazilian",   en: "Laser Brazilian" }, price: { es: "Desde $65", en: "From $65" }, desc: { es: "Tratamiento completo zona brasileña.",        en: "Full Brazilian area treatment."           } },
      ],
    },
    {
      category: { es: "Uñas & Más", en: "Nails & More" },
      items: [
        { photo: pg07, name: { es: "Shellac / Gel",        en: "Shellac / Gel"       }, price: { es: "$25", en: "$25" }, desc: { es: "Esmalte en gel de larga duración.",              en: "Long-lasting gel polish."              } },
        { photo: pg08, name: { es: "Pedicura",             en: "Pedicure"            }, price: { es: "$45", en: "$45" }, desc: { es: "Relajante tratamiento completo de pies.",        en: "Relaxing complete foot treatment."     } },
        { photo: pg09, name: { es: "Facial Rejuvenecedor", en: "Rejuvenating Facial" }, price: { es: "$60", en: "$60" }, desc: { es: "Limpieza profunda y tratamiento revitalizante.", en: "Deep cleanse and revitalizing facial." } },
      ],
    },
  ];

  // One photo per category; the services themselves are a plain, readable list.
  const catPhotos = [pg01, svcMicroblading, catLaser, catNails];
  // Only the salon's own photos get alt text; the laser and nails pictures are illustrations, so they stay decorative.
  const catAlts = [
    { es: "Melena rubia platino lisa hecha en Pigmentarius", en: "Sleek platinum blonde bob done at Pigmentarius" },
    { es: "Antes y después de microblading de cejas en Pigmentarius", en: "Brows before and after microblading at Pigmentarius" },
    null, null,
  ];
  // Each category links to its guide page (static pages in public/<slug>/, Spanish only).
  const guides: [string, string, string][][] = [
    [["/keratina-y-botox-capilar-anasco/", "Keratina y botox capilar", "Keratin and hair botox"], ["/balayage-y-color-anasco/", "Balayage y color", "Balayage and color"]],
    [["/microblading-puerto-rico/", "Microblading", "Microblading"], ["/diseno-de-cejas-anasco/", "Diseño de cejas", "Brow design"], ["/maquillaje-permanente-puerto-rico/", "Maquillaje permanente", "Permanent makeup"]],
    [["/depilacion-laser-anasco/", "Depilación láser", "Laser hair removal"]],
    [["/unas-pedicura-facial-anasco/", "Shellac, pedicura y facial", "Shellac, pedicure and facial"]],
  ];
  const es = lang === "es";

  return (
    <div style={{ background: "var(--cream)", minHeight: "100vh" }}>
      <Navbar />
      <main id="main" style={{ paddingTop: "var(--nav-h)" }}>
        <div className="wrap pt-10 md:pt-16 pb-10 md:pb-14">
          <Link to="/" className="tlink text-sm"><ArrowLeft size={15} aria-hidden="true" />{es ? "Inicio" : "Home"}</Link>
          <h1 className="display mt-8" style={{ fontSize: "clamp(2.75rem, 8vw, 6rem)" }}>
            {es ? <>Todos los <em>servicios</em></> : <>All <em>services</em></>}
          </h1>
          <p className="prose-p mt-5">{es ? "En cabello, el precio puede variar según el largo y la densidad; en láser, según el área. Llámanos o reserva y te orientamos." : "Hair prices can vary with length and density, and laser prices with the area. Call us or book and we'll guide you."}</p>
        </div>

        {allServices.map((cat, ci) => (
          <section key={cat.category.es} className="wrap grid grid-cols-12 gap-x-8 lg:gap-x-16 gap-y-8 py-12 md:py-20" style={{ borderTop: "1px solid var(--line)" }}>
            <div className="col-span-12 lg:col-span-4">
              <div className="lg:sticky" style={{ top: "calc(var(--nav-h) + 24px)" }}>
                <h2 className="display" style={{ fontSize: "clamp(2rem, 3.6vw, 3rem)" }}>{cat.category[lang]}</h2>
                <div className="photo mt-6 aspect-[16/10] lg:aspect-[4/5]"><img src={catPhotos[ci]} srcSet={SRCSET[catPhotos[ci]]} sizes="(min-width: 1024px) 400px, 100vw" alt={catAlts[ci]?.[lang] ?? ""} loading={ci === 0 ? "eager" : "lazy"} /></div>
                <p className="kicker mt-6">{es ? "Guías en Añasco" : "Guides (in Spanish)"}</p>
                <ul className="mt-1">
                  {guides[ci].map(([href, labelEs, labelEn]) => (
                    <li key={href}><a href={href} hrefLang="es-PR" className="tlink">{es ? labelEs : labelEn}<ArrowRight size={15} aria-hidden="true" /></a></li>
                  ))}
                </ul>
              </div>
            </div>
            <ul className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 content-start">
              {cat.items.map((item) => (
                <li key={item.name.es} className="py-5" style={{ borderBottom: "1px solid var(--line)" }}>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-serif" style={{ fontSize: "1.4rem", fontWeight: 500, lineHeight: 1.15, letterSpacing: "-0.01em" }}>{item.name[lang]}</h3>
                    <span className="tnum shrink-0 font-semibold" style={{ color: "var(--ink)" }}>{item.price[lang]}</span>
                  </div>
                  <p className="mt-1.5 text-[0.9375rem]" style={{ color: "var(--ink-mid)" }}>{item.desc[lang]}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="wrap py-16 md:py-24" style={{ borderTop: "1px solid var(--line)" }}>
          <h2 className="display" style={{ fontSize: "clamp(2.25rem, 5vw, 4rem)" }}>{es ? <>¿Lista para <em>reservar</em>?</> : <>Ready to <em>book</em>?</>}</h2>
          <div className="flex flex-wrap gap-3 mt-8">
            <Link to="/reservar" className="btn">{es ? "Reservar cita" : "Book appointment"}</Link>
            <a href="tel:+17878261684" className="btn btn-line tnum"><Phone size={16} aria-hidden="true" />(787) 826-1684</a>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Servicios;

import { Star } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { FACTS, REVIEWS } from "@/lib/home-content";
import { CarouselArrows, useCarousel } from "@/components/Carousel";

const Stars = ({ size = 16 }: { size?: number }) => (
  <span className="flex gap-0.5" aria-hidden="true" style={{ color: "#D99A1F" }}>{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={size} fill="currentColor" strokeWidth={0} />)}</span>
);

/** Reviews as cards you can swipe, with the Google rating up top. */
const ReviewsSection = () => {
  const { lang } = useLanguage();
  const es = lang === "es";
  const c = useCarousel();

  return (
    <section id="resenas" className="sec sec-light overflow-hidden">
      <div className="wrap">
        <div className="flex items-end justify-between gap-6 mb-9 md:mb-12">
          <div className="settle">
            <p className="kicker">{es ? "Lo que dicen de nosotras" : "What they say about us"}</p>
            <h2 className="display h2 mt-3">{es ? <>Palabra de <em>clienta</em></> : <>In our clients’ <em>words</em></>}</h2>
            <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 mt-5 min-h-[44px]">
              <span className="font-serif tnum" style={{ fontSize: "2.2rem", fontWeight: 600, lineHeight: 1 }}>{FACTS.rating}</span>
              <span><Stars size={18} /><span className="block text-sm mt-1" style={{ color: "var(--ink-mid)" }}>{es ? `en Google · ${FACTS.reviews} reseñas` : `on Google · ${FACTS.reviews} reviews`}</span></span>
            </a>
          </div>
          <div className="hidden md:block"><CarouselArrows c={c} prevLabel={es ? "Reseñas anteriores" : "Previous reviews"} nextLabel={es ? "Más reseñas" : "More reviews"} /></div>
        </div>

        <div ref={c.ref} className="overflow-visible">
          <div className="flex -ml-4 md:-ml-6">
            {REVIEWS.map((r, i) => (
              <div key={i} className="pl-4 md:pl-6 shrink-0 basis-[86%] sm:basis-[60%] md:basis-[44%] lg:basis-1/3">
                <figure className="h-full flex flex-col p-6 md:p-8" style={{ background: "var(--paper)", border: "1px solid var(--line)", borderRadius: 8 }}>
                  <Stars />
                  <blockquote className="mt-4 flex-1" style={{ fontSize: "1.08rem", lineHeight: 1.55 }}>“{r[lang]}”</blockquote>
                  <figcaption className="mt-6 pt-5 flex items-center justify-between text-sm font-semibold" style={{ borderTop: "1px solid var(--line)", color: "var(--ink-mid)" }}>
                    <span>{es ? "Reseña de Google" : "Google review"}</span>
                    <span aria-hidden="true" className="font-serif" style={{ fontSize: "1.1rem", color: "var(--ink)" }}>G</span>
                  </figcaption>
                </figure>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-5 mt-10">
          <a href={FACTS.reviewsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line">{es ? "Ver todas en Google" : "See all on Google"}</a>
          <div className="md:hidden"><CarouselArrows c={c} prevLabel={es ? "Reseñas anteriores" : "Previous reviews"} nextLabel={es ? "Más reseñas" : "More reviews"} /></div>
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;

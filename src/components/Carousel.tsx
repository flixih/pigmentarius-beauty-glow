import { useEffect, useState, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { reduced } from "@/lib/motion";

/** A simple swipeable row with previous/next arrows in the section header. */
export function useCarousel() {
  const [ref, api] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps", dragFree: false });
  const [edges, setEdges] = useState({ prev: false, next: true });
  useEffect(() => {
    if (!api) return;
    const sync = () => setEdges({ prev: api.canScrollPrev(), next: api.canScrollNext() });
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api]);
  return { ref, api, edges };
}

export const CarouselArrows = ({ c, prevLabel, nextLabel }: { c: ReturnType<typeof useCarousel>; prevLabel: string; nextLabel: string }) => (
  <div className="flex gap-2.5 shrink-0">
    <button type="button" className="arrow" aria-label={prevLabel} disabled={!c.edges.prev} onClick={() => c.api?.scrollPrev(reduced())}><ArrowLeft size={19} aria-hidden="true" /></button>
    <button type="button" className="arrow" aria-label={nextLabel} disabled={!c.edges.next} onClick={() => c.api?.scrollNext(reduced())}><ArrowRight size={19} aria-hidden="true" /></button>
  </div>
);

export const SectionHead = ({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) => (
  <div className="flex items-end justify-between gap-6 mb-9 md:mb-12">
    <div className="settle">
      <p className="kicker">{kicker}</p>
      <h2 className="display h2 mt-3">{title}</h2>
    </div>
    {children}
  </div>
);

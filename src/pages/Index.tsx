import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import Lookbook from "@/components/Lookbook";
import ClubSection from "@/components/ClubSection";
import ReviewsSection from "@/components/ReviewsSection";
import FounderSection from "@/components/FounderSection";
import ShopSection from "@/components/ShopSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import MobileBar from "@/components/MobileBar";
import { usePageMeta } from "@/hooks/usePageMeta";

const Index = () => {
  usePageMeta(
    "Pigmentarius Hair & Brow Salon | Salón de Belleza en Añasco, PR – Cejas, Microblading, Láser, Keratina",
    "Salón en Añasco cerca de Mayagüez y Rincón: cabello, cejas, microblading, láser y keratina. 4.8★, 20+ años. Llama al (787) 826-1684.",
    "/",
  );

  // Photos marked .reveal unroll once as they enter the screen. Text never waits for this.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    root.classList.add("js-reveal");
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); obs.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    return () => { obs.disconnect(); root.classList.remove("js-reveal"); };
  }, []);

  return (
    <div style={{ background: "var(--cream)" }}>
      <Navbar />
      <main id="main">
        <HeroSection />
        <ServicesSection />
        <Lookbook />
        <ClubSection />
        <ReviewsSection />
        <FounderSection />
        <ShopSection />
        <ContactSection />
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
};

export default Index;

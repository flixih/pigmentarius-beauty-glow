import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import Lookbook from "@/components/Lookbook";
import ClubSection from "@/components/ClubSection";
import ReviewsSection from "@/components/ReviewsSection";
import FounderSection from "@/components/FounderSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import MobileBar from "@/components/MobileBar";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useReveals } from "@/lib/motion";

const Index = () => {
  usePageMeta(
    // Same title and description as the static index.html (scripts/build-static.mjs).
    "Pigmentarius Hair & Brow Salon | Salón de belleza en Añasco, PR",
    "Salón en Añasco (Anasco) cerca de Mayagüez y Rincón: cabello, cejas, microblading, láser y keratina. 4.8★, 20+ años. Llama al (787) 826-1684.",
    "/",
  );

  useReveals(); // sections settle in the first time they are seen

  return (
    <div>
      <Navbar />
      <main id="main">
        <HeroSection />
        <ServicesSection />
        <Lookbook />
        <ClubSection />
        <ReviewsSection />
        <FounderSection />
        <ContactSection />
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
};

export default Index;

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
import { useReveals, useSectionTheme } from "@/lib/motion";

const Index = () => {
  usePageMeta(
    "Pigmentarius Hair & Brow Salon | Salón de Belleza en Añasco, PR – Cejas, Microblading, Láser, Keratina",
    "Salón en Añasco cerca de Mayagüez y Rincón: cabello, cejas, microblading, láser y keratina. 4.8★, 20+ años. Llama al (787) 826-1684.",
    "/",
  );

  useSectionTheme(); // the page takes the colour of the section on screen
  useReveals();      // headlines, photos and text settle in the first time they are seen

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
        <ShopSection />
        <ContactSection />
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
};

export default Index;

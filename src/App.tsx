import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Index from "./pages/Index.tsx";
import Shop from "./pages/Shop.tsx";
import Servicios from "./pages/Servicios.tsx";
import NotFound from "./pages/NotFound.tsx";
import Legal from "./pages/Legal.tsx";
import Club from "./pages/Club.tsx";
import Reservar from "./pages/Reservar.tsx";

const Admin = lazy(() => import("./pages/Admin.tsx"));
const Card = lazy(() => import("./pages/Card.tsx"));
const Sello = lazy(() => import("./pages/Sello.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider>
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <a href="#main" className="skip-link">Saltar al contenido</a>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/tienda" element={<Shop />} />
              <Route path="/servicios" element={<Servicios />} />
              <Route path="/privacidad" element={<Legal slug="privacidad" />} />
              <Route path="/cookies" element={<Legal slug="cookies" />} />
              <Route path="/terminos" element={<Legal slug="terminos" />} />
              <Route path="/accesibilidad" element={<Legal slug="accesibilidad" />} />
              <Route path="/club" element={<Club />} />
              <Route path="/reservar" element={<Reservar />} />
              <Route path="/t/:token" element={<Suspense fallback={null}><Card /></Suspense>} />
              <Route path="/sello" element={<Suspense fallback={null}><Sello /></Suspense>} />
              <Route path="/admin" element={<Suspense fallback={null}><Admin /></Suspense>} />
              <Route path="/reset-password" element={<Suspense fallback={null}><ResetPassword /></Suspense>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </LanguageProvider>
  </ThemeProvider>
);

export default App;

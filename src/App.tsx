import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { lazyPage } from "@/lib/lazy-page";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

// Only the home page ships in the first download; every other page is its own chunk
// (Club, Reservar and the panel bring the Supabase client with them).
const Shop = lazyPage(() => import("./pages/Shop.tsx"));
const Servicios = lazyPage(() => import("./pages/Servicios.tsx"));
const Legal = lazyPage(() => import("./pages/Legal.tsx"));
const Club = lazyPage(() => import("./pages/Club.tsx"));
const Reservar = lazyPage(() => import("./pages/Reservar.tsx"));
const Admin = lazyPage(() => import("./pages/Admin.tsx"));
const Equipo = lazyPage(() => import("./pages/Equipo.tsx"));
const Card = lazyPage(() => import("./pages/Card.tsx"));
const Sello = lazyPage(() => import("./pages/Sello.tsx"));
const Preguntas = lazyPage(() => import("./pages/Preguntas.tsx"));
const ResetPassword = lazyPage(() => import("./pages/ResetPassword.tsx"));
// Toasts are only used by the panel and the team dashboard.
const Toaster = lazy(() => import("@/components/ui/toaster").then((m) => ({ default: m.Toaster })));

const ROUTE_PAGES: [RegExp, { preload: () => Promise<unknown> }][] = [
  [/^\/tienda\/?$/, Shop],
  [/^\/servicios\/?$/, Servicios],
  [/^\/(privacidad|cookies|terminos|accesibilidad)\/?$/, Legal],
  [/^\/club\/?$/, Club],
  [/^\/reservar\/?$/, Reservar],
  [/^\/admin\/?$/, Admin],
  [/^\/equipo\/?$/, Equipo],
  [/^\/t\/[^/]+\/?$/, Card],
  [/^\/sello\/?$/, Sello],
  [/^\/(preguntas|mensajes)\/?$/, Preguntas],
  [/^\/reset-password\/?$/, ResetPassword],
];

/** Starts loading the page for this path (if it is a separate chunk). */
export const preloadRoute = (pathname: string) => ROUTE_PAGES.find(([re]) => re.test(pathname))?.[1].preload();

const App = () => (
  <ThemeProvider>
    <LanguageProvider>
      <a href="#main" className="skip-link">Saltar al contenido</a>
      {/* v7_startTransition: while the next page's chunk loads, the current page stays on screen */}
      <BrowserRouter future={{ v7_startTransition: true }}>
        <Suspense fallback={null}>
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
            <Route path="/t/:token" element={<Card />} />
            <Route path="/sello" element={<Sello />} />
            <Route path="/admin" element={<><Suspense fallback={null}><Toaster /></Suspense><Admin /></>} />
            <Route path="/equipo" element={<><Suspense fallback={null}><Toaster /></Suspense><Equipo /></>} />
            <Route path="/preguntas" element={<Preguntas />} />
            <Route path="/mensajes" element={<Preguntas />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  </ThemeProvider>
);

export default App;

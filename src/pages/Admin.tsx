import { usePageMeta } from "@/hooks/usePageMeta";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Login from "@/components/admin/Login";
import { useTeamSession } from "@/components/admin/session";
// Black silhouette with the logo's alpha, 640px wide: it is only ever shown through a brightness(0) filter.
import logo from "@/assets/logo-real-640w.webp";
import Hoy from "@/components/admin/Hoy";
import Citas from "@/components/admin/Citas";
import Clientes from "@/components/admin/Clientes";
import Recompensas from "@/components/admin/Recompensas";
import Promos from "@/components/admin/Promos";
import Mensajes from "@/components/admin/Mensajes";
import Resultados from "@/components/admin/Resultados";
import Ajustes from "@/components/admin/Ajustes";
import Tarjeta from "@/components/admin/Tarjeta";

const TABS = [
  ["hoy", "Hoy", Hoy], ["citas", "Citas", Citas], ["clientes", "Clientes", Clientes], ["recompensas", "Recompensas", Recompensas],
  ["promos", "Promociones", Promos], ["mensajes", "Mensajes", Mensajes], ["resultados", "Resultados", Resultados], ["tarjeta", "Tarjeta Wallet", Tarjeta], ["ajustes", "Ajustes", Ajustes],
] as const;

export default function Admin() {
  const { session, ready, role } = useTeamSession();
  const [tab, setTab] = useState<string>("hoy");
  usePageMeta("Panel · Pigmentarius", "Panel del salón.", "/admin", { noindex: true });

  const shell = (children: React.ReactNode) => <div style={{ background: "var(--cream)", minHeight: "100vh" }}>{children}</div>;
  if (!ready) return shell(null);
  if (!session) return shell(<Login title={<>Panel del <em style={{ color: "var(--pink)" }}>salón</em></>} redirect="/admin" />);
  if (role === null) return shell(null);
  // The panel is for owners; team accounts work in /equipo.
  if (role === "staff") return <Navigate to="/equipo" replace />;
  if (role !== "owner") {
    return shell(
      <div className="max-w-sm mx-auto pt-24 px-6 space-y-4">
        <h1 className="font-serif text-3xl" style={{ color: "var(--ink)" }}>Sin acceso</h1>
        <p style={{ color: "var(--ink-mid)" }}>La cuenta {session.user.email} no está autorizada para el panel. Pide a una administradora que añada tu correo.</p>
        <button className="club-btn club-btn-ghost" onClick={() => supabase.auth.signOut()}>Salir</button>
      </div>,
    );
  }
  const Tab = TABS.find(([k]) => k === tab)?.[2] ?? Hoy;
  return shell(
    <>
      <header className="sticky top-0 z-40" style={{ background: "rgba(250,247,244,0.97)", borderBottom: "1px solid hsl(var(--border))" }}>
        <div className="max-w-3xl mx-auto px-4 pt-3 flex items-center justify-between">
          <img src={logo} alt="Pigmentarius" className="h-7 w-auto" style={{ filter: "brightness(0)" }} />
          <span className="flex items-center gap-4 text-xs" style={{ color: "var(--ink-light)" }}>
            <Link className="underline" to="/equipo">Vista del equipo</Link>
            <button className="underline" onClick={() => supabase.auth.signOut()}>Salir</button>
          </span>
        </div>
        <nav className="max-w-3xl mx-auto px-2 flex overflow-x-auto no-scroll" role="tablist" aria-label="Secciones">
          {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className="club-tab" onClick={() => setTab(k)}>{label}</button>)}
        </nav>
      </header>
      <main id="main" className="max-w-3xl mx-auto px-4 pb-24"><Tab /></main>
    </>,
  );
}

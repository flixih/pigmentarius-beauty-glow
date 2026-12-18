import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/club";
// Black silhouette with the logo's alpha, 640px wide: it is only ever shown through a brightness(0) filter.
import logo from "@/assets/logo-real-640w.webp";
import Hoy from "@/components/admin/Hoy";
import Citas from "@/components/admin/Citas";
import Clientes from "@/components/admin/Clientes";
import Recompensas from "@/components/admin/Recompensas";
import Mensajes from "@/components/admin/Mensajes";
import Resultados from "@/components/admin/Resultados";
import Ajustes from "@/components/admin/Ajustes";

const TABS = [
  ["hoy", "Hoy", Hoy], ["citas", "Citas", Citas], ["clientes", "Clientes", Clientes], ["recompensas", "Recompensas", Recompensas],
  ["mensajes", "Mensajes", Mensajes], ["resultados", "Resultados", Resultados], ["ajustes", "Ajustes", Ajustes],
] as const;

function Login() {
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setMsg("Correo o contraseña incorrectos, o falta confirmar el correo.");
      } else if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
        setMsg(error ? error.message : "Revisa tu correo y abre el enlace para confirmar tu cuenta.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        setMsg(error ? error.message : "Te enviamos un enlace para cambiar tu contraseña.");
      }
    } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto pt-24 px-6 space-y-4">
      <img src={logo} alt="Pigmentarius" className="h-10 w-auto mb-8" style={{ filter: "brightness(0)" }} />
      <h1 className="font-serif text-4xl" style={{ color: "var(--ink)", fontWeight: 300 }}>Panel del <em style={{ color: "var(--pink)" }}>salón</em></h1>
      <label className="block"><span className="club-label">Correo</span>
        <input className="club-input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {mode !== "forgot" && (
        <label className="block"><span className="club-label">Contraseña</span>
          <input className="club-input" type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      )}
      {msg && <p role="status" className="text-sm" style={{ color: "var(--ink-mid)" }}>{msg}</p>}
      <button className="club-btn w-full" disabled={busy}>{mode === "in" ? "Entrar" : mode === "up" ? "Crear cuenta" : "Enviar enlace"}</button>
      <div className="flex justify-between text-sm" style={{ color: "var(--ink-light)" }}>
        <button type="button" className="underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "Crear cuenta" : "Ya tengo cuenta"}</button>
        {mode === "in" && <button type="button" className="underline" onClick={() => { setMode("forgot"); setMsg(""); }}>Olvidé mi contraseña</button>}
      </div>
    </form>
  );
}

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<string>("hoy");

  useEffect(() => {
    document.title = "Panel · Pigmentarius";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex,nofollow";
    document.head.appendChild(robots);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => { subscription.unsubscribe(); robots.remove(); };
  }, []);

  const uid = session?.user?.id;
  useEffect(() => {
    if (!uid) { setIsAdmin(null); return; }
    db.rpc("is_admin").then(({ data }: { data: boolean | null }) => setIsAdmin(!!data));
  }, [uid]);

  const shell = (children: React.ReactNode) => <div style={{ background: "var(--cream)", minHeight: "100vh" }}>{children}</div>;
  if (!ready) return shell(null);
  if (!session) return shell(<Login />);
  if (isAdmin === null) return shell(null);
  if (!isAdmin) {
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
          <button className="text-xs underline" style={{ color: "var(--ink-light)" }} onClick={() => supabase.auth.signOut()}>Salir</button>
        </div>
        <nav className="max-w-3xl mx-auto px-2 flex overflow-x-auto no-scroll" role="tablist" aria-label="Secciones">
          {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className="club-tab" onClick={() => setTab(k)}>{label}</button>)}
        </nav>
      </header>
      <main id="main" className="max-w-3xl mx-auto px-4 pb-24"><Tab /></main>
    </>,
  );
}

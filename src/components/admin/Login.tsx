import { FormEvent, ReactNode, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
// Black silhouette with the logo's alpha, 640px wide: it is only ever shown through a brightness(0) filter.
import logo from "@/assets/logo-real-640w.webp";

/** Email + password sign-in for the panel (/admin) and the team dashboard (/equipo). */
export default function Login({ title, redirect }: { title: ReactNode; redirect: string }) {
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
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}${redirect}` } });
        setMsg(error ? error.message : "Revisa tu correo y abre el enlace para confirmar tu cuenta.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        setMsg(error ? error.message : "Te enviamos un enlace para cambiar tu contraseña.");
      }
    } catch {
      setMsg("No hay conexión. Inténtalo otra vez.");
    } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="max-w-sm mx-auto pt-24 px-6 space-y-4">
      <img src={logo} alt="Pigmentarius" className="h-10 w-auto mb-8" style={{ filter: "brightness(0)" }} />
      <h1 className="font-serif text-4xl" style={{ color: "var(--ink)", fontWeight: 300 }}>{title}</h1>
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

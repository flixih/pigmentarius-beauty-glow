import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function ResetPassword() {
  const [ready, setReady] = useState(window.location.hash.includes("type=recovery"));
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  usePageMeta("Nueva contraseña · Pigmentarius", "Cambia la contraseña del panel.", "/reset-password", { noindex: true });
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setReady(true); });
    return () => subscription.unsubscribe();
  }, []);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setMsg(error.message);
    else window.location.assign("/admin");
  };
  return (
    <div style={{ background: "var(--cream)", minHeight: "100vh" }}>
      <form onSubmit={submit} className="max-w-sm mx-auto pt-24 px-6 space-y-4">
        <h1 className="font-serif text-4xl" style={{ color: "var(--ink)", fontWeight: 300 }}>Nueva <em style={{ color: "var(--pink)" }}>contraseña</em></h1>
        {ready ? (
          <>
            <label className="block"><span className="club-label">Contraseña nueva</span>
              <input className="club-input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {msg && <p role="alert" className="text-sm" style={{ color: "var(--ink-mid)" }}>{msg}</p>}
            <button className="club-btn w-full">Guardar</button>
          </>
        ) : (
          <p style={{ color: "var(--ink-mid)" }}>Abre esta página desde el enlace que te enviamos por correo.</p>
        )}
      </form>
    </div>
  );
}

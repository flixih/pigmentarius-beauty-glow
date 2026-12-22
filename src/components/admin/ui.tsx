import { createContext, ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { CONV, STATUS } from "@/lib/club";

export const oops = (e: unknown) => toast({ title: "Algo falló", description: (e as Error).message, variant: "destructive" });
export const ok = (title: string) => toast({ title });

/** True inside /equipo (the team dashboard): shared screens hide the owner-only parts and use team wording. */
export const TeamMode = createContext(false);

/**
 * Loads data and keeps the last good copy on screen while it reloads, so a background
 * refresh never blanks the page or resets what is being typed.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [n, setN] = useState(0);
  const has = useRef(false);
  useEffect(() => {
    let on = true;
    fn().then((d) => {
      if (!on) return;
      has.current = true;
      setData(d);
      setError("");
    }).catch((e) => {
      if (!on) return;
      setError((e as Error).message || "Error");
      // A failed background refresh shows the retry line instead of a toast every 30 seconds.
      if (!has.current) oops(e);
    });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, error, reload: () => setN((x) => x + 1) };
}

/** Reloads every 30 seconds while the page is visible, and when the app comes back to the foreground. */
export function useAutoRefresh(reload: () => void, ms = 30000) {
  const ref = useRef(reload);
  ref.current = reload;
  useEffect(() => {
    const run = () => { if (document.visibilityState === "visible") ref.current(); };
    const t = window.setInterval(run, ms);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("pageshow", run);
    window.addEventListener("online", run);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("pageshow", run);
      window.removeEventListener("online", run);
    };
  }, [ms]);
}

/** Loading, error (with retry) and "showing the last copy" states for a useLoad result. */
export function LoadState({ data, error, reload, children }: { data: unknown; error: string; reload: () => void; children: ReactNode }) {
  if (!data && error) {
    return (
      <div className="club-card club-card-alert mt-4" role="alert">
        <p style={{ color: "var(--ink)" }}>No se pudo cargar. Revisa la conexión a internet.</p>
        <button className="club-btn club-btn-sm mt-3" onClick={reload}>Reintentar</button>
      </div>
    );
  }
  if (!data) return <Empty>Cargando…</Empty>;
  return (
    <>
      {error && (
        <p role="status" className="club-card club-card-alert text-sm mt-3 flex flex-wrap items-center justify-between gap-2" style={{ color: "var(--ink)" }}>
          Sin conexión: ves la última información guardada.
          <button className="club-btn club-btn-sm club-btn-ghost" onClick={reload}>Reintentar</button>
        </p>
      )}
      {children}
    </>
  );
}

export const ConvBadge = ({ v }: { v?: string }) => {
  const c = CONV[v ?? "depends"] ?? CONV.depends;
  return <span className="club-chip" title="Preferencia de conversación">{c.icon} {c.es}</span>;
};

export const StatusChip = ({ s }: { s: string }) => (
  <span className={`club-chip ${s === "completed" || s === "arrived" ? "club-chip-ok" : s === "no_show" || s === "cancelled" || s === "rescheduling" ? "club-chip-bad" : ""}`}>{STATUS[s] ?? s}</span>
);

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block"><span className="club-label">{label}</span>{children}</label>
);

export const H = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="flex items-end justify-between gap-3 mt-8 mb-3">
    <h2 className="font-serif text-2xl" style={{ color: "var(--ink)" }}>{children}</h2>
    {right}
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="text-sm py-4" style={{ color: "var(--ink-light)" }}>{children}</p>
);

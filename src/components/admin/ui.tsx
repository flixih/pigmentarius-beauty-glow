import { ReactNode, useEffect, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { CONV, STATUS } from "@/lib/club";

export const oops = (e: unknown) => toast({ title: "Algo falló", description: (e as Error).message, variant: "destructive" });
export const ok = (title: string) => toast({ title });

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    fn().then((d) => on && setData(d)).catch(oops);
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, reload: () => setN((x) => x + 1) };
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

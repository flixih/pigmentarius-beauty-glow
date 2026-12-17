import { db, q, Row, todayPR } from "@/lib/club";
import { Empty, H, useLoad } from "./ui";

const D30 = 30 * 86400e3;
const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);
const rate = (a: number, b: number) => (b ? a / b : null);

function stats(d: Row, from: number, to: number) {
  const inP = (iso?: string | null) => { if (!iso) return false; const t = new Date(iso).getTime(); return t >= from && t < to; };
  const appts: Row[] = d.appts.filter((a: Row) => inP(a.start_at));
  const done = appts.filter((a) => a.status === "completed");
  const noShow = appts.filter((a) => a.status === "no_show").length;
  const newClients: Row[] = d.clients.filter((c: Row) => inP(c.first_visit_at));
  const returning = new Set(done.filter((a) => a.clients?.first_visit_at && new Date(a.clients.first_visit_at).getTime() < new Date(a.start_at).getTime() - 3600e3).map((a) => a.client_id)).size;
  const reminded = appts.filter((a) => a.reminder_sent_at);
  const fb: Row[] = d.feedback.filter((f: Row) => inP(f.created_at));
  const byDay = Array(7).fill(0);
  const bySvc: Record<string, number> = {};
  done.forEach((a) => {
    byDay[new Date(new Date(a.start_at).getTime() - 4 * 3600e3).getUTCDay()]++;
    const n = a.services?.name_es ?? "Sin servicio";
    bySvc[n] = (bySvc[n] ?? 0) + 1;
  });
  const open = [2, 3, 4, 5, 6]; // Tuesday–Saturday
  const busiest = done.length ? open.reduce((a, b) => (byDay[b] > byDay[a] ? b : a)) : null;
  const slowest = done.length ? open.reduce((a, b) => (byDay[b] < byDay[a] ? b : a)) : null;
  return {
    newClients: newClients.length,
    returning,
    cameBack: rate(newClients.filter((c) => c.visit_count >= 2).length, newClients.length),
    noShow: rate(noShow, done.length + noShow),
    confirmRate: rate(reminded.filter((a) => a.confirmed_by_client).length, reminded.length),
    rating: fb.length ? (fb.reduce((s, f) => s + f.rating, 0) / fb.length).toFixed(1) : "—",
    redeemed: d.rewards.filter((r: Row) => inP(r.redeemed_at)).length,
    optOuts: d.clients.filter((c: Row) => inP(c.sms_opted_out_at)).length,
    busiest: busiest === null ? "—" : `${DAYS[busiest]} (${byDay[busiest]})`,
    slowest: slowest === null ? "—" : `${DAYS[slowest]} (${byDay[slowest]})`,
    top: Object.entries(bySvc).sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}

type Src = { clients: number; reqs: number; camps: Record<string, { clients: number; reqs: number }> };
/** New clients and web booking requests since `from`, grouped by where they came from. */
function sources(clients: Row[], reqs: Row[], from: number): [string, Src][] {
  const m: Record<string, Src> = {};
  const add = (src: string | null | undefined, camp: string | null | undefined, k: "clients" | "reqs") => {
    const s = (m[src || "Directo"] ??= { clients: 0, reqs: 0, camps: {} });
    s[k]++;
    if (camp) (s.camps[camp] ??= { clients: 0, reqs: 0 })[k]++;
  };
  const since = (r: Row) => new Date(r.created_at).getTime() >= from;
  clients.filter(since).forEach((c) => add(c.acq_source, c.acq_campaign, "clients"));
  reqs.filter(since).forEach((a) => add(a.source?.source, a.source?.campaign, "reqs"));
  return Object.entries(m).sort((a, b) => b[1].clients + b[1].reqs - (a[1].clients + a[1].reqs));
}
const count = async (p: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
  const { count: n, error } = await p;
  if (error) throw new Error(error.message);
  return n ?? 0;
};

const SourceTable = ({ title, rows }: { title: string; rows: [string, Src][] }) => (
  <div className="club-card">
    <p className="club-label">{title}</p>
    {rows.length === 0 ? <p className="text-sm" style={{ color: "var(--ink-light)" }}>Aún no hay datos.</p> : (
      <table className="w-full text-sm" style={{ color: "var(--ink-mid)" }}>
        <thead><tr style={{ color: "var(--ink-light)" }}><th className="text-left font-normal pb-1">Origen</th><th className="text-right font-normal pb-1">Clientas nuevas</th><th className="text-right font-normal pb-1">Solicitudes</th></tr></thead>
        <tbody>
          {rows.map(([name, s]) => [
            <tr key={name}><td className="py-1" style={{ color: "var(--ink)" }}><strong>{name}</strong></td><td className="text-right">{s.clients}</td><td className="text-right">{s.reqs}</td></tr>,
            ...Object.entries(s.camps).map(([camp, c]) => (
              <tr key={`${name}/${camp}`}><td className="py-0.5 pl-4">{camp}</td><td className="text-right">{c.clients}</td><td className="text-right">{c.reqs}</td></tr>
            )),
          ])}
        </tbody>
      </table>
    )}
  </div>
);

const Metric = ({ label, cur, prev }: { label: string; cur: string | number; prev?: string | number }) => (
  <div className="club-card">
    <p className="club-label">{label}</p>
    <p className="font-serif text-3xl" style={{ color: "var(--ink)" }}>{cur}</p>
    {prev !== undefined && <p className="text-xs mt-1" style={{ color: "var(--ink-light)" }}>Antes: {prev}</p>}
  </div>
);

export default function Resultados() {
  const { data } = useLoad(async () => {
    const since = new Date(Date.now() - 2 * D30).toISOString();
    const d90 = new Date(Date.now() - 3 * D30).toISOString();
    const monthStart = new Date(`${todayPR().slice(0, 7)}-01T00:00:00-04:00`).toISOString();
    const [appts, clients, feedback, rewards, low, newClients, reqs, refMonth, refAll] = await Promise.all([
      q(db.from("appointments").select("id, client_id, status, start_at, reminder_sent_at, confirmed_by_client, services(name_es), clients(first_visit_at)").gte("start_at", since).limit(5000)),
      q(db.from("clients").select("id, first_visit_at, visit_count, sms_opted_out_at").or(`first_visit_at.gte."${since}",sms_opted_out_at.gte."${since}"`).limit(5000)),
      q(db.from("feedback").select("rating, created_at").gte("created_at", since)),
      q(db.from("rewards").select("redeemed_at").gte("redeemed_at", since)),
      q(db.from("feedback").select("id").lte("rating", 3).eq("owner_followed_up", false)),
      q(db.from("clients").select("created_at, acq_source, acq_campaign").gte("created_at", d90).order("created_at", { ascending: false }).limit(5000)),
      q(db.from("appointments").select("created_at, source").eq("created_by", "client").gte("created_at", d90).order("created_at", { ascending: false }).limit(5000)),
      count(db.from("clients").select("id", { count: "exact", head: true }).not("referred_by", "is", null).gte("created_at", monthStart)),
      count(db.from("clients").select("id", { count: "exact", head: true }).not("referred_by", "is", null)),
    ]);
    const d = { appts, clients, feedback, rewards };
    const now = Date.now();
    return {
      cur: stats(d, now - D30, now), prev: stats(d, now - 2 * D30, now - D30), low: low.length, refMonth, refAll,
      src30: sources(newClients, reqs, now - D30), src90: sources(newClients, reqs, now - 3 * D30),
    };
  });
  if (!data) return <Empty>Cargando…</Empty>;
  const { cur: c, prev: p } = data;
  return (
    <div>
      <H>Últimos 30 días</H>
      <p className="text-sm mb-4" style={{ color: "var(--ink-light)" }}>“Antes” son los 30 días anteriores.</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Metric label="Clientas nuevas" cur={c.newClients} prev={p.newClients} />
        <Metric label="Clientas que regresaron" cur={c.returning} prev={p.returning} />
        <Metric label="Nuevas con 2ª visita" cur={pct(c.cameBack)} prev={pct(p.cameBack)} />
        <Metric label="No-show" cur={pct(c.noShow)} prev={pct(p.noShow)} />
        <Metric label="Confirmaron el recordatorio" cur={pct(c.confirmRate)} prev={pct(p.confirmRate)} />
        <Metric label="Calificación promedio" cur={c.rating} prev={p.rating} />
        <Metric label="Bajas por llamar" cur={data.low} />
        <Metric label="Recompensas canjeadas" cur={c.redeemed} prev={p.redeemed} />
        <Metric label="Día más ocupado" cur={c.busiest} />
        <Metric label="Día más lento" cur={c.slowest} />
        <Metric label="Dejaron los textos" cur={c.optOuts} prev={p.optOuts} />
        <Metric label="Amigas referidas este mes" cur={data.refMonth} />
        <Metric label="Amigas referidas en total" cur={data.refAll} />
      </div>
      <H>De dónde vienen</H>
      <p className="text-sm mb-4" style={{ color: "var(--ink-light)" }}>Clientas nuevas y solicitudes de cita de la página, según el enlace o anuncio que las trajo. “Directo” es cuando llegaron sin enlace marcado.</p>
      <div className="grid md:grid-cols-2 gap-3">
        <SourceTable title="Últimos 30 días" rows={data.src30} />
        <SourceTable title="Últimos 90 días" rows={data.src90} />
      </div>
      <H>Servicios más pedidos</H>
      {c.top.length === 0 ? <Empty>Aún no hay visitas completadas.</Empty> : (
        <div className="club-card space-y-2">
          {c.top.map(([n, v]) => <p key={n} className="flex justify-between text-sm" style={{ color: "var(--ink-mid)" }}><span>{n}</span><strong>{v}</strong></p>)}
        </div>
      )}
    </div>
  );
}

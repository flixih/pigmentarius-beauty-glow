import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bell, CalendarDays, ChevronLeft, Gift, LogOut, Menu, Moon, Search, Sun, Users, Volume2, VolumeX, LayoutDashboard } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePageMeta } from "@/hooks/usePageMeta";
import { callFn, db, q, Row } from "@/lib/club";
import Login from "@/components/admin/Login";
import { useTeamSession } from "@/components/admin/session";
import { TeamMode, oops, useAutoRefresh, useLoad } from "@/components/admin/ui";
import AppointmentForm from "@/components/admin/AppointmentForm";
import Clientes from "@/components/admin/Clientes";
import Recompensas from "@/components/admin/Recompensas";
import TeamHoy from "@/components/equipo/TeamHoy";
import Calendario from "@/components/equipo/Calendario";
import { ApptOpts, TeamUI } from "@/components/equipo/context";
import "@/components/equipo/equipo.css";

// Same order as Goldie's ☰ menu: the calendar first, then what needs attention, clients, and the Club.
const TABS = [["agenda", "Calendario", CalendarDays], ["hoy", "Por atender", Bell], ["clientas", "Clientas", Users], ["premios", "Club y premios", Gift]] as const;
const SOUND_KEY = "pig_team_sound";
// Dark like the owner has Goldie; each iPad or phone can switch it in the ☰ menu.
const THEME_KEY = "pig_team_theme";

/** Home-screen install tags, added only while /equipo is open so the public site keeps its own. */
function useInstallTags() {
  useEffect(() => {
    const made: HTMLElement[] = [];
    const add = (tag: "meta" | "link", attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      document.head.appendChild(el);
      made.push(el);
    };
    add("link", { rel: "manifest", href: "/equipo-manifest.json" });
    add("meta", { name: "mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-title", content: "Equipo" });
    add("meta", { name: "apple-mobile-web-app-status-bar-style", content: "default" });
    add("meta", { name: "theme-color", content: "#F8EFE4" });
    // Lets the layout reach under the notch and home bar; the CSS adds the safe-area padding.
    const vp = document.head.querySelector('meta[name="viewport"]');
    const before = vp?.getAttribute("content") ?? "";
    vp?.setAttribute("content", "width=device-width, initial-scale=1.0, viewport-fit=cover");
    return () => {
      made.forEach((el) => el.remove());
      if (before) vp?.setAttribute("content", before);
    };
  }, []);
}

let audio: AudioContext | null = null;
/** A short, soft tone. Browsers only allow it after the person has tapped the sound switch once. */
function beep() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    audio ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    const a = audio;
    void a.resume();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.2, a.currentTime + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.5);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.55);
  } catch { /* no sound available */ }
}

function Dashboard({ email, owner }: { email: string; owner: boolean }) {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([k]) => k === sp.get("tab")) ? (sp.get("tab") as string) : "agenda";
  const query = sp.get("q") ?? "";
  const cid = sp.get("cid") ?? "";
  // The QR on a client's Apple Wallet card opens /equipo?card=CODE: the server turns it into her profile for team accounts only.
  const card = sp.get("card");
  useEffect(() => {
    if (!card) return;
    let on = true;
    const done = (id?: string) => setSp((p) => {
      const n = new URLSearchParams(p);
      n.delete("card");
      if (id) { n.set("tab", "clientas"); n.delete("q"); n.set("cid", id); }
      return n;
    }, { replace: true });
    callFn("admin-api", { action: "card_lookup", code: card })
      .then((r) => { if (on) done(r.client_id); })
      .catch((e) => { if (on) { oops(e); done(); } });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card]);
  const [term, setTerm] = useState(query);
  const [form, setForm] = useState<ApptOpts | "choose" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [menu, setMenu] = useState(false);
  const [tick, setTick] = useState(0);
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) === "1"; } catch { return false; } });
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef<Set<string> | null>(null);
  const [dark, setDark] = useState(() => { try { return localStorage.getItem(THEME_KEY) !== "light"; } catch { return true; } });
  useEffect(() => {
    const m = document.head.querySelector('meta[name="theme-color"]');
    m?.setAttribute("content", dark ? "#1C1A1F" : "#FFFFFF");
  }, [dark]);
  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch { /* storage blocked */ }
  };
  const soundRef = useRef(sound);
  soundRef.current = sound;

  // Pending requests and check-ins: the badge on "Hoy", whichever screen is open.
  const { data: pending, reload } = useLoad(async () => {
    const [r, c, k] = await Promise.all([
      q(db.from("appointments").select("id").eq("status", "requested").is("hold_until", null).limit(200)),
      q(db.from("checkins").select("id").eq("status", "pending").limit(200)),
      q(db.from("team_card_requests").select("id").eq("status", "pending").gte("created_at", new Date(Date.now() - 12 * 3600e3).toISOString()).limit(200)),
    ]);
    return [...r, ...c, ...k].map((x: Row) => x.id as string);
  }, [tick]);
  useAutoRefresh(reload);
  useEffect(() => {
    if (!pending) return;
    if (!known.current) { known.current = new Set(pending); return; }
    const added = pending.filter((id) => !known.current!.has(id));
    added.forEach((id) => known.current!.add(id));
    setFresh((old) => {
      const next = new Set([...old, ...added].filter((id) => pending.includes(id)));
      return next.size === old.size && added.length === 0 ? old : next;
    });
    if (added.length && soundRef.current) beep();
  }, [pending]);

  useEffect(() => {
    if (!form && !menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setForm(null); setMenu(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [form, menu]);

  const ui = useMemo(() => ({
    openAppt: (o: ApptOpts) => { setFormKey((k) => k + 1); setForm(o); },
    tick,
    bump: () => setTick((t) => t + 1),
    fresh,
  }), [tick, fresh]);

  const go = (k: string) => setSp((p) => {
    const n = new URLSearchParams(p);
    n.set("tab", k);
    n.delete("cid");
    if (k !== "clientas") n.delete("q");
    return n;
  });
  const search = (e: FormEvent) => {
    e.preventDefault();
    setSp((p) => {
      const n = new URLSearchParams(p);
      n.set("tab", "clientas");
      n.delete("cid");
      if (term.trim()) n.set("q", term.trim()); else n.delete("q");
      return n;
    });
  };
  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try { localStorage.setItem(SOUND_KEY, next ? "1" : "0"); } catch { /* storage blocked */ }
    if (next) beep();
  };
  const count = pending?.length ?? 0;

  return (
    <TeamUI.Provider value={ui}>
      <div className="team team-g" data-theme={dark ? "dark" : "light"}>
        {tab === "agenda" ? (
          <Calendario bell={count} onMenu={() => setMenu(true)} onBell={() => go("hoy")} onSearch={() => go("clientas")} />
        ) : (
          <div className="team-body">
            <header className="team-top">
              <button className="g-icon" aria-label="Menú" onClick={() => setMenu(true)}><Menu size={26} /></button>
              <button className="g-back" onClick={() => go("agenda")}><ChevronLeft size={22} aria-hidden="true" /> Calendario</button>
              <h1 className="g-title">{TABS.find(([k]) => k === tab)?.[1]}</h1>
              {tab === "clientas" && (
                <form className="team-search" role="search" onSubmit={search}>
                  <input className="club-input" type="search" enterKeyHint="search" autoComplete="off" aria-label="Buscar clienta"
                    placeholder={owner ? "Nombre o teléfono" : "Nombre"} value={term} onChange={(e) => setTerm(e.target.value)} />
                  <button className="club-btn club-btn-ghost team-icon-btn" aria-label="Buscar"><Search size={22} aria-hidden="true" /></button>
                </form>
              )}
            </header>
            <main id="main" className="team-main">
              {tab === "hoy" && <TeamHoy />}
              {tab === "clientas" && <Clientes key={`${query}|${cid}`} initialSearch={query} initialId={cid} />}
              {tab === "premios" && <Recompensas />}
            </main>
          </div>
        )}

        {menu && (
          <div className="g-drawer-wrap" onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
            <nav className="g-drawer" aria-label="Menú">
              <img src="/apple-touch-icon.png" alt="Pigmentarius" width={56} height={56} className="g-drawer-logo" />
              {TABS.map(([k, label, Icon]) => (
                <button key={k} className="g-drawer-row" aria-current={tab === k ? "page" : undefined} onClick={() => { go(k); setMenu(false); }}>
                  <Icon size={24} aria-hidden="true" /> {label}
                  {k === "hoy" && count > 0 && <span className="g-badge g-badge-inline">{count > 99 ? "99+" : count}</span>}
                </button>
              ))}
              <hr />
              <button className="g-drawer-row" role="switch" aria-checked={dark} onClick={toggleDark}>
                {dark ? <Moon size={24} aria-hidden="true" /> : <Sun size={24} aria-hidden="true" />} Modo oscuro: {dark ? "sí" : "no"}
              </button>
              <button className="g-drawer-row" role="switch" aria-checked={sound} onClick={toggleSound}>
                {sound ? <Volume2 size={24} aria-hidden="true" /> : <VolumeX size={24} aria-hidden="true" />} Sonido de aviso: {sound ? "sí" : "no"}
              </button>
              {owner && <Link className="g-drawer-row" to="/admin"><LayoutDashboard size={24} aria-hidden="true" /> Panel de la dueña</Link>}
              <button className="g-drawer-row" onClick={() => supabase.auth.signOut()}><LogOut size={24} aria-hidden="true" /> Salir</button>
              <p className="g-drawer-email">{email}</p>
            </nav>
          </div>
        )}

        {form && (
          <div className="team-sheet" role="dialog" aria-modal="true" aria-label="Cita" onClick={(e) => { if (form === "choose" && e.target === e.currentTarget) setForm(null); }}>
            <div className="team-sheet-box">
              {form === "choose" ? (
                <div className="team-choice">
                  <p className="team-h team-h-flat">¿Qué quieres añadir?</p>
                  <button className="club-btn" onClick={() => ui.openAppt({})}>Cita</button>
                  <button className="club-btn club-btn-ghost" onClick={() => ui.openAppt({ walkIn: true })}>Llegó sin cita</button>
                  <button className="club-btn club-btn-ghost" onClick={() => setForm(null)}>Cerrar</button>
                </div>
              ) : (
                <AppointmentForm key={formKey} appt={form.appt} date={form.date} time={form.time} staffId={form.staffId} walkIn={form.walkIn}
                  onDone={() => { setForm(null); ui.bump(); }} onCancel={() => setForm(null)} />
              )}
            </div>
          </div>
        )}
      </div>
    </TeamUI.Provider>
  );
}

export default function Equipo() {
  usePageMeta("Equipo · Pigmentarius", "Panel del equipo del salón.", "/equipo", { noindex: true });
  useInstallTags();
  const { session, ready, role } = useTeamSession();
  const shell = (children: React.ReactNode) => <div className="team" style={{ paddingTop: "env(safe-area-inset-top)" }}>{children}</div>;
  const wait = <p className="text-center pt-24" role="status" style={{ color: "var(--ink-light)" }}>Cargando…</p>;

  if (!ready) return shell(wait);
  if (!session) return shell(<Login title={<>Equipo <em style={{ color: "var(--pink)" }}>Pigmentarius</em></>} redirect="/equipo" />);
  if (role === null) return shell(wait);
  if (role === "none") {
    return shell(
      <div className="max-w-sm mx-auto pt-24 px-6 space-y-4">
        <h1 className="font-serif text-3xl" style={{ color: "var(--ink)" }}>Sin acceso todavía</h1>
        <p style={{ color: "var(--ink-mid)" }}>
          La cuenta {session.user.email} aún no está en el equipo. Pídele a la dueña que añada este correo en Ajustes → Equipo, y confirma el correo que te llegó al crear la cuenta.
        </p>
        <button className="club-btn" onClick={() => window.location.reload()}>Volver a intentar</button>
        <button className="club-btn club-btn-ghost" onClick={() => supabase.auth.signOut()}>Salir</button>
      </div>,
    );
  }
  return (
    <TeamMode.Provider value={true}>
      <Dashboard email={session.user.email ?? ""} owner={role === "owner"} />
    </TeamMode.Provider>
  );
}

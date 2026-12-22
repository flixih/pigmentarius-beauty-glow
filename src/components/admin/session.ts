import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/club";

export type TeamRole = "owner" | "staff" | "none";

/**
 * The signed-in panel account and its role. The role only decides which screen to show:
 * the database policies and the admin-api function enforce it for every read and write.
 */
export function useTeamSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<TeamRole | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => { subscription.unsubscribe(); };
  }, []);

  const uid = session?.user?.id;
  useEffect(() => {
    if (!uid) { setRole(null); return; }
    let on = true;
    Promise.all([db.rpc("is_admin"), db.rpc("is_staff")]).then(([a, s]: { data: boolean | null }[]) => {
      if (on) setRole(a.data ? "owner" : s.data ? "staff" : "none");
    }).catch(() => { if (on) setRole("none"); });
    return () => { on = false; };
  }, [uid]);

  return { session, ready, role };
}

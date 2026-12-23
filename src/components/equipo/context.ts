import { createContext, useContext } from "react";
import type { Row } from "@/lib/club";

/** `time` (HH:MM) and `staffId` prefill a new appointment tapped on the calendar. */
export type ApptOpts = { appt?: Row | null; date?: string; time?: string; staffId?: string; walkIn?: boolean };

/** What the team dashboard shares with its screens. */
export const TeamUI = createContext<{
  /** Opens the appointment form over the current screen. */
  openAppt: (o: ApptOpts) => void;
  /** Changes whenever something was saved: screens list it in their load dependencies. */
  tick: number;
  /** Call after an action so every screen and the pending count reload. */
  bump: () => void;
  /** Requests and check-ins that arrived while the dashboard was open. */
  fresh: Set<string>;
}>({ openAppt: () => {}, tick: 0, bump: () => {}, fresh: new Set() });

export const useTeamUI = () => useContext(TeamUI);

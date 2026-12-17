import type { Session } from "./types";

export const WORKING_SECONDS = 120;
export const IDLE_SECONDS = 900;

/** Activity is inferred from log timestamps, not a running-process signal. */
export function sessionState(session: Session, now: number) {
  if (session.tool === "ollama") return "loaded";
  const age = Math.max(0, now - session.lastActive);
  return age <= WORKING_SECONDS ? "working" : age <= IDLE_SECONDS ? "idle" : "earlier";
}

/** Cap illustrated units; the full session list remains available below. */
export function sceneSquad(sessions: Session[], now: number) {
  return sessions.filter(s => (s.tool === "claude" || s.tool === "codex") && sessionState(s, now) !== "earlier")
    .sort((a, b) => b.lastActive - a.lastActive || a.id.localeCompare(b.id)).slice(0, 6);
}

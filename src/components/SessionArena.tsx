import { useEffect, useState, type CSSProperties } from "react";
import type { Session } from "../types";
import type { NowPlaying } from "../api";
import { sceneSquad, sessionState } from "../session-scene";
import { usePageVisible } from "../hooks/usePageVisible";
import FeatureTour, { tourSeen, type TourStep } from "./FeatureTour";
import "./SessionArena.css";

const STEPS: TourStep[] = [
  { target: ".session-arena", title: "Your coding party", body: "Claude and Codex sessions become squad members. Working means their log changed within two minutes; resting means within fifteen. Up to six appear here, with every session listed below." },
  { target: ".arena-soundtrack", title: "A soundtrack for your squad", body: "Play a song in Apple Music. Characters dance while playback is active and settle when paused. This is ambient playback animation, not detected audio beats. Toggle Music motion any time." },
  { target: ".arena-units", title: "Inspect a member", body: "Select a character to see its project, model, branch and token counts. Start a Claude or Codex session and its recent activity will appear on the next scan." },
];

export default function SessionArena({ sessions, now, loading, music }: {
  sessions: Session[]; now: number; loading: boolean; music?: NowPlaying | null;
}) {
  const squad = sceneSquad(sessions, now);
  const [selected, setSelected] = useState<string | null>(null);
  const [musicMotion, setMusicMotion] = useState(true);
  const [tour, setTour] = useState(false);
  const visible = usePageVisible();
  const member = squad.find(s => s.id === selected) ?? squad[0];
  const playing = !!(music?.connected && music.playing && music.title);
  useEffect(() => {
    if (!visible || loading || tourSeen("session-arena", 1)) return;
    const timer = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) setTour(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [visible, loading]);

  return <>
    <section className={`session-arena${playing && musicMotion ? " dancing" : ""}`} aria-label="Coding squad arena">
      <header className="arena-heading">
        <div><small>LIVE OPERATIONS / SQUAD 01</small><h3>Code constellation <span>✦</span></h3></div>
        <button className="btn small ghost" onClick={() => setTour(true)} aria-label="Replay coding squad tour">? Guide</button>
      </header>
      <div className="arena-soundtrack">
        <span className={`arena-equalizer${playing ? " on" : ""}`} aria-hidden="true">{[0, 1, 2, 3].map(n => <i key={n} style={{ "--bar": n } as CSSProperties} />)}</span>
        <div><strong>{music?.connected && music.title ? music.title : "Waiting for your soundtrack"}</strong><small>{music?.connected && music.title ? `${music.artist || "Apple Music"} · ${playing ? "playing" : "paused"}` : "Start a song in Apple Music"}</small></div>
        <button className="arena-motion" aria-pressed={musicMotion} onClick={() => setMusicMotion(v => !v)}>Music motion {musicMotion ? "on" : "off"}</button>
      </div>
      <div className="arena-field">
        <div className="arena-orbit" aria-hidden="true" />
        <div className="arena-units">
          {squad.map((s, i) => {
            const state = sessionState(s, now);
            const claude = s.tool === "claude";
            return <button key={s.id} className={`arena-unit ${state}${member?.id === s.id ? " selected" : ""}`} style={{ "--unit-color": claude ? "#ffbc98" : "#9ae9eb", "--offset": `${i * -0.23}s` } as CSSProperties} aria-pressed={member?.id === s.id} onClick={() => setSelected(s.id)} aria-label={`${s.project ?? s.tool}, ${state}, ${s.model ?? "unknown model"}`}>
              <span className="arena-unit-status">{state === "working" ? "◆ WORKING" : "◇ RESTING"}</span>
              <span className="arena-avatar" aria-hidden="true"><img src={`/waifus/${claude ? "sakura" : "yuki"}/avatar.png`} alt="" draggable={false} /><span className="arena-insignia">{claude ? "✺" : "✦"}</span></span>
              <span className="arena-platform" aria-hidden="true" />
              <strong>{s.project ?? (claude ? "Claude" : "Codex")}</strong>
              <small>{claude ? "Claude" : "Codex"}{s.subagent ? " · subagent" : ""}</small>
            </button>;
          })}
          {!squad.length && <div className="arena-empty"><span aria-hidden="true">✧</span><strong>{loading ? "Scanning for squad members…" : "Your party is on standby"}</strong><p>Start Claude Code or Codex. Recent sessions join automatically.</p></div>}
        </div>
      </div>
      {member && <div className="arena-inspect">
        <div><small>SELECTED PROJECT</small><strong title={member.cwd ?? member.project ?? undefined}>{member.project ?? member.tool}</strong></div>
        <dl>
          <div><dt>Model</dt><dd>{member.model ?? "Unknown"}{member.effort ? ` · ${member.effort}` : ""}</dd></div>
          <div><dt>Branch</dt><dd>{member.branch ?? "Not reported"}</dd></div>
          <div><dt>Context tokens</dt><dd>{member.contextTokens == null ? "Not reported" : member.contextTokens.toLocaleString()}</dd></div>
          <div><dt>Total tokens</dt><dd>{member.totalTokens == null ? "Not reported" : member.totalTokens.toLocaleString()}</dd></div>
        </dl>
      </div>}
      <p className="arena-note">Log activity, refreshed every 10s · {squad.length} illustrated / {sessions.filter(s => (s.tool === "claude" || s.tool === "codex") && sessionState(s, now) !== "earlier").length} recent · ambient music motion</p>
    </section>
    <FeatureTour id="session-arena" version={1} steps={STEPS} open={tour} onClose={() => setTour(false)} />
  </>;
}

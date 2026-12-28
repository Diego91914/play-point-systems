"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

type LobbyPlayer = { id: string; name: string };
type Props = {
  code: string;
  joinUrl: string;
  gameName: string;
  players?: readonly LobbyPlayer[];
  currentPlayerId?: string;
  isHost?: boolean;
  minPlayers?: number;
  startLabel?: string;
  busy?: boolean;
  onStart?: () => void;
};

export function RoomJoinPanel({
  code, joinUrl, gameName, players, currentPlayerId, isHost = false,
  minPlayers, startLabel = "START GAME", busy = false, onStart,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const needed = Math.max(0, (minPlayers ?? 0) - (players?.length ?? 0));

  useEffect(() => {
    if (copy !== "copied") return;
    const timer = window.setTimeout(() => setCopy("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  async function copyJoinLink() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopy("copied");
    } catch {
      setCopy("manual");
    }
  }

  return (
    <section aria-label={`Join ${gameName}`} className="mt-4 min-w-0 rounded-2xl border border-white/15 bg-black/30 p-3 text-left text-white [container-type:inline-size] sm:p-4">
      <h3 className="text-lg font-black leading-tight [overflow-wrap:anywhere]">Join {gameName}</h3>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" aria-expanded={expanded} aria-label={expanded ? "Shrink QR code" : "Enlarge QR code"}
          onClick={() => setExpanded(value => !value)}
          className={`mx-auto max-w-full rounded-xl bg-white p-2 ${expanded ? "w-full" : "w-[clamp(7rem,36cqi,10rem)]"}`}>
          <QRCodeSVG value={joinUrl} size={176} level="M" marginSize={2} className="mx-auto h-auto w-full max-w-72" title={`Scan to join ${gameName}`} />
        </button>
        <div className="min-w-0 flex-[1_1_8.5rem] text-center">
          <div className="text-xs font-bold text-white/75">Scan or enter code</div>
          <div className="my-1 select-all break-all font-mono text-[clamp(1.375rem,8cqi,2.5rem)] font-black tracking-wider text-amber-200">{code}</div>
          <button type="button" onClick={copyJoinLink} disabled={!joinUrl} aria-live="polite"
            className="min-h-11 w-full rounded-xl border border-white/20 bg-white/10 px-2 text-sm font-bold hover:bg-white/15 disabled:opacity-50">
            {copy === "copied" ? "✓ Link copied" : "Copy join link"}
          </button>
        </div>
      </div>
      {copy === "manual" && (
        <label className="mt-3 block text-sm text-amber-100">
          Select and copy this link
          <input readOnly value={joinUrl} onFocus={event => event.currentTarget.select()}
            className="mt-1 min-h-11 w-full rounded-lg bg-black/40 px-2 text-base text-white" />
        </label>
      )}
      {players && (
        <div className="mt-3 border-t border-white/15 pt-3">
          <div role="status" className="flex flex-wrap items-center justify-between gap-1 text-sm font-bold">
            <span>{players.length} joined</span>
            {minPlayers && <span className={needed ? "text-amber-200" : "text-emerald-200"}>
              {needed ? `Need ${needed} more` : "Enough players"}
            </span>}
          </div>
          {isHost && onStart && (
            <button type="button" disabled={busy || needed > 0} onClick={onStart}
              className="mt-3 min-h-12 w-full rounded-xl bg-amber-300 px-3 py-2 text-sm font-black text-slate-950 hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/65">
              {busy ? "Please wait…" : startLabel}
            </button>
          )}
          {!isHost && onStart && !needed && <p className="mt-2 text-sm text-white/80">Waiting for the host to start…</p>}
          <ul className="mt-3 flex flex-wrap gap-2">
            {players.map(player => {
              const me = player.id === currentPlayerId;
              return <li key={player.id} className={`max-w-full rounded-lg px-2.5 py-1.5 text-sm font-semibold [overflow-wrap:anywhere] ${me ? "bg-amber-200/15 text-amber-100" : "bg-white/10"}`}>
                {player.name}{me ? isHost ? " · You (host)" : " · You" : ""}
              </li>;
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

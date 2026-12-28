"use client";

import { useState } from "react";

import { resultRows, scoreText, type Score } from "./resultRows";

// Share only the final standings already visible to the player. No room or session data.
export function ShareResult({ title, result }: { title: string; result: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const text = [title, result, "Play Amplified"].join("\n");
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setStatus("manual");
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return (
    <div className="mt-3 text-center">
      <button type="button" onClick={share} className="min-h-11 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/15">
        Share results
      </button>
      {status === "copied" && <p role="status" className="mt-2 text-sm text-emerald-200">Results copied</p>}
      {status === "manual" && <label className="mt-2 block text-sm text-white">Select and copy your results
        <textarea readOnly rows={5} value={text} onFocus={event => event.currentTarget.select()} className="mt-1 w-full rounded-lg bg-black/40 p-2 text-base text-white" />
      </label>}
    </div>
  );
}

export function ScoreSummary({ title, standings, currentId }: { title: string; standings: readonly Score[]; currentId?: string }) {
  if (!standings.length) return null;
  const top = standings[0].score;
  const winners = standings.filter(p => p.score === top);
  const rows = resultRows(standings);
  return (
    <>
      <div className="text-xs font-black uppercase tracking-widest text-amber-200">Final score</div>
      <h2 className="mt-2 text-balance text-3xl font-black leading-tight text-white [overflow-wrap:anywhere]">
        {winners.map(p => p.name).join(" & ")} {winners.length === 1 ? "wins!" : "tie!"}
      </h2>
      <ol className="mt-4 space-y-2 text-left">
        {rows.map(p => (
          <li key={p.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${p.score === top ? "border-amber-200/40 bg-amber-200/10 text-amber-100" : "border-white/10 bg-black/20 text-white"}`}>
            <span className="text-sm font-bold tabular-nums">#{p.place}</span>
            <span className="min-w-0 flex-1 font-bold [overflow-wrap:anywhere]">{p.name}{p.id === currentId ? " · You" : ""}</span>
            <strong className="text-2xl font-black tabular-nums">{p.score}</strong>
          </li>
        ))}
      </ol>
      <ShareResult title={title} result={scoreText(standings)} />
    </>
  );
}

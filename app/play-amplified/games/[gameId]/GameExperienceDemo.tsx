"use client";

import { GameLaunchLink, GuardedActionLink } from "../../PlayAmplifiedGameHubCards";
import { MASTER_GAME_CATALOG } from "@/lib/play-point-core/master-game-catalog";
import { getGameExperienceDemo } from "@/lib/play-point-core/game-experience-demos";

const accentClasses = {
  cyan: "border-cyan-200/20 bg-cyan-300/[0.06] text-cyan-100",
  amber: "border-amber-200/20 bg-amber-300/[0.06] text-amber-100",
  emerald: "border-emerald-200/20 bg-emerald-300/[0.06] text-emerald-100",
  violet: "border-violet-200/20 bg-violet-300/[0.06] text-violet-100",
  rose: "border-rose-200/20 bg-rose-300/[0.06] text-rose-100",
} as const;

type GameProps = { gameId: string; title: string; launchHref: string };

export function GamePlayButton({ gameId, title, launchHref }: GameProps) {
  const game = MASTER_GAME_CATALOG.find(entry => entry.id === gameId);
  if (!game) return null;
  const style = "inline-flex min-h-12 items-center justify-center rounded-xl bg-amber-300 px-6 py-3 text-base font-black text-slate-950 transition hover:bg-amber-200 focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-amber-200";
  const label = <>{game.status === "live" ? "Play now" : "Play preview"}<span className="sr-only"> {title}</span> →</>;
  return launchHref.startsWith("http")
    ? <GuardedActionLink href={launchHref} className={style}>{label}</GuardedActionLink>
    : <GameLaunchLink game={game} className={style}>{label}</GameLaunchLink>;
}

export function GameExperienceDemo({ gameId, title, launchHref }: GameProps) {
  const game = MASTER_GAME_CATALOG.find((entry) => entry.id === gameId);
  if (!game) throw new Error(`Missing game catalog entry: ${gameId}`);

  const demo = getGameExperienceDemo(game);

  return (
    <div data-game-experience-demo={gameId} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] p-3 shadow-2xl sm:p-8">
      <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">How to play {title}</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {demo.steps.map((step, index) => {
          const accent = step.accent ?? "cyan";
          return (
            <article key={`${step.eyebrow}-${index}`} data-experience-step={index + 1} className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Step {index + 1}</div>
                <div className={`rounded-full border px-3 py-1 text-[9px] font-black uppercase tracking-[0.14em] ${accentClasses[accent]}`}>{step.eyebrow}</div>
              </div>
              <h3 className="mt-5 text-2xl font-black leading-tight tracking-[-0.025em] text-white">{step.headline}</h3>
              <p className="mt-3 text-sm leading-7 text-white/80">{step.detail}</p>
              {step.phoneLabel || step.phoneBody ? (
                <div className={`mt-5 rounded-2xl border p-4 ${accentClasses[accent]}`}>
                  {step.phoneLabel ? <div className="text-[9px] font-black uppercase tracking-[0.16em] opacity-65">{step.phoneLabel}</div> : null}
                  {step.phoneBody ? <div className="mt-2 text-lg font-black text-white">{step.phoneBody}</div> : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="mt-7 flex flex-col gap-5 border-t border-white/10 pt-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.18em] text-white/70">At a glance</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {demo.facts.map((fact) => (
              <span key={fact} className="rounded-full border border-white/10 bg-black/20 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-white/80">{fact}</span>
            ))}
          </div>
        </div>
        <GamePlayButton gameId={gameId} title={title} launchHref={launchHref} />
      </div>
    </div>
  );
}

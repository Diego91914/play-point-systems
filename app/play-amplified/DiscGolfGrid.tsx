import Image from "next/image";
import type { MasterGameEntry } from "@/lib/play-point-core/master-game-catalog";
import { GameGridCard, GuardedActionLink } from "./PlayAmplifiedGameHubCards";

const wolfIds = new Set(["wolf", "wolf-doubles", "redemption-wolf", "wolf-pack"]);
const firstGames = ["shot-classic", "clear-the-stack"];
const tile = "relative isolate flex min-w-0 items-end overflow-hidden rounded-2xl bg-[#10141d] p-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5";

function Cover({ id, title, preview }: { id: string; title: string; preview: boolean }) {
  return (
    <>
      <Image src={`/images/shot-caddy/${id}.webp`} alt="" fill unoptimized className="-z-20 object-cover" />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_35%,rgba(5,7,14,0.58)_66%,#070910_100%)]" />
      <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/80 px-2 py-1 text-[11px] font-bold leading-tight">
        <span className={`h-1.5 w-1.5 rounded-full ${preview ? "bg-amber-300" : "bg-emerald-400"}`} />
        {preview ? "Preview" : "Playable"}
      </span>
      <span className="min-w-0 text-balance text-[clamp(1rem,4.7vw,1.5rem)] font-black leading-[1.08] tracking-tight drop-shadow-md [overflow-wrap:anywhere]">{title}</span>
    </>
  );
}

export function DiscGolfGrid({ games, splitPreview }: { games: readonly MasterGameEntry[]; splitPreview: boolean }) {
  const other = games.filter(game => !wolfIds.has(game.id));
  const groups = [
    { title: "Wolf games", entries: games.filter(game => wolfIds.has(game.id)) },
    { title: "More games", entries: [
      ...firstGames.flatMap(id => other.filter(game => game.id === id)),
      ...other.filter(game => !firstGames.includes(game.id)),
    ] },
  ];

  return (
    <div className="space-y-6">
      {splitPreview && (
        <GuardedActionLink href="/games/split-happens" className={`${tile} aspect-auto h-28`}>
          <Cover id="split-happens" title="Split Happens · 2 players" preview />
        </GuardedActionLink>
      )}
      {groups.map(({ title, entries }) => entries.length > 0 && (
        <div key={title}>
          <h3 className="mb-3 flex items-center gap-3 text-lg font-bold text-white after:h-px after:flex-1 after:bg-white/20">{title}</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {entries.map(game => (
              <GameGridCard key={game.id} game={game} coverClassName={`${tile} aspect-square`}>
                <Cover id={game.id} title={game.title} preview={game.status !== "live"} />
              </GameGridCard>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

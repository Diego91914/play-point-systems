import { tile, TileContent } from "./IllustratedCover";
import type { MasterGameEntry } from "@/lib/play-point-core/master-game-catalog";
import { GameGridCard, GuardedActionLink } from "./PlayAmplifiedGameHubCards";

const wolfIds = new Set(["wolf", "wolf-doubles", "redemption-wolf", "wolf-pack"]);
const firstGames = ["shot-classic", "clear-the-stack"];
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
          <TileContent id="split-happens" title="Split Happens · 2 players" label="Preview" />
        </GuardedActionLink>
      )}
      {groups.map(({ title, entries }) => entries.length > 0 && (
        <div key={title}>
          <h3 className="mb-3 flex items-center gap-3 text-lg font-bold text-white after:h-px after:flex-1 after:bg-white/20">{title}</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {entries.map(game => (
              <GameGridCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

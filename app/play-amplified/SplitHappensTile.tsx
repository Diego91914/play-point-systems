import { tile, TileContent } from "./IllustratedCover";
import Link from "next/link";
import { GuardedActionLink } from "./PlayAmplifiedGameHubCards";

export function SplitHappensTile({ library = false }: { library?: boolean }) {
  const Launch = library ? Link : GuardedActionLink;
  return (
    <Launch href="/games/split-happens" className={`${tile} ${library ? "min-h-56 flex-col !items-start justify-end" : "aspect-square"}`}>
      <TileContent id="split-happens" title="Split Happens · 2 players" label="Preview" />
      {library && <span className="mt-2 block text-sm font-bold text-amber-200">Play now →</span>}
    </Launch>
  );
}

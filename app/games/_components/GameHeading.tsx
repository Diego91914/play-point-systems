import { IllustratedCover } from "../../play-amplified/IllustratedCover";

export function GameHeading({ gameId, title, compact = false }: { gameId: string; title: string; compact?: boolean }) {
  return (
    <header className="flex min-w-0 items-center gap-3 text-left">
      <div className={`shrink-0 overflow-hidden rounded-xl ring-1 ring-white/15 ${compact ? "h-11 w-11" : "h-16 w-16 sm:h-24 sm:w-24"}`}>
        <IllustratedCover gameId={gameId} />
      </div>
      <div className="min-w-0">
        {!compact && <div className="mb-1 text-[11px] font-bold uppercase tracking-widest text-amber-200">Play Amplified</div>}
        <h1 className={`font-black leading-[1.07] tracking-tight text-white [overflow-wrap:anywhere] ${compact ? "text-xl" : "text-2xl sm:text-4xl"}`}>{title}</h1>
      </div>
    </header>
  );
}

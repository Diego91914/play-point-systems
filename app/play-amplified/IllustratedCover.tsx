import Image from "next/image";
import { coverPath } from "./coverPaths";

export function IllustratedCover({ gameId }: { gameId: string }) {
  const src = coverPath(gameId);
  if (!src) return null;
  return (
    <div data-game-cover={gameId} className="relative h-full w-full overflow-hidden">
      <Image src={src} alt="" fill unoptimized className="object-cover" />
    </div>
  );
}

export const tile = "relative isolate flex min-w-0 items-end overflow-hidden rounded-2xl bg-[#10141d] p-3 text-white [container-type:inline-size] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5";

export function TileContent({ id, title, label }: { id: string; title: string; label: "Preview" | "Playable" | "Featured" }) {
  const dot = label === "Preview" ? "bg-amber-300" : label === "Featured" ? "bg-sky-300" : "bg-emerald-400";
  return (
    <>
      <div className="absolute inset-0 -z-20"><IllustratedCover gameId={id} /></div>
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_30%,rgba(5,7,14,0.65)_65%,#070910_100%)]" />
      <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/85 px-2 py-1 text-[11px] font-bold leading-tight">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        {label}
      </span>
      <span className={`min-w-0 text-balance font-black leading-[1.08] tracking-tight drop-shadow-md [overflow-wrap:anywhere] ${title.length > 23 ? "text-[clamp(0.875rem,11cqi,1.375rem)]" : "text-[clamp(1rem,13cqi,1.5rem)]"}`}>{title}</span>
    </>
  );
}

import type { MasterGameEntry } from "@/lib/play-point-core/master-game-catalog";

export const shotUtilities = [
  { id: "shot-quick-score", title: "QuickScore", description: "A free disc golf scorecard.", path: "/score" },
  { id: "shot-doubles", title: "Doubles Generator", description: "Generate balanced doubles teams.", path: "/tools/random-doubles" },
];
export function shotPath(game: Pick<MasterGameEntry, "family" | "launchHref">): string | null {
  if (!game.launchHref.startsWith("/shot-caddy/")) return null;
  if (game.family !== "Shot Caddy" && game.family !== "Quest Caddy") return null;
  const path = game.launchHref.slice("/shot-caddy".length);
  if (path.startsWith("/mode/quest-caddy/") && !path.startsWith("/mode/quest-caddy/disc-golf")) return null;
  return path;
}
export function isShotRoute(route: string) {
  return route.startsWith("/shot/") && !route.startsWith("/shot//");
}

import type { MasterGameEntry } from "@/lib/play-point-core/master-game-catalog";

export const shotUtilities = [
  { id: "shot-quick-score", title: "QuickScore", description: "A free disc golf scorecard.", path: "/score" },
  { id: "shot-doubles", title: "Doubles Generator", description: "Generate balanced doubles teams.", path: "/tools/random-doubles" },
];
export function shotPath(game: Pick<MasterGameEntry, "id" | "family" | "launchHref">): string | null {
  if (!game.launchHref.startsWith("/shot-caddy/")) return null;
  if (game.family !== "Shot Caddy" && game.family !== "Quest Caddy") return null;
  const path = game.launchHref.slice("/shot-caddy".length);
  if (path.startsWith("/mode/quest-caddy/")) return null;
  const [pathname, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  params.set("paGame", game.id);
  return pathname + "?" + params.toString();
}
export function isShotRoute(route: string) {
  return route.startsWith("/shot/") && !route.startsWith("/shot//");
}

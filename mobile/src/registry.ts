import { mobileClientSupports } from "@/lib/play-point-core/release-policy";
import { MASTER_GAME_CATALOG, type MasterGameEntry } from "@/lib/play-point-core/master-game-catalog";

export type MobileTarget = "disc-golf" | "social-games";
export const APPLICATIONS = {
  "disc-golf": { name: "Play Amplified: Disc Golf", id: "com.playpointsystems.discgolf" },
  "social-games": { name: "Play Amplified: Social Games", id: "com.playpointsystems.socialgames" },
} as const;

// Existing catalog remains the source of titles, descriptions and launch paths.
// Explicit adapters prevent unported Shot Caddy routes from being presented as bundled games.
const bundled = new Set(["clear-the-stack", "on-my-list", "thats-your-story", "sounds-wrong"]);
export function mobileGames(target: MobileTarget): Array<MasterGameEntry & { bundled: boolean }> {
  return MASTER_GAME_CATALOG
    .filter(game => target === "disc-golf"
      ? game.lane === "course" || game.lane === "backyard" || game.id === "quest-disc-golf"
      : game.lane === "social" || game.lane === "trivia" || game.id === "quest-digital")
    .filter(game => mobileClientSupports(game.id, target))
    .map(game => ({ ...game, bundled: bundled.has(game.id) }));
}

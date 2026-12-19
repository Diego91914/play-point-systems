import { MASTER_GAME_CATALOG } from "./master-game-catalog";

export const RELEASE_SURFACES = ["web", "disc-golf", "social-games"] as const;
export const RELEASE_STATUSES = ["development", "private", "beta", "web-only", "public", "disabled"] as const;
export const RELEASE_CHANNELS = ["development", "beta", "production"] as const;
export type ReleaseSurface = typeof RELEASE_SURFACES[number];
export type ReleaseStatus = typeof RELEASE_STATUSES[number];
export type ReleaseChannel = typeof RELEASE_CHANNELS[number];
export type SurfacePolicy = { status: ReleaseStatus; minVersion: string; allowActive?: boolean };
export type GameRelease = { gameId: string; surfaces: Record<ReleaseSurface, SurfacePolicy>; testers: string[]; revision: number };
export type ReleaseActor = { id: string; founder: boolean } | null;
export type ReleaseContext = { surface: ReleaseSurface; channel: ReleaseChannel; version: string };

// Explicitly reviewed baseline. A new catalog entry never inherits a mobile release.
const disc = new Set(["shot-classic","shot-chaos","battle-mode","call-your-score","challenge-skins-pro","wolf","redemption-wolf","wolf-pack","card-shark-classic","card-shark-stud","card-shark-draw","atw-ladder","atw-sprint","atw-survival","disc-warrior","clear-the-stack","shot-quick-score","shot-doubles"]);
const social = new Set(["on-my-list","thats-your-story","sounds-wrong"]);
const legacyWeb = new Set(["chain-reaction","how-close","on-my-list","all-about-you","inside-man","thats-your-story","sounds-wrong",
  "phone-holdem","live-craps","last-call","shot-classic","shot-chaos","battle-mode","call-your-score","challenge-skins-pro",
  "wolf","redemption-wolf","wolf-pack","card-shark-classic","card-shark-stud","card-shark-draw","atw-ladder","atw-sprint",
  "atw-survival","disc-warrior","clear-the-stack","quest-digital","quest-disc-golf","play-point-trivia"]);
export const RELEASE_GAME_IDS = [...MASTER_GAME_CATALOG.map(g => g.id), "shot-quick-score", "shot-doubles"];
export function knownReleaseGame(id: string) { return RELEASE_GAME_IDS.includes(id); }
export function mobileClientSupports(id: string, surface: ReleaseSurface) {
  return surface === "web" || (surface === "disc-golf" ? disc : social).has(id);
}
export function defaultRelease(gameId: string): GameRelease {
  const web: ReleaseStatus = gameId === "quest-digital" || gameId === "quest-disc-golf" ? "web-only" : legacyWeb.has(gameId) || disc.has(gameId) ? "public" : "development";
  const surface = (status: ReleaseStatus): SurfacePolicy => ({ status, minVersion: "1.0.0" });
  return { gameId, surfaces: { web: surface(web), "disc-golf": surface(disc.has(gameId) ? "public" : "disabled"),
    "social-games": surface(social.has(gameId) ? "public" : "disabled") }, testers: [], revision: 0 };
}
export function parseVersion(value: string): number[] | null {
  if (!/^\d{1,5}\.\d{1,5}(?:\.\d{1,5})?$/.test(value)) return null;
  const parts = value.split(".").map(Number);
  return [parts[0], parts[1], parts[2] ?? 0];
}
export function versionAtLeast(actual: string, minimum: string) {
  const a = parseVersion(actual), b = parseVersion(minimum);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; }
  return true;
}
export function canRelease(policy: GameRelease, context: ReleaseContext, actor: ReleaseActor): boolean {
  if (!knownReleaseGame(policy.gameId) || !mobileClientSupports(policy.gameId, context.surface)) return false;
  const rule = policy.surfaces[context.surface];
  if (!rule || rule.status === "disabled") return false;
  if (context.surface !== "web" && !versionAtLeast(context.version, rule.minVersion)) return false;
  if (rule.status === "web-only") return context.surface === "web";
  if (rule.status === "public") return true;
  if (context.surface !== "web" && context.channel === "production") return false;
  if (actor?.founder) return true;
  return (rule.status === "private" || rule.status === "beta") && !!actor && policy.testers.includes(actor.id);
}
// Only a server-resolved, unfinished Shot Caddy session may use this exception.
export function canContinue(policy: GameRelease, context: ReleaseContext, round: Record<string, unknown> | null): boolean {
  const rule = policy.surfaces[context.surface];
  return !!round && !round.hostEndedAt && shotGameFromRound(round) === policy.gameId &&
    rule.status === "disabled" && rule.allowActive === true &&
    mobileClientSupports(policy.gameId, context.surface) &&
    (context.surface === "web" || versionAtLeast(context.version, rule.minVersion));
}
export function validRelease(value: unknown): value is GameRelease {
  if (!value || typeof value !== "object") return false;
  const p = value as GameRelease;
  return typeof p.gameId === "string" && knownReleaseGame(p.gameId) && Number.isSafeInteger(p.revision) && p.revision >= 0 &&
    Array.isArray(p.testers) && p.testers.length <= 200 && p.testers.every(id => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) &&
    RELEASE_SURFACES.every(s => {
      const r = p.surfaces?.[s];
      return !!r && RELEASE_STATUSES.includes(r.status) && (r.allowActive === undefined || typeof r.allowActive === "boolean") && typeof r.minVersion === "string" && !!parseVersion(r.minVersion) &&
        (s === "web" || r.status === "disabled" || r.status === "web-only" || mobileClientSupports(p.gameId, s));
    });
}
const shotModes: Record<string, string[]> = {
  WOLF_MODE:["wolf"], REDEMPTION_WOLF:["redemption-wolf"], WOLF_PACK:["wolf-pack"],
  CLASSIC_GAME:["shot-classic","shot-chaos","shot-quick-score"], BATTLE_MODE:["battle-mode"],
  CALL_YOUR_SCORE:["call-your-score"], CHALLENGE_SKINS_PRO:["challenge-skins-pro"],
  CARD_SHARK:["card-shark-classic","card-shark-stud","card-shark-draw"],
  AROUND_THE_WORLD:["atw-ladder","atw-sprint","atw-survival"], DISC_WARRIOR:["disc-warrior"],
  QUEST_CADDY:["quest-disc-golf"],
};
export function shotModeMatches(id: string, mode: unknown, scoreOnly?: unknown) {
  if (typeof mode !== "string") return false;
  if (mode === "CLASSIC_GAME") return scoreOnly === true ? id === "shot-quick-score" : id === "shot-classic" || id === "shot-chaos";
  return shotModes[mode]?.includes(id) ?? false;
}
export function gameIdForShotPath(path: string): string | null {
  const p = path.split("?")[0];
  const direct: Record<string,string> = {
    "/mode/wolf":"wolf", "/mode/redemption-wolf":"redemption-wolf", "/mode/wolf-pack":"wolf-pack",
    "/mode/battle":"battle-mode", "/mode/csp":"challenge-skins-pro", "/mode/cys":"call-your-score", "/cys":"call-your-score",
    "/mode/disc-warrior":"disc-warrior", "/score":"shot-quick-score", "/tools/random-doubles":"shot-doubles",
    "/mode/quest-caddy/disc-golf":"quest-disc-golf",
  };
  if (p === "/mode/classic") return path.includes("CHAOS") ? "shot-chaos" : "shot-classic";
  if (p === "/mode/card-shark") return "card-shark-classic";
  if (p === "/mode/around-the-world") return "atw-ladder";
  return direct[p] ?? null;
}
export function gameIdForWebPath(path: string): string | null {
  const p = path.split("?")[0];
  if (p === "/api/trivia" || p.startsWith("/api/trivia/")) return "play-point-trivia";
  const own = /^\/(?:api\/)?games\/([^/]+)/.exec(p)?.[1];
  const aliases: Record<string,string> = { holdem:"phone-holdem", "live-craps":"live-craps", mystery:"last-call", trivia:"play-point-trivia" };
  if (own) return aliases[own] ?? (knownReleaseGame(own) ? own : null);
  const detail = /^\/play-amplified\/games\/([^/]+)/.exec(p)?.[1];
  if (detail && knownReleaseGame(detail)) return detail;
  if (p.startsWith("/shot-caddy/")) {
    const shot = p.slice("/shot-caddy".length);
    if (shot.startsWith("/mode/quest-caddy/living-rpg")) return "quest-digital";
    return gameIdForShotPath(shot + (path.includes("?") ? path.slice(path.indexOf("?")) : ""));
  }
  return null;
}
export function gameIdForSku(sku: string): string | null {
  const aliases: Record<string, string> = {
    "game.phone_holdem": "phone-holdem", "game.last_call_blackwood": "last-call",
    "game.play_point_trivia": "play-point-trivia",
  };
  const id = aliases[sku] ?? (sku.startsWith("game.") ? sku.slice(5).replaceAll("_", "-") : "");
  return knownReleaseGame(id) ? id : null;
}
export function shotGameFromRound(round: Record<string, unknown> | null | undefined): string | null {
  if (!round) return null;
  if (!round.gameMode) return round.scoreOnlyMode === true ? "shot-quick-score" : "shot-classic";
  if (typeof round.gameMode !== "string") return null;
  if (round.gameMode === "CLASSIC_GAME") {
    if (round.scoreOnlyMode === true) return "shot-quick-score";
    return round.classicVariant === "CHAOS" ? "shot-chaos" : "shot-classic";
  }
  const modes: Record<string,string> = { WOLF_MODE:"wolf", REDEMPTION_WOLF:"redemption-wolf", WOLF_PACK:"wolf-pack",
    BATTLE_MODE:"battle-mode", CALL_YOUR_SCORE:"call-your-score", CHALLENGE_SKINS_PRO:"challenge-skins-pro",
    DISC_WARRIOR:"disc-warrior", QUEST_CADDY:"quest-disc-golf" };
  const card = round.cardSharkState as { variant?: string } | undefined;
  const world = round.aroundTheWorldState as { variant?: string } | undefined;
  if (round.gameMode === "CARD_SHARK") return card?.variant === "STUD" || card?.variant === "HIGH_STAKES" ? "card-shark-stud" : card?.variant === "DRAW" ? "card-shark-draw" : "card-shark-classic";
  if (round.gameMode === "AROUND_THE_WORLD") return world?.variant === "SPRINT" ? "atw-sprint" : world?.variant === "SURVIVAL" ? "atw-survival" : "atw-ladder";
  return modes[round.gameMode] ?? null;
}
export function parseReleaseContext(headers: Headers): ReleaseContext | null {
  const surface = headers.get("x-pa-release-surface");
  const channel = headers.get("x-pa-release-channel");
  const version = headers.get("x-pa-app-version");
  if ((surface !== "disc-golf" && surface !== "social-games") ||
      !RELEASE_CHANNELS.includes(channel as ReleaseChannel) || !version || !parseVersion(version)) return null;
  return { surface, channel: channel as ReleaseChannel, version };
}

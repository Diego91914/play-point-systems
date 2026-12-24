export type MasterGameStatus = "live" | "playable_preview";
export type MasterGameFamily = "Play Amplified" | "Shot Caddy" | "Quest Caddy";
export type MasterGameLane = "social" | "course" | "backyard" | "adventure" | "trivia";

export type MasterGameEntry = {
  id: string;
  title: string;
  parentTitle?: string;
  family: MasterGameFamily;
  lane: MasterGameLane;
  status: MasterGameStatus;
  /** Consumer detail page. */
  href: string;
  /** Actual game launch destination. */
  launchHref: string;
  description: string;
};

/**
 * Consumer-facing master inventory for Play Amplified. Shot Caddy remains a
 * separately deployable runtime zone during migration, but every public game
 * launch stays on the playamplified.com origin under /shot-caddy.
 *
 * Category describes what kind of experience a game is. Status describes its
 * release readiness. A preview therefore remains visible in its real category.
 *
 * This is intentionally separate from commerce/entitlement catalogs so a
 * complete playable-format count cannot drift when storefront packaging changes.
 */
export const MASTER_GAME_CATALOG: readonly MasterGameEntry[] = [
  { id: "chain-reaction", title: "Chain Reaction", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/chain-reaction", launchHref: "/games/chain-reaction", description: "Secret-target wordplay built for face-to-face groups." },
  { id: "how-close", title: "How Close Are We?", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/how-close", launchHref: "/games/how-close", description: "Predict where the Spotlight Player lands on a 1-to-100 scale." },
  { id: "on-my-list", title: "On My List", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/on-my-list", launchHref: "/games/on-my-list", description: "Uncover another player's private ranked list." },
  { id: "all-about-you", title: "All About You", family: "Play Amplified", lane: "social", status: "playable_preview", href: "/play-amplified/games/all-about-you", launchHref: "/games/all-about-you", description: "Put one Guest of Honor at center stage and find out who knows them best tonight." },
  { id: "inside-man", title: "The Inside Man", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/inside-man", launchHref: "/games/inside-man", description: "Social deduction with a hidden player steering missions toward failure." },
  { id: "thats-your-story", title: "That's Your Story?", family: "Play Amplified", lane: "social", status: "playable_preview", href: "/play-amplified/games/thats-your-story", launchHref: "/games/thats-your-story", description: "Make up an explanation for an absurd situation, vote anonymously, and find out who wrote your favorite." },
  { id: "sounds-wrong", title: "Sounds Wrong!", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/sounds-wrong", launchHref: "/games/sounds-wrong", description: "Think you have a clean mind? Prove it! Sounds Wrong! challenges players to decipher suspicious clues with surprisingly innocent answers. Guess quickly, earn points and discover whose mind takes the funniest detours. Play with friends using your phones and see who can keep their mind out of the gutter." },
  { id: "phone-holdem", title: "Phone Hold'em", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/phone-holdem", launchHref: "/games/holdem", description: "Texas Hold'em with each phone acting as a private seat." },
  { id: "live-craps", title: "Live Craps", family: "Play Amplified", lane: "social", status: "live", href: "/play-amplified/games/live-craps", launchHref: "/games/live-craps", description: "Multiplayer craps with each phone acting as a live table seat, using physical or virtual dice." },
  { id: "last-call", title: "Last Call: Murder at Blackwood House", family: "Play Amplified", lane: "social", status: "playable_preview", href: "/play-amplified/games/last-call", launchHref: "/games/mystery", description: "A phone-powered murder mystery for 4–8 players." },

  { id: "shot-classic", title: "Classic", parentTitle: "Shot Caddy", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/shot-classic", launchHref: "/shot-caddy/mode/classic?variant=CLASSIC", description: "Classic challenge play with adjustable challenge-pack mix and Game Changers off." },
  { id: "shot-chaos", title: "Chaos", parentTitle: "Shot Caddy", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/shot-chaos", launchHref: "/shot-caddy/mode/classic?variant=CHAOS", description: "Classic challenges with bonus challenges and Game Changers for a more unpredictable round." },
  { id: "battle-mode", title: "Battle Mode", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/battle-mode", launchHref: "/shot-caddy/mode/battle", description: "One measurable contest on every hole; Battle Points decide the winner." },
  { id: "call-your-score", title: "Call Your Score", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/call-your-score", launchHref: "/shot-caddy/mode/cys", description: "Call the result before the hole, then back up the prediction." },
  { id: "challenge-skins-pro", title: "Challenge Skins Pro", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/challenge-skins-pro", launchHref: "/shot-caddy/mode/csp", description: "Par-based skill contests with carryovers when a hole has no clear winner." },
  { id: "wolf", title: "Wolf", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/wolf", launchHref: "/shot-caddy/mode/wolf", description: "Rotating alliances, partner decisions, and Lone Wolf pressure." },
  { id: "redemption-wolf", title: "Redemption Wolf", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/redemption-wolf", launchHref: "/shot-caddy/mode/redemption-wolf", description: "The previous hole’s highest scorer becomes Wolf and gets the next strategic opening." },
  { id: "wolf-pack", title: "Wolf Pack", family: "Shot Caddy", lane: "course", status: "live", href: "/play-amplified/games/wolf-pack", launchHref: "/shot-caddy/mode/wolf-pack", description: "Build the only team on the card or hunt the pack alone." },

  { id: "card-shark-classic", title: "Card Shark · Classic", parentTitle: "Card Shark", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/card-shark-classic", launchHref: "/shot-caddy/mode/card-shark", description: "Earn playing cards through successful attempts and build the best hand." },
  { id: "card-shark-stud", title: "Card Shark · Stud", parentTitle: "Card Shark", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/card-shark-stud", launchHref: "/shot-caddy/mode/card-shark", description: "Stud-style Card Shark with cards earned through live play." },
  { id: "card-shark-draw", title: "Card Shark · Draw", parentTitle: "Card Shark", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/card-shark-draw", launchHref: "/shot-caddy/mode/card-shark", description: "Draw-style Card Shark with a live replacement-card decision." },
  { id: "atw-ladder", title: "Around The World · Ladder", parentTitle: "Around The World", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/atw-ladder", launchHref: "/shot-caddy/mode/around-the-world", description: "Clear stations in order around a single basket." },
  { id: "atw-sprint", title: "Around The World · Sprint", parentTitle: "Around The World", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/atw-sprint", launchHref: "/shot-caddy/mode/around-the-world", description: "A faster station-race format." },
  { id: "atw-survival", title: "Around The World · Survival", parentTitle: "Around The World", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/atw-survival", launchHref: "/shot-caddy/mode/around-the-world", description: "Stay alive as Around The World gets harder." },
  { id: "disc-warrior", title: "Disc Warrior", family: "Shot Caddy", lane: "backyard", status: "live", href: "/play-amplified/games/disc-warrior", launchHref: "/shot-caddy/mode/disc-warrior", description: "A six-throw value ladder with modifiers and a Game Master." },
  { id: "clear-the-stack", title: "Clear the Stack", family: "Play Amplified", lane: "backyard", status: "playable_preview", href: "/play-amplified/games/clear-the-stack", launchHref: "/games/clear-the-stack", description: "Pick a distance and stack size, then clear every disc in three scoring rounds." },

  { id: "quest-digital", title: "Quest Caddy · Digital Adventure", family: "Quest Caddy", lane: "adventure", status: "playable_preview", href: "/play-amplified/games/quest-digital", launchHref: "/shot-caddy/mode/quest-caddy/living-rpg", description: "A persistent fantasy Chronicle with no course or discs required." },
  { id: "quest-disc-golf", title: "Quest Caddy · Disc Golf", family: "Quest Caddy", lane: "adventure", status: "live", href: "/play-amplified/games/quest-disc-golf", launchHref: "/shot-caddy/mode/quest-caddy/disc-golf", description: "Real throws shape the fantasy Chronicle and its consequences." },

  { id: "play-point-trivia", title: "Play Point Trivia", family: "Play Amplified", lane: "trivia", status: "playable_preview", href: "/play-amplified/games/play-point-trivia", launchHref: "/games/trivia", description: "Hosted group trivia with room codes, teams, wagers, and live scoreboards." },
] as const;

export const FINISHED_GAME_FORMATS = MASTER_GAME_CATALOG.filter((game) => game.status === "live");
export const PREVIEW_GAME_FORMATS = MASTER_GAME_CATALOG.filter((game) => game.status === "playable_preview");
export const FINISHED_GAME_FORMAT_COUNT = FINISHED_GAME_FORMATS.length;
export const PREVIEW_GAME_FORMAT_COUNT = PREVIEW_GAME_FORMATS.length;

export function getMasterGamesByLane(lane: MasterGameLane) {
  return MASTER_GAME_CATALOG.filter((game) => game.lane === lane);
}

// Doubles is a second setup for the same Wolf game, with the same access.
// Expand only launch lists so the store and screenshot catalog stay unchanged.
export function withWolfDoubles<T extends MasterGameEntry>(game: T) {
  if (game.id !== "wolf") return [game];
  const launchHref = "/shot-caddy/mode/wolf-doubles";
  return [game, {
    ...game,
    id: "wolf-doubles",
    title: "Classic Wolf Doubles",
    description: "Pick a partner and play best shot, or take on the whole team as Alpha Wolf.",
    href: launchHref,
    launchHref,
  }];
}

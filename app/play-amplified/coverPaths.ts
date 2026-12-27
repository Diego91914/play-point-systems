const golf = new Set([
  "shot-classic", "shot-chaos", "battle-mode", "call-your-score", "challenge-skins-pro",
  "wolf", "wolf-doubles", "redemption-wolf", "wolf-pack", "split-happens",
  "card-shark-classic", "card-shark-stud", "card-shark-draw", "atw-ladder",
  "atw-sprint", "atw-survival", "disc-warrior", "clear-the-stack",
]);

const party = new Set([
  "chain-reaction", "how-close", "on-my-list", "all-about-you", "inside-man",
  "thats-your-story", "sounds-wrong", "phone-holdem", "live-craps", "last-call",
  "quest-digital", "quest-disc-golf", "play-point-trivia",
]);

export function coverPath(id: string) {
  if (golf.has(id)) return `/images/shot-caddy/${id}.webp`;
  if (party.has(id)) return `/images/play-amplified/covers/${id}.webp`;
  return null;
}

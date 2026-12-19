// Keep the reverse proxy and its server-only Preview credentials on the same routes.
export const SHOT_CADDY_API_NAMESPACES = [
  "mobile-client", "account", "auth", "checkout", "classic", "clubhouses", "codes",
  "course-challenges", "courses", "csp", "entitlements", "events", "health",
  "play-point-live", "private-access", "purchases", "quest", "rounds", "session-codes",
  "sessions", "sportsbook", "tools", "trial", "waitlist", "webhooks",
] as const;

export function isShotZoneProxyPath(path: string): boolean {
  return path.startsWith("/shot-caddy/") || SHOT_CADDY_API_NAMESPACES.some(
    name => path === `/api/${name}` || path.startsWith(`/api/${name}/`),
  );
}

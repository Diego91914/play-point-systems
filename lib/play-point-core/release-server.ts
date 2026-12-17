import "server-only";
import { getSupabaseServerClient } from "./quick-score-supabase";
import { isPlayPointFounder, requireGamesSupabaseUser } from "./games-access-server";
import { GAMES_SESSION_COOKIE, verifyGamesSessionToken } from "./games-session";
import { signShotRelease } from "./shot-release-signature";
import { defaultRelease, knownReleaseGame, validRelease, RELEASE_GAME_IDS, type GameRelease, type ReleaseActor } from "./release-policy";

export async function releaseActor(request: Request): Promise<ReleaseActor> {
  const bearer = request.headers.get("authorization");
  if (bearer?.startsWith("Bearer ")) {
    try { const user = await requireGamesSupabaseUser(request); return { id: user.id, founder: isPlayPointFounder(user) }; } catch { return null; }
  }
  const cookies = request.headers.get("cookie") ?? "";
  const cookie = cookies.split(";").map(v => v.trim()).find(v => v.startsWith(GAMES_SESSION_COOKIE + "="))?.slice(GAMES_SESSION_COOKIE.length + 1);
  const token = request.headers.get("x-pa-native-session") ?? cookie;
  const claims = await verifyGamesSessionToken(token);
  if (!claims || claims.role === "builder" || !/^[0-9a-f-]{36}$/i.test(claims.sub)) return null;
  if (claims.role === "founder") {
    const { data, error } = await getSupabaseServerClient().auth.admin.getUserById(claims.sub);
    if (error || !data.user) return null;
    return { id: claims.sub, founder: isPlayPointFounder(data.user) };
  }
  return { id: claims.sub, founder: false };
}
// Writes always use a freshly verified Supabase identity and app_metadata.
export async function requireReleaseFounder(request: Request) {
  const user = await requireGamesSupabaseUser(request);
  if (!isPlayPointFounder(user)) throw new Error("Founder access required.");
  return user.id;
}
export async function readRelease(gameId: string): Promise<GameRelease> {
  if (!knownReleaseGame(gameId)) throw new Error("Unknown game.");
  const { data, error } = await getSupabaseServerClient().from("pa_game_releases").select("policy,revision").eq("game_id", gameId).maybeSingle();
  if (error) throw new Error("Release configuration unavailable.");
  if (!data) return defaultRelease(gameId);
  const policy = { ...data.policy, gameId, revision: data.revision };
  if (!validRelease(policy)) throw new Error("Invalid release configuration.");
  return policy;
}

import { canContinue, canRelease, type ReleaseContext } from "./release-policy";
export async function canContinueGame(gameId: string, context: ReleaseContext, round: Record<string, unknown> | null) {
  try { return canContinue(await readRelease(gameId), context, round); } catch { return false; }
}
export async function isGameReleased(gameId: string, context: ReleaseContext, request: Request) {
  try {
    const policy = await readRelease(gameId);
    const actor = await releaseActor(request);
    return canRelease(policy, context, actor);
  } catch { return false; }
}
export const WEB_RELEASE: ReleaseContext = { surface: "web", channel: "production", version: "1.0.0" };
export function shotZoneOrigin() {
  const preview = process.env.VERCEL_ENV === "preview" ? process.env.SHOT_CADDY_PREVIEW_ORIGIN : undefined;
  return preview && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(preview) ? preview : "https://shot-caddy-web.vercel.app";
}
export async function getShotRound(code: string, headers?: Headers): Promise<Record<string, unknown> | null> {
  if (!/^[A-Z0-9]{6}$/i.test(code)) return null;
  try {
    const h = new Headers();
    for (const key of ["authorization", "x-sc-device-credential", "x-pa-native-session"]) {
      const value = headers?.get(key); if (value) h.set(key, value);
    }
    h.set("x-pa-shot-release", signShotRelease("GET", "/api/sessions/" + code.toUpperCase(), "lookup"));
    const response = await fetch(shotZoneOrigin() + "/shot-caddy/api/sessions/" + code.toUpperCase(), {
      headers: h, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.roundState && typeof data.roundState === "object" ? data.roundState : null;
  } catch { return null; }
}

export async function readAllReleases(): Promise<GameRelease[]> {
  const { data, error } = await getSupabaseServerClient().from("pa_game_releases").select("game_id,policy,revision");
  if (error) throw new Error("Release configuration unavailable.");
  const rows = new Map((data ?? []).map(row => [row.game_id, row]));
  return RELEASE_GAME_IDS.map(gameId => {
    const row = rows.get(gameId);
    if (!row) return defaultRelease(gameId);
    const policy = { ...row.policy, gameId, revision: row.revision };
    if (!validRelease(policy)) throw new Error("Invalid release configuration.");
    return policy;
  });
}

export async function webReleasedIds(headers: Headers): Promise<Set<string>> {
  try {
    const actor = await releaseActor(new Request("https://playamplified.com", { headers }));
    const policies = await readAllReleases();
    return new Set(policies.filter(p => canRelease(p, WEB_RELEASE, actor)).map(p => p.gameId));
  } catch { return new Set(); }
}

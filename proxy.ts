import { NextRequest, NextResponse } from "next/server";
import {
  gamesSessionOwns,
  GAMES_SESSION_COOKIE,
  verifyGamesSessionToken,
} from "@/lib/play-point-core/games-session";

import { gameIdForWebPath, parseReleaseContext, shotGameFromRound } from "@/lib/play-point-core/release-policy";
import { canContinueGame, getShotRound, isGameReleased, WEB_RELEASE } from "@/lib/play-point-core/release-server";
import { shotServerHeaders } from "@/lib/play-point-core/preview-connection";
import { isShotZoneProxyPath } from "@/lib/play-point-core/shot-zone-paths";

const ACCOUNT_SESSION_PATH = "/api/games/account/session";
const BUILDER_SESSION_PATH = "/api/games/account/builder-session";
const SHOT_CADDY_ACCESS_PATH = "/api/games/account/shot-caddy-access";
const SHOT_CADDY_HANDOFF_PATH = "/api/games/account/shot-caddy-handoff";
const SOCIAL_ROOM_CONTROL_PATH = "/api/games/social-room-control";
const CLEAR_STACK_JOIN_PREFIX = "/games/clear-the-stack/join/";
const CLEAR_STACK_JOIN_API = "/api/games/clear-the-stack/join";
const CLEAR_STACK_WATCH_API = "/api/games/clear-the-stack/watch";
const CLEAR_STACK_LEADERBOARD_API = "/api/games/clear-the-stack/leaderboard";
const TRIVIA_GUEST_JOIN_PAGE = "/games/trivia/join";
const TRIVIA_GUEST_JOIN_API = "/api/trivia/rooms/join";
const TRIVIA_VENUE_JOIN_PREFIX = "/games/trivia/venue/";
const PLAY_AMPLIFIED_HOSTS = new Set(["playamplified.com", "www.playamplified.com"]);

// Multiplayer phone games use one access model: the host must own/access the game,
// while invited guests may enter an existing room with a room code and first name.
const GUEST_ROOM_GAMES = ["sounds-wrong", "thats-your-story", "chain-reaction", "how-close", "inside-man", "on-my-list", "all-about-you", "holdem", "live-craps", "mystery"] as const;

function isGuestRoomPage(pathname: string, hasRoomCode: boolean) {
  // Hold'em and Live Craps support manual desktop joining. Guests can open the landing
  // page without an account, enter the host's room code, and take a seat. Creating
  // a table remains entitlement-protected inside each game's API.
  if (pathname === "/games/holdem" || pathname === "/games/live-craps" || pathname === "/games/sounds-wrong") return true;
  return hasRoomCode && GUEST_ROOM_GAMES.some((slug) => pathname === `/games/${slug}`);
}

function isGuestRoomApi(pathname: string) {
  return GUEST_ROOM_GAMES.some(
    (slug) => pathname === `/api/games/${slug}` || pathname.startsWith(`/api/games/${slug}/`),
  );
}

function requiredGameSku(pathname: string): string | null {
  if (pathname === "/games/holdem" || pathname.startsWith("/games/holdem/") || pathname === "/api/games/holdem" || pathname.startsWith("/api/games/holdem/")) return "game.phone_holdem";
  if (pathname === "/games/trivia" || pathname.startsWith("/games/trivia/") || pathname === "/api/trivia" || pathname.startsWith("/api/trivia/")) return "game.play_point_trivia";
  if (pathname === "/games/chain-reaction") return "game.chain_reaction";
  if (pathname === "/games/how-close") return "game.how_close";
  if (pathname === "/games/inside-man") return "game.inside_man";
  return null;
}

function isApiRequest(pathname: string): boolean { return pathname.startsWith("/api/"); }
function signInRedirect(request: NextRequest) { const target=request.nextUrl.clone();target.pathname="/games/sign-in";target.search="";target.searchParams.set("next",`${request.nextUrl.pathname}${request.nextUrl.search}`);return NextResponse.redirect(target); }

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nativeSurface = request.headers.get("x-pa-release-surface");
  const context = nativeSurface ? parseReleaseContext(request.headers) : WEB_RELEASE;
  let releaseGame = gameIdForWebPath(pathname + request.nextUrl.search);
  if (pathname === SOCIAL_ROOM_CONTROL_PATH) {
    const body = await request.clone().json().catch(() => ({}));
    releaseGame = typeof body.game === "string" ? body.game : null;
    if (releaseGame === "holdem") releaseGame = "phone-holdem";
    if (releaseGame === "mystery") releaseGame = "last-call";
  }
  const shotApi = pathname.startsWith("/shot-caddy/api/") ? pathname.slice("/shot-caddy".length) : pathname;
  let existingRound: Record<string, unknown> | null = null;
  if (shotApi === "/api/sessions/create") {
    const body = await request.clone().json().catch(() => ({}));
    releaseGame = shotGameFromRound(body.roundState);
    if (!releaseGame) return NextResponse.json({ error: "Unknown game mode." }, { status: 403 });
  } else {
    const code = /^\/api\/sessions\/([A-Z0-9]{6})(?:\/|$)/i.exec(shotApi)?.[1];
    if (code) {
      existingRound = await getShotRound(code, request.headers);
      releaseGame = shotGameFromRound(existingRound);
      if (!releaseGame) return NextResponse.json({ error: "Session unavailable." }, { status: 503 });
    }
  }
  if (releaseGame) {
    if (!context || (!(await isGameReleased(releaseGame, context, request)) &&
        !(await canContinueGame(releaseGame, context, existingRound)))) {
      if (pathname.startsWith("/api/") || shotApi.startsWith("/api/")) return NextResponse.json({ error: "Game unavailable." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
      return new NextResponse("Game unavailable.", { status: 403, headers: { "Cache-Control": "private, no-store" } });
    }
  } else if ((shotApi === "/api/sessions/create" || /^\/api\/sessions\/[A-Z0-9]{6}(?:\/|$)/i.test(shotApi)) && nativeSurface) {
    return NextResponse.json({ error: "Game unavailable." }, { status: 403 });
  }
  // Native clients cannot rely on cross-site WebView cookies. Only accept a
  // verified signed game session on the explicitly supported API families.
  if (pathname.startsWith("/api/") && !isShotZoneProxyPath(pathname) &&
      !pathname.startsWith("/api/games/") && !pathname.startsWith("/api/trivia/")) {
    const headers = new Headers(request.headers);
    headers.delete("x-vercel-protection-bypass");
    return NextResponse.next({ request: { headers } });
  }
  let forwardedHeaders: Headers | undefined;
  const nativeToken = request.headers.get("x-pa-native-session");
  if (nativeToken) {
    const allowed = /^\/api\/games\/(on-my-list|thats-your-story|sounds-wrong|clear-the-stack|social-room-control)(?:\/|$)/.test(pathname);
    if (!allowed || !(await verifyGamesSessionToken(nativeToken))) {
      return NextResponse.json({ error: "Invalid native session." }, { status: 401 });
    }
    forwardedHeaders = new Headers(request.headers);
    const cookies = (forwardedHeaders.get("cookie") ?? "").split(";")
      .map(value => value.trim()).filter(value => value && !value.startsWith(GAMES_SESSION_COOKIE + "="));
    cookies.push(GAMES_SESSION_COOKIE + "=" + nativeToken);
    forwardedHeaders.set("cookie", cookies.join("; "));
    forwardedHeaders.delete("x-pa-native-session");
    // Evaluate the same access checks below using the verified token.
  }
  const shotProxy = isShotZoneProxyPath(pathname);
  const outgoingHeaders = shotProxy
    ? shotServerHeaders(forwardedHeaders ?? request.headers)
    : new Headers(forwardedHeaders ?? request.headers);
  if (!shotProxy) outgoingHeaders.delete("x-vercel-protection-bypass");
  const pass = () => NextResponse.next({ request: { headers: outgoingHeaders } });

  // Zone routes keep Shot Caddy's own authorization; unrelated APIs keep their
  // existing handlers. Only game APIs use the account checks below.
  if (shotProxy || (pathname.startsWith("/api/") &&
      !pathname.startsWith("/api/games/") && !pathname.startsWith("/api/trivia/"))) {
    return pass();
  }

  // One codebase, two front doors. The company domain keeps the corporate homepage,
  // while PlayAmplified.com gets the consumer game destination. Keep the root rewrite
  // permanent so older installed PWAs whose saved start_url is "/" still land on the
  // current Play Amplified front door without requiring a Home Screen reinstall.
  if (pathname === "/") {
    const host = (request.headers.get("host") || request.nextUrl.hostname)
      .split(":")[0]
      .toLowerCase();

    if (PLAY_AMPLIFIED_HOSTS.has(host)) {
      const target = request.nextUrl.clone();
      target.pathname = "/play-amplified";
      const response = NextResponse.rewrite(target);
      response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      return response;
    }

    return pass();
  }

  // The deletion route independently verifies the Supabase bearer token.
  // Native clients do not have the web game cookie.
  if (pathname === "/api/games/account/delete" && request.method === "DELETE" &&
      /^Bearer\s+[^\s]+$/i.test(request.headers.get("authorization") ?? "")) {
    const response = pass();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const hasRoomCode = Boolean(request.nextUrl.searchParams.get("code"));
  const guestJoinPage = isGuestRoomPage(pathname, hasRoomCode);
  const guestRoomApi = isGuestRoomApi(pathname);
  const clearStackGuestJoin = pathname.startsWith(CLEAR_STACK_JOIN_PREFIX) || pathname === CLEAR_STACK_JOIN_API || pathname === CLEAR_STACK_WATCH_API || pathname === CLEAR_STACK_LEADERBOARD_API;
  const triviaGuestJoin = pathname === TRIVIA_GUEST_JOIN_PAGE || pathname === TRIVIA_GUEST_JOIN_API;
  const triviaVenueGuestJoin = pathname.startsWith(TRIVIA_VENUE_JOIN_PREFIX) && /^\/games\/trivia\/venue\/[^/]+\/join$/.test(pathname);

  if (pathname === "/games/sign-in" || pathname.startsWith("/games/sign-in/") || pathname === ACCOUNT_SESSION_PATH || pathname === BUILDER_SESSION_PATH || pathname === SHOT_CADDY_HANDOFF_PATH || pathname === SHOT_CADDY_ACCESS_PATH || pathname === SOCIAL_ROOM_CONTROL_PATH || pathname.endsWith("/opengraph-image") || guestJoinPage || guestRoomApi || clearStackGuestJoin || triviaGuestJoin || triviaVenueGuestJoin) {
    const response=pass();response.headers.set("Cache-Control","private, no-store");return response;
  }

  const token=nativeToken ?? request.cookies.get(GAMES_SESSION_COOKIE)?.value; const claims=await verifyGamesSessionToken(token);
  if(!claims){if(isApiRequest(pathname))return NextResponse.json({error:"Play Point account sign-in is required."},{status:401,headers:{"Cache-Control":"private, no-store"}});return signInRedirect(request)}
  const gameSku=requiredGameSku(pathname);
  if(gameSku&&!gamesSessionOwns(claims,gameSku)){if(isApiRequest(pathname))return NextResponse.json({error:"This game is not owned by the signed-in account."},{status:403,headers:{"Cache-Control":"private, no-store"}});const target=request.nextUrl.clone();target.pathname="/games";target.search="";target.searchParams.set("locked",gameSku);return NextResponse.redirect(target)}
  const response=pass();response.headers.set("Cache-Control","private, no-store");return response;
}

export const config={matcher:["/","/games","/games/:path*","/api/:path*","/shot-caddy/:path*","/play-amplified/games/:path*"]};

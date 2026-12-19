import { NextResponse } from "next/server";
import { parseReleaseContext, shotGameFromRound } from "@/lib/play-point-core/release-policy";
import { canContinueGame, getShotRound, isGameReleased, shotZoneOrigin } from "@/lib/play-point-core/release-server";
import { signShotRelease } from "@/lib/play-point-core/shot-release-signature";
import { shotServerHeaders } from "@/lib/play-point-core/preview-connection";

const allowed = new Set(["auth","account","courses","sessions","entitlements","private-access","classic","csp","tools","trial","health"]);
const headers = { "Cache-Control": "private, no-store" };
async function handle(request: Request, params: Promise<{gameId:string;path:string[]}>) {
  const { gameId, path } = await params;
  const context = parseReleaseContext(request.headers);
  if (!context || context.surface !== "disc-golf")
    return NextResponse.json({ error: "Game unavailable." }, { status: 403, headers });
  if (!path.length || !allowed.has(path[0]) || path.some(p => !/^[a-z0-9_-]+$/i.test(p)) ||
      (path[0] === "account" && (request.method !== "GET" || path.join("/") !== "account/history")) ||
      (path[0] === "sessions" && (!path[1] || (path[1] !== "create" && !/^[A-Z0-9]{6}$/i.test(path[1])))))
    return NextResponse.json({ error: "Unsupported game API." }, { status: 403, headers });
  const incoming = shotServerHeaders();
  for (const key of ["authorization","content-type","x-sc-device-credential","x-pa-native-session"]) {
    const value = request.headers.get(key); if (value) incoming.set(key, value);
  }
  const body = ["GET","HEAD"].includes(request.method) ? undefined : await request.text();
  if (body && body.length > 2_000_000) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
  let round: Record<string, unknown> | null = null;
  if (path[0] === "sessions" && path[1] && path[1] !== "create") {
    round = await getShotRound(path[1], incoming);
    const actual = shotGameFromRound(round);
    // Join and resume must resolve the stored game, never trust the requested ID.
    if (!round || actual !== gameId)
      return NextResponse.json({ error: "Session unavailable for this game." }, { status: 403, headers });
  }
  if (!(await isGameReleased(gameId, context, request)) && !(await canContinueGame(gameId, context, round)))
    return NextResponse.json({ error: "Game unavailable." }, { status: 403, headers });
  if (path[0] === "sessions" && (path[1] === "create" || path[2] === "update")) {
    try {
      const parsed = JSON.parse(body ?? "{}");
      const round = parsed.roundState;
      if (!round || shotGameFromRound(round) !== gameId || round.courseMetadata?.sport === "golf")
        return NextResponse.json({ error: "Game mode mismatch." }, { status: 403, headers });
    } catch { return NextResponse.json({ error: "Invalid game request." }, { status: 400, headers }); }
  }
  try {
    incoming.set("x-pa-shot-release", signShotRelease(request.method, "/api/" + path.join("/"), gameId));
    const url = new URL(shotZoneOrigin() + "/shot-caddy/api/" + path.join("/"));
    url.search = new URL(request.url).search;
    const response = await fetch(url, { method: request.method, headers: incoming, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000) });
    return new Response(response.body, { status: response.status, headers: { ...headers, "Content-Type": response.headers.get("content-type") ?? "application/json" } });
  } catch { return NextResponse.json({ error: "Game service unavailable." }, { status: 503, headers }); }
}
export async function GET(r: Request, c: {params:Promise<{gameId:string;path:string[]}>}) { return handle(r,c.params); }
export async function POST(r: Request, c: {params:Promise<{gameId:string;path:string[]}>}) { return handle(r,c.params); }
export async function PATCH(r: Request, c: {params:Promise<{gameId:string;path:string[]}>}) { return handle(r,c.params); }
export async function PUT(r: Request, c: {params:Promise<{gameId:string;path:string[]}>}) { return handle(r,c.params); }
export async function DELETE(r: Request, c: {params:Promise<{gameId:string;path:string[]}>}) { return handle(r,c.params); }

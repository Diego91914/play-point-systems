import { NextResponse } from "next/server";
import { shotGameFromRound } from "@/lib/play-point-core/release-policy";
import { canContinueGame, getShotRound, isGameReleased, WEB_RELEASE } from "@/lib/play-point-core/release-server";
export const dynamic = "force-dynamic";
// Used by the Shot Caddy server for direct web access. Never grants mobile access.
export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ allowed: false }, { status: 400, headers });
  const round = typeof body.code === "string" ? await getShotRound(body.code) : null;
  if (typeof body.code === "string" && !round) return NextResponse.json({ allowed: false }, { headers });
  if (round && body.round && shotGameFromRound(round) !== shotGameFromRound(body.round))
    return NextResponse.json({ allowed: false }, { headers });
  const id = round ? shotGameFromRound(round) : body.round ? shotGameFromRound(body.round) : body.gameId;
  if (typeof id !== "string") return NextResponse.json({ allowed: false }, { headers });
  const allowed = await isGameReleased(id, WEB_RELEASE, request) || (round ? await canContinueGame(id, WEB_RELEASE, round) : false);
  return NextResponse.json({ allowed }, { headers });
}

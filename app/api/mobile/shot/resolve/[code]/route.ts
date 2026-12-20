import { NextResponse } from "next/server";
import { parseReleaseContext, shotGameFromRound } from "@/lib/play-point-core/release-policy";
import { getShotRound, isGameReleased } from "@/lib/play-point-core/release-server";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{code:string}> }) {
  const context = parseReleaseContext(request.headers);
  const { code } = await params;
  const round = await getShotRound(code, request.headers);
  const gameId = shotGameFromRound(round);
  if (!context || !gameId || !(await isGameReleased(gameId, context, request))) return NextResponse.json({ error: "Game unavailable." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ gameId }, { headers: { "Cache-Control": "no-store" } });
}

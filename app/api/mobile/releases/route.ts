import { NextResponse } from "next/server";
import { RELEASE_GAME_IDS, canRelease, parseReleaseContext } from "@/lib/play-point-core/release-policy";
import { readAllReleases, releaseActor } from "@/lib/play-point-core/release-server";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const context = parseReleaseContext(request.headers);
  if (!context) return NextResponse.json({ error: "Invalid mobile release context." }, { status: 400, headers });
  try {
    const actor = await releaseActor(request);
    const policies = await readAllReleases();
    return NextResponse.json({ games: policies.filter(p => canRelease(p, context, actor)).map(p => p.gameId) }, { headers });
  } catch { return NextResponse.json({ error: "Release service unavailable." }, { status: 503, headers }); }
}

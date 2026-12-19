import { NextResponse } from "next/server";
import { verifyGamesSessionToken } from "@/lib/play-point-core/games-session";

// Shot Caddy verifies the existing signed Play Amplified session through this
// endpoint. Never accept identity or role from a client-supplied JSON body.
export async function GET(request: Request) {
  const claims = await verifyGamesSessionToken(request.headers.get("x-pa-native-session"));
  const headers = { "Cache-Control": "private, no-store" };
  if (!claims) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  return NextResponse.json({ subject: claims.sub, role: claims.role }, { headers });
}

import { NextRequest, NextResponse } from "next/server";
import { resolvePlayAmplifiedRoom } from "@/lib/play-point-core/room-registry";
import { gameIdForSku, parseReleaseContext } from "@/lib/play-point-core/release-policy";
import { isGameReleased, WEB_RELEASE } from "@/lib/play-point-core/release-server";

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code") ?? "";
    const room = await resolvePlayAmplifiedRoom(code);
    if (!room) return NextResponse.json({ error: "Room not found. Check the code with the host." }, { status: 404 });
    const id = gameIdForSku(room.gameSku);
    const context = request.headers.has("x-pa-release-surface") ? parseReleaseContext(request.headers) : WEB_RELEASE;
    if (!id || !context || !(await isGameReleased(id, context, request)))
      return NextResponse.json({ error: "Game unavailable." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ success: true, room });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to find room." }, { status: 500 });
  }
}

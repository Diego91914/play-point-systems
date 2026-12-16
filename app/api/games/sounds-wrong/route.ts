import { NextRequest, NextResponse } from "next/server";
import {
  GAMES_SESSION_COOKIE,
  verifyGamesSessionToken,
} from "@/lib/play-point-core/games-session";
import {
  canHostDuringPrelaunch,
  prelaunchHostError,
} from "@/lib/play-point-core/prelaunch-access";
import {
  reservePlayAmplifiedSession,
  releasePlayAmplifiedSession,
} from "@/lib/play-point-core/room-registry";
import {
  createRoom,
  joinRoom,
  recoverHost,
  recoverPlayer,
} from "@/lib/play-point-core/sounds-wrong-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.intent === "join")
      return NextResponse.json(
        {
          success: true,
          ...(await joinRoom(body.code, body.name, body.joinToken, body.watch === true)),
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    if (body.intent === "rejoin_player")
      return NextResponse.json(
        { success: true, ...(await recoverPlayer(body.code, body.recovery)) },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    if (body.intent !== "create" && body.intent !== "rejoin_host" && body.intent !== "host_status")
      throw new Error("Unknown request.");
    const claims = await verifyGamesSessionToken(
      request.cookies.get(GAMES_SESSION_COOKIE)?.value,
    );
    if (!claims)
      return NextResponse.json(
        { error: "Sign in to host Sounds Wrong!" },
        { status: 401 },
      );
    if (!canHostDuringPrelaunch(claims, "game.sounds_wrong"))
      return NextResponse.json(
        { error: prelaunchHostError() },
        { status: 403 },
      );
    if (body.intent === "rejoin_host" || body.intent === "host_status")
      return NextResponse.json(
        { success: true, ...(await recoverHost(body.code, claims.sub, body.intent === "host_status")) },
        { headers: { "Cache-Control": "no-store" } },
      );
    const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
    const session = await reservePlayAmplifiedSession({
      gameSku: "game.sounds_wrong",
      joinHref: "/games/sounds-wrong?code={code}",
      participationModel: "OPEN_LOBBY",
      expiresAt,
    });
    try {
      return NextResponse.json(
        {
          success: true,
          ...(await createRoom(
            body.name,
            claims.sub,
            session.code,
            expiresAt,
          )),
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      await releasePlayAmplifiedSession(session.code).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to open game.",
      },
      { status: 400 },
    );
  }
}

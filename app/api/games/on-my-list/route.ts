import { NextRequest, NextResponse } from "next/server";
import { canRecoverOnMyListHost, createOnMyListRoom, issueOnMyListPlayerRecovery, joinOnMyListRoom, recoverOnMyListHost, recoverOnMyListPlayer } from "@/lib/play-point-core/on-my-list-server";
import { GAMES_SESSION_COOKIE, isPrivilegedGamesSession, verifyGamesSessionToken } from "@/lib/play-point-core/games-session";
import { canHostDuringPrelaunch, prelaunchHostError } from "@/lib/play-point-core/prelaunch-access";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    if (body.intent === "host_rejoin_status") {
      const claims = await verifyGamesSessionToken(request.cookies.get(GAMES_SESSION_COOKIE)?.value);
      const canRecoverHost = Boolean(claims && canHostDuringPrelaunch(claims, "game.on_my_list") &&
        await canRecoverOnMyListHost(body.code, claims.sub, isPrivilegedGamesSession(claims)));
      return NextResponse.json({ canRecoverHost });
    }

    if (body.intent === "issue_player_recovery") {
      return NextResponse.json(await issueOnMyListPlayerRecovery(body.code, body.playerId, body.token, body.targetPlayerId));
    }

    if (body.intent === "rejoin_player") {
      return NextResponse.json(await recoverOnMyListPlayer(body.code, body.recovery));
    }

    if (body.intent === "create") {
      const claims = await verifyGamesSessionToken(request.cookies.get(GAMES_SESSION_COOKIE)?.value);
      if (!claims) return NextResponse.json({ error: "Sign in to host On My List." }, { status: 401 });
      if (!canHostDuringPrelaunch(claims, "game.on_my_list")) {
        return NextResponse.json({ error: prelaunchHostError() }, { status: 403 });
      }
      return NextResponse.json({
        success: true,
        ...(await createOnMyListRoom(body.name, claims.sub)),
      });
    }

    if (body.intent === "rejoin_host") {
      const claims = await verifyGamesSessionToken(request.cookies.get(GAMES_SESSION_COOKIE)?.value);
      if (!claims) {
        return NextResponse.json(
          { error: "Sign in with the account that created this room, then try Rejoin as Host again." },
          { status: 401 },
        );
      }
      if (!canHostDuringPrelaunch(claims, "game.on_my_list")) {
        return NextResponse.json({ error: prelaunchHostError() }, { status: 403 });
      }
      return NextResponse.json({
        success: true,
        ...(await recoverOnMyListHost(body.code, claims.sub, isPrivilegedGamesSession(claims))),
      });
    }

    if (body.intent === "join") {
      return NextResponse.json({ success: true, ...(await joinOnMyListRoom(body.code, body.name)) });
    }
    return NextResponse.json({ error: "Unknown request." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to open game." }, { status: 400 });
  }
}

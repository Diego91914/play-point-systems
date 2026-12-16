import { NextRequest, NextResponse } from "next/server";
import {
  actRoom,
  getRoom,
} from "@/lib/play-point-core/sounds-wrong-server";
import { acceptInputRequest } from "@/lib/play-point-core/sounds-wrong-rate-limit";
type Context = { params: Promise<{ code: string }> };
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: NextRequest, { params }: Context) {
  try {
    const { code } = await params;
    return NextResponse.json(
      {
        success: true,
        ...(await getRoom(
          code,
          request.headers.get("x-room-player"),
          request.headers.get("authorization")?.replace(/^Bearer /, ""),
        )),
      },
      { headers },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to load game.",
      },
      { status: 400, headers },
    );
  }
}
export async function POST(request: NextRequest, { params }: Context) {
  try {
    const { code } = await params,
      body = await request.json();
    if (body.action === "submit" || body.action === "vote") {
      if (typeof body.token !== "string" || !/^(?:[a-f0-9]{64}|[A-Za-z0-9_-]{43})$/.test(body.token)) {
        return NextResponse.json({ error: "Invalid player session." }, { status: 403, headers });
      }
      if (!acceptInputRequest(body.token, request.headers.get("x-vercel-forwarded-for") ?? "")) {
        return NextResponse.json({ error: "Too many requests. Try again shortly." }, {
          status: 429, headers: { ...headers, "Retry-After": "10" },
        });
      }
    }
    return NextResponse.json(
      {
        success: true,
        ...(await actRoom(
          code,
          body.playerId,
          body.token,
          body.action,
          body.payload,
        )),
      },
      { headers },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to update game.",
      },
      { status: 400, headers },
    );
  }
}

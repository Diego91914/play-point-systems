import { NextRequest, NextResponse } from "next/server";
import { shotPreviewOrigin, shotServerHeaders } from "@/lib/play-point-core/preview-connection";
import {
  BUILDER_GAMES_SESSION_TTL_SECONDS,
  createGamesSessionToken,
  GAMES_SESSION_COOKIE,
  verifyGamesSessionToken,
} from "@/lib/play-point-core/games-session";

function privateAccessUrl() {
  return (shotPreviewOrigin() ?? "https://shot-caddy-web.vercel.app") + "/shot-caddy/api/private-access";
}

function noStoreJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: NextRequest) {
  try {
    // Prefer verifying the submitted builder password directly. This avoids relying
    // on a legacy Shot Caddy cookie surviving the Play Amplified reverse proxy.
    const body = await request.json().catch(() => ({}));
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    let builderActive = false;
    if (code) {
      const verification = await fetch(privateAccessUrl(), {
        method: "POST",
        headers: shotServerHeaders({ "Content-Type": "application/json" }),
        redirect: "error",
        body: JSON.stringify({ code }),
        cache: "no-store",
      });
      const payload = await verification.json().catch(() => ({}));
      // Shot Caddy POST validates the password with { success: true };
      // GET validates an existing cookie with { builderActive: true }.
      builderActive = verification.ok && payload?.success === true;
    } else {
      // Keep the cookie path for existing sessions/backward compatibility.
      const privateAccessCookie = request.cookies.get("sc_private_access")?.value ?? "";
      if (privateAccessCookie) {
        const verification = await fetch(privateAccessUrl(), {
          method: "GET",
          headers: shotServerHeaders({ Cookie: `sc_private_access=${privateAccessCookie}` }),
          redirect: "error",
          cache: "no-store",
        });
        const payload = await verification.json().catch(() => ({}));
        builderActive = verification.ok && payload?.builderActive === true;
      }
    }

    if (!builderActive) {
      return noStoreJson({ builderActive: false, error: "Invalid builder access password." }, 401);
    }

    // Never replace a real Founder account identity with a generic builder session.
    const existingClaims = await verifyGamesSessionToken(
      request.cookies.get(GAMES_SESSION_COOKIE)?.value,
    );
    if (existingClaims?.role === "founder") {
      return noStoreJson({
        success: true,
        builderActive: true,
        account: { role: "founder", founder: true },
      });
    }

    const sessionToken = await createGamesSessionToken(
      {
        sub: "builder-access",
        email: "Builder Access",
        role: "builder",
        entitlements: ["*"],
      },
      { ttlSeconds: BUILDER_GAMES_SESSION_TTL_SECONDS },
    );

    const response = noStoreJson({ success: true, builderActive: true });
    response.cookies.set({
      name: GAMES_SESSION_COOKIE,
      value: sessionToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: BUILDER_GAMES_SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("POST /api/games/account/builder-session failed:", error);
    return noStoreJson({ error: "Unable to open builder access right now." }, 500);
  }
}

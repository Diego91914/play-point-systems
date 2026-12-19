import { NextResponse } from "next/server";
import { requireGamesSupabaseUser, buildGamesSessionInput } from "@/lib/play-point-core/games-access-server";
import { createGamesSessionToken } from "@/lib/play-point-core/games-session";

// Exchanges an existing Supabase identity for the same signed game claims used
// by the web. No client-supplied role or entitlement is trusted.
export async function POST(request: Request) {
  try {
    const user = await requireGamesSupabaseUser(request);
    const account = await buildGamesSessionInput(user);
    const token = await createGamesSessionToken(account);
    return NextResponse.json({ token, account: { email: account.email, role: account.role } }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Unable to verify account." }, {
      status: 401, headers: { "Cache-Control": "private, no-store" },
    });
  }
}

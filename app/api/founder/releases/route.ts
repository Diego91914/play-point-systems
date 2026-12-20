import { NextResponse } from "next/server";
import { defaultRelease, RELEASE_GAME_IDS, validRelease } from "@/lib/play-point-core/release-policy";
import { readAllReleases, readRelease, requireReleaseFounder } from "@/lib/play-point-core/release-server";
import { getSupabaseServerClient } from "@/lib/play-point-core/quick-score-supabase";

const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  try { await requireReleaseFounder(request); }
  catch { return NextResponse.json({ error: "Founder sign-in required." }, { status: 403, headers }); }
  try {
    const gameId = new URL(request.url).searchParams.get("gameId");
    if (gameId) {
      if (!RELEASE_GAME_IDS.includes(gameId)) return NextResponse.json({ error: "Unknown game." }, { status: 400, headers });
      const { data, error } = await getSupabaseServerClient().from("pa_game_release_audit")
        .select("revision,actor_id,changed_at,previous_policy,new_policy").eq("game_id", gameId)
        .order("revision", { ascending: false }).limit(100);
      if (error) throw error;
      return NextResponse.json({ policy: await readRelease(gameId), audit: data }, { headers });
    }
    return NextResponse.json({ policies: await readAllReleases() }, { headers });
  } catch { return NextResponse.json({ error: "Release storage unavailable. Apply the release migration before editing." }, { status: 503, headers }); }
}
export async function PUT(request: Request) {
  let actor: string;
  try { actor = await requireReleaseFounder(request); }
  catch { return NextResponse.json({ error: "Founder sign-in required." }, { status: 403, headers }); }
  const policy = await request.json().catch(() => null);
  if (!validRelease(policy)) return NextResponse.json({ error: "Invalid release policy or unsupported mobile client." }, { status: 400, headers });
  try {
    const { data, error } = await getSupabaseServerClient().rpc("pa_update_game_release", {
      p_game_id: policy.gameId, p_policy: policy, p_expected_revision: policy.revision, p_actor: actor,
      p_default: defaultRelease(policy.gameId),
    });
    if (error?.code === "40001") return NextResponse.json({ error: "Another edit was saved. Reload and try again." }, { status: 409, headers });
    if (error) throw error;
    return NextResponse.json({ policy: { ...policy, revision: data } }, { headers });
  } catch { return NextResponse.json({ error: "Release save failed. Check the release migration." }, { status: 503, headers }); }
}

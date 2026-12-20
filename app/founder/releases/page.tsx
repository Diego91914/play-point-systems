import { cookies } from "next/headers";
import { GAMES_SESSION_COOKIE, verifyGamesSessionToken } from "@/lib/play-point-core/games-session";
import { ReleaseManager } from "./ReleaseManager";
export const dynamic = "force-dynamic";
export default async function Page() {
  const claims = await verifyGamesSessionToken((await cookies()).get(GAMES_SESSION_COOKIE)?.value);
  return <main className="mx-auto max-w-5xl space-y-5 p-6 text-white">
    <h1 className="text-3xl font-black">Game Release Manager</h1>
    <ReleaseManager authorized={claims?.role === "founder"} />
  </main>;
}

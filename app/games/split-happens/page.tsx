import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { GAMES_SESSION_COOKIE, isPrivilegedGamesSession, verifyGamesSessionToken } from "@/lib/play-point-core/games-session";
import SplitHappens from "./SplitHappens";

export const metadata = { title: "Split Happens | Play Amplified", robots: { index: false } };

export default async function Page() {
  const session = await verifyGamesSessionToken((await cookies()).get(GAMES_SESSION_COOKIE)?.value);
  if (!session || !isPrivilegedGamesSession(session)) notFound();
  return <SplitHappens key={session.sub} account={session.sub} />;
}

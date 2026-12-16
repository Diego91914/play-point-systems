import type { Metadata } from "next";
import { SiteShell } from "@/app/components/SiteShell";
import { GameAtmosphere } from "@/app/games/_components/GameAtmosphere";
import { RoomInviteSessionGuard } from "@/app/games/_components/RoomInviteSessionGuard";
import { SoundsWrongClient } from "./SoundsWrongClient";
export const metadata: Metadata = {
  title: "Sounds Wrong! | Play Amplified",
  description:
    "It’s not what you’re thinking. Suspicious clues. Innocent answers.",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <SiteShell current="games">
      <GameAtmosphere variant="social">
        <RoomInviteSessionGuard
          credentialsInHeaders
          storageKey="pps-sounds-wrong-session"
          roomApiBase="/api/games/sounds-wrong"
        >
          <SoundsWrongClient />
        </RoomInviteSessionGuard>
      </GameAtmosphere>
    </SiteShell>
  );
}

import { LibraryShelf } from "./_components/LibraryShelf";
import { SplitHappensTile } from "@/app/play-amplified/SplitHappensTile";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SiteShell } from "@/app/components/SiteShell";
import { GameCoverArt } from "@/app/play-amplified/GameCoverArt";
import { loadGamesLibraryForClaims } from "@/lib/play-point-core/games-access-server";
import {
  GAMES_SESSION_COOKIE,
  verifyGamesSessionToken,
  isPrivilegedGamesSession,
} from "@/lib/play-point-core/games-session";
import {
  MASTER_GAME_CATALOG,
  withWolfDoubles,
  type MasterGameEntry,
} from "@/lib/play-point-core/master-game-catalog";
import { GameAtmosphere } from "./_components/GameAtmosphere";
import { GamesAccountBar } from "./_components/GamesAccountBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Games | Play Amplified",
  description: "Your Play Amplified game library and direct Play Now access.",
  alternates: { canonical: "/games" },
  robots: { index: false, follow: false, noarchive: true },
};

const MASTER_TO_PRODUCT_SKU: Record<string, string | undefined> = {
  "chain-reaction": "game.chain_reaction",
  "how-close": "game.how_close",
  "on-my-list": "game.on_my_list",
  "inside-man": "game.inside_man",
  "last-call": "game.last_call_blackwood",
  "phone-holdem": "game.phone_holdem",
  "play-point-trivia": "game.play_point_trivia",
  "thats-your-story": "game.thats_your_story",
  "sounds-wrong": "game.sounds_wrong",
  "clear-the-stack": "game.clear_the_stack",
  "shot-classic": "shot_caddy.mode.classic",
  "shot-chaos": "shot_caddy.mode.chaos",
  "battle-mode": "shot_caddy.mode.battle",
  "call-your-score": "shot_caddy.mode.cys",
  "challenge-skins-pro": "shot_caddy.mode.csp",
  "card-shark-classic": "shot_caddy.mode.card_shark",
  "card-shark-stud": "shot_caddy.mode.card_shark",
  "card-shark-draw": "shot_caddy.mode.card_shark",
  "quest-digital": "quest_caddy.experience",
  "quest-disc-golf": "quest_caddy.experience",
};

type LibraryEntry = MasterGameEntry & { owned: boolean };

const LIBRARY_PRODUCT_GROUPS = [
  {
    id: "card-shark-classic",
    memberIds: ["card-shark-classic", "card-shark-stud", "card-shark-draw"],
    title: "Card Shark",
    description: "Classic has no betting. Stud adds progressive betting with play chips; Draw adds play-chip betting plus a discard and replacement-card decision.",
    launchHref: "/shot-caddy/mode/card-shark",
  },
  {
    id: "atw-ladder",
    memberIds: ["atw-ladder", "atw-sprint", "atw-survival"],
    title: "Around The World",
    description: "Choose Ladder, Sprint, or Survival for three ways to race stations around one basket.",
    launchHref: "/shot-caddy/mode/around-the-world",
  },
  {
    id: "quest-digital",
    memberIds: ["quest-digital", "quest-disc-golf"],
    title: "Quest Caddy",
    description: "One Quest Caddy product with a persistent Digital Adventure, Company Adventure, and a separate Disc Golf Journey; each path keeps its own campaign.",
    launchHref: "/shot-caddy/mode/quest-caddy",
  },
] as const;

type LibraryProductGroup = (typeof LIBRARY_PRODUCT_GROUPS)[number];

const LIBRARY_GROUP_BY_MEMBER = new Map<string, LibraryProductGroup>(
  LIBRARY_PRODUCT_GROUPS.flatMap((group) =>
    group.memberIds.map((memberId) => [memberId, group] as const),
  ),
);

function GameCard({ game }: { game: LibraryEntry }) {
  return (
    <a href={game.launchHref} aria-label={`Play ${game.title}`}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-2.5 transition-colors hover:border-amber-200/50 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl">
        <GameCoverArt gameId={game.id} />
      </div>
      <div className="flex min-w-0 flex-col items-start">
        <h3 className="text-lg font-black leading-tight tracking-tight text-white [overflow-wrap:anywhere]">{game.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-5 text-white/75">{game.description}</p>
        <span className="mt-2 text-sm font-bold text-amber-200 group-hover:underline">{game.status === "live" ? "Play now →" : "Play preview →"}</span>
      </div>
    </a>
  );
}

function categoryFor(game: LibraryEntry) {
  if (game.id === "last-call" || game.lane === "adventure") return "Adventure";
  if (game.lane === "social") return "Social & Cards";
  if (game.lane === "trivia") return "Trivia";
  return "Disc golf";
}

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<{ locked?: string; view?: string }>;
}) {
  const cookieStore = await cookies();
  const claims = await verifyGamesSessionToken(cookieStore.get(GAMES_SESSION_COOKIE)?.value);
  if (!claims) redirect("/games/sign-in?next=%2Fgames");

  const [productLibrary, params] = await Promise.all([
    loadGamesLibraryForClaims(claims),
    searchParams,
  ]);

  const founder = claims.role === "founder";
  const fullAccess = isPrivilegedGamesSession(claims);
  const ownedProductSkus = new Set(productLibrary.filter((game) => game.owned).map((game) => game.sku));

  const shelf: LibraryEntry[] = MASTER_GAME_CATALOG.map((game) => {
    const productSku = MASTER_TO_PRODUCT_SKU[game.id] ?? null;
    return {
      ...game,
      owned: fullAccess || Boolean(productSku && ownedProductSkus.has(productSku)),
    };
  });

  const emittedGroups = new Set<string>();
  const ownedGames: LibraryEntry[] = shelf.flatMap((game) => {
    if (!game.owned) return [];
    const group = LIBRARY_GROUP_BY_MEMBER.get(game.id);
    if (!group) return withWolfDoubles(game);
    if (emittedGroups.has(group.id)) return [];
    emittedGroups.add(group.id);
    const members = shelf.filter((candidate) =>
      group.memberIds.some((memberId) => memberId === candidate.id),
    );
    const representative = shelf.find((candidate) => candidate.id === group.id) ?? game;
    return [{
      ...representative,
      title: group.title,
      parentTitle: game.family,
      description: group.description,
      launchHref: group.launchHref,
      owned: members.some((member) => member.owned),
    }];
  });

  return (
    <SiteShell current="games" variant="play-amplified">
      <GameAtmosphere variant="library">
        <section id="ready-to-play" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-5 sm:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-amber-200">
                {fullAccess ? `${founder ? "Founder" : "Builder"} · All Access` : "Your library"}
              </div>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">My Games <span className="ml-1 rounded-full bg-white/10 px-2.5 py-1 align-middle text-sm tracking-normal text-white/80">{ownedGames.length + Number(fullAccess)}</span></h1>
            </div>
            <nav aria-label="Library" className="flex items-center gap-2 text-sm font-semibold">
              <a href="#library-account" className="inline-flex min-h-11 items-center text-white/80">Account</a>
              <Link href="/play-amplified" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3 text-white">Discover</Link>
            </nav>
          </div>
          {params.locked ? (
            <div className="mb-4 rounded-2xl border border-amber-300/25 bg-amber-300/10 px-5 py-4 text-sm text-amber-50">
              That game is not included with this account yet. <Link href="/play-amplified" className="font-black underline underline-offset-4">Browse Play Amplified</Link> to explore it.
            </div>
          ) : null}

          {ownedGames.length || fullAccess ? (
            <LibraryShelf items={[
              ...(fullAccess ? [{ id: "split-happens", name: "Split Happens", category: "Disc golf", card: <SplitHappensTile library /> }] : []),
              ...ownedGames.map(game => ({
                id: game.id,
                name: [game.title, game.family, game.parentTitle, ...(LIBRARY_PRODUCT_GROUPS.find(group => group.id === game.id)?.memberIds ?? [])].join(" "),
                category: categoryFor(game),
                card: <GameCard game={game} />,
              })),
            ]} />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-lg font-bold text-white">Your library is empty.</p>
              <Link href="/play-amplified" className="mt-3 inline-flex min-h-11 items-center font-bold text-amber-200">Discover games →</Link>
            </div>
          )}
          <div className="mt-6" id="library-account">
            <GamesAccountBar email={claims.email} founder={founder} />
            <Link href="/play" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-amber-200">Play launcher →</Link>
          </div>
        </section>
      </GameAtmosphere>
    </SiteShell>
  );
}

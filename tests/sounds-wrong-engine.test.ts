import { describe, expect, it } from "vitest";
import { act, defaults, emptyScore, matches, project, ratings, tick, type Config, type Player, type Room } from "@/lib/play-point-core/sounds-wrong-engine";
import { riddles } from "@/lib/play-point-core/sounds-wrong-riddles";

function setup(count: number, config: Partial<Config> = {}) {
  const players = Array.from({ length: count }, (_, i): Player => ({
    ...emptyScore(), id: `p${i}`, seat: i, name: `Player ${i}`, tokenHash: "private", spectator: false, adult: true, named: false,
  }));
  const room: Room = {
    code: "ABCDEF", hostPlayerId: players[0].id, hostAccountId: "account", players,
    config: { ...defaults, ...config }, phase: "lobby", round: 0, clue: 0, step: 0, deadline: null,
    paused: false, remaining: null, deck: [], history: [], entries: [], ballot: [], votes: {}, nominations: {},
  };
  let entry = 0;
  const move = (action: string, payload = {}, player = 0, now = 1000) =>
    act(room, players[player], action, { step: room.step, ...payload }, riddles, now, "entry-" + ++entry);
  return { room, move, players };
}
describe("Sounds Wrong! content and matching", () => {
  it("has 300 active, individually written riddle progressions with distinct answers, clues, and IDs", () => {
    expect(riddles).toHaveLength(300);
    expect(new Set(riddles.map(r => r.id)).size).toBe(300);
    expect(new Set(riddles.map(r => r.answer.toLowerCase())).size).toBe(300);
    expect(new Set(riddles.flatMap(r => r.clues)).size).toBe(900);
    for (const rating of ratings) expect(riddles.filter(r => r.rating === rating)).toHaveLength(100);
    for (const riddle of riddles) {
      expect(riddle.active && riddle.version > 0 && Boolean(riddle.category) && Boolean(riddle.difficulty)).toBe(true);
      expect(riddle.clues).toHaveLength(3);
      riddle.clues.forEach(clue => expect(clue.trim().length).toBeGreaterThan(15));
      expect(matches(riddle.answer, riddle)).toBe(true);
      riddle.aliases.forEach(alias => expect(matches(alias, riddle)).toBe(true));
    }
  });
  it("matches articles, punctuation, plurals, explicit synonyms and bounded spelling variants", () => {
    const iron = riddles.find(r => r.answer === "Clothes iron")!;
    for (const answer of [" An Iron! ", "steam  irons", "THE CLOTHES-IRON", "clothse iron"]) expect(matches(answer, iron)).toBe(true);
    for (const answer of ["flat iron for hair", "ironing board", "icon", "wooden iron stand", "wrong"]) expect(matches(answer, iron)).toBe(false);
  });
});
describe("Sounds Wrong! rounds", () => {
  for (const count of [2, 3, 4, 5, 8, 12, 20]) {
    for (const rating of ratings) {
      for (const mode of ["Think Clean", "Quick & Dirty", "Twisted Minds"] as const) {
        if (count === 2 && mode === "Twisted Minds") continue;
        it(`completes five ${rating} ${mode} rounds for ${count} players`, () => {
          const { room, move, players } = setup(count, { rating, mode, rounds: 5, seconds: 0 });
          move("start");
          const first = [...room.deck];
          expect(new Set(first).size).toBe(5);
          for (let round = 0; round < 5; round++) {
            if (mode === "Twisted Minds") {
              players.forEach((_, i) => move("submit", { text: "A runaway bucket " + i }, i));
              move("close");
              move("voting");
              const entries = room.ballot.map(id => room.entries.find(e => e.id === id)!);
              players.forEach((p, i) => move("vote", { entry: entries.find(e => e.player !== p.id)!.id }, i));
            } else {
              players.forEach((_, i) => move("submit", { text: "A wrong guess " + i }, i));
              move("clue");
              if (mode === "Quick & Dirty") move("submit", { text: room.current!.answer });
              else players.forEach((_, i) => move("submit", { text: room.current!.answer }, i));
              move("skip");
            }
            expect(room.phase).toBe("results");
            move("next");
          }
          expect(room.phase).toBe("over");
          expect(players.reduce((sum, player) => sum + player.score, 0)).toBe(
            (mode === "Twisted Minds" ? count : mode === "Quick & Dirty" ? 3 : 2 * count) * 5);
          move("again");
          expect(room.deck.every(id => !first.includes(id))).toBe(true);
          expect(players.every(p => p.score === 0)).toBe(true);
        });
      }
    }
  }
  it("keeps secrets private, rejects stale and duplicate moves, and resumes the original deadline", () => {
    const { room, move, players } = setup(4);
    players[0].spectator = false;
    players[3].spectator = true;
    move("start");
    const step = room.step;
    move("submit", { text: "my private wrong answer" }, 1);
    expect(() => move("submit", { text: "another guess" }, 1)).toThrow();
    expect(() => move("clue", {}, 1)).toThrow();
    expect(() => move("submit", { text: "spectator" }, 3)).toThrow();
    for (const player of players) {
      const view = project(room, player, 1000, 1);
      expect(view.clues).toEqual([room.current!.clues[0]]);
      expect(view.answer).toBeUndefined();
      expect(JSON.stringify(view)).not.toContain("my private wrong answer");
      expect(JSON.stringify(view)).not.toContain("tokenHash");
    }
    move("pause", {}, 0, 2000);
    expect(tick(room, 20000)).toBe(false);
    move("resume", {}, 0, 20000);
    expect(room.deadline).toBe(34000);
    expect(tick(room, 34000)).toBe(true);
    expect(() => move("submit", { text: "stale", step })).toThrow(/advanced/);
    move("close");
    expect(project(room, players[3], 35000, 3).answer).toBe(room.current!.answer);
    move("approve", { entry: room.entries[0].id });
    expect(players[1].score).toBe(3);
    expect(() => move("approve", { entry: room.entries[0].id })).toThrow();
  });
  it("requires consent for adults and supports a moderator plus viewers", () => {
    const { room, move, players } = setup(4, { rating: "Adults Only", hostPlays: false });
    players[3].spectator = true;
    players[3].adult = false;
    expect(() => move("start")).toThrow(/confirm/);
    move("consent", { adult: true }, 3);
    move("start");
    expect(project(room, players[0], 1000, 1).players).toHaveLength(2);
    expect(() => move("submit", { text: room.current!.answer })).toThrow();
    move("submit", { text: room.current!.answer }, 1);
    move("submit", { text: room.current!.answer }, 2);
    move("voting");
    expect(room.phase).toBe("results");
  });
  it("awards tied humor bonuses, allows abstention, and blocks votes for your own answer", () => {
    const { room, move, players } = setup(3, { seconds: 0 });
    move("start");
    move("submit", { text: "a tiny tractor" });
    move("submit", { text: "a tall hat" }, 1);
    move("clue");
    move("submit", { text: "a short tractor" });
    move("close");
    move("nominate", { entry: room.entries[0].id });
    move("voting");
    expect(room.ballot).toContain(room.entries[0].id);
    expect(room.ballot).not.toContain(room.entries[2].id);
    expect(() => move("vote", { entry: room.entries[0].id })).toThrow();
    move("vote", { entry: room.entries[1].id });
    expect(() => move("vote", { entry: room.entries[1].id })).toThrow();
    move("vote", { entry: room.entries[0].id }, 1);
    move("vote", { entry: null }, 2);
    expect(players.map(p => p.score)).toEqual([1, 1, 0]);
  });
  it("requires three players in Twisted Minds and skips an empty ballot", () => {
    const { move, room } = setup(2, { mode: "Twisted Minds" });
    expect(() => move("start")).toThrow();
    const three = setup(3, { mode: "Twisted Minds" });
    three.move("start");
    three.move("close");
    three.move("voting");
    expect(three.room.phase).toBe("results");
    expect(room.phase).toBe("lobby");
  });
});

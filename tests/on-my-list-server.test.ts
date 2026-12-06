import { describe, expect, it, vi } from "vitest";
import {
  actOnMyListRoom,
  createOnMyListRoom,
  getOnMyListRoom,
  joinOnMyListRoom,
  issueOnMyListPlayerRecovery,
  recoverOnMyListPlayer,
  canRecoverOnMyListHost,
} from "@/lib/play-point-core/on-my-list-server";

vi.mock("@/lib/play-point-core/quick-score-supabase", () => {
  type Row = { code: string; version: number };
  const rooms = new Map<string, Row>();

  return {
    getSupabaseServerClient: () => ({
      from: () => {
        const filters = new Map<string, string | number>();
        let update: Partial<Row> | undefined;
        const query = {
          async insert(row: Row) {
            rooms.set(row.code, structuredClone(row));
            return { error: null };
          },
          update(values: Partial<Row>) {
            update = values;
            return query;
          },
          select: () => query,
          eq(field: string, value: string | number) {
            filters.set(field, value);
            return query;
          },
          async maybeSingle() {
            const row = rooms.get(String(filters.get("code")));
            if (!row || (update && filters.get("version") !== row.version)) {
              return { data: null, error: null };
            }
            if (update) rooms.set(row.code, { ...row, ...structuredClone(update) });
            return { data: structuredClone(rooms.get(row.code)), error: null };
          },
        };
        return query;
      },
    }),
  };
});

async function setupRoom() {
  const host = await createOnMyListRoom("John", "host-account");
  const { code } = host;
  const players = [
    host,
    await joinOnMyListRoom(code, "Tyler"),
    await joinOnMyListRoom(code, "Olivia"),
  ];
  const act = (player: typeof host, action: string, payload?: Record<string, unknown>) =>
    actOnMyListRoom(code, player.playerId, player.token, action, payload).then(result => result.state);
  const read = (player: typeof host) =>
    getOnMyListRoom(code, player.playerId, player.token).then(result => result.state);
  const findPlayer = (id: string | undefined) => players.find(player => player.playerId === id)!;
  async function submitBoard(spotlight: typeof host) {
    return act(spotlight, "submit-board", { answers: ["Pizza", "Tacos", "Pasta", "Salad", "Soup"] });
  }

  const setup = await act(host, "start");
  const spotlight = findPlayer(setup.surveyed?.id);
  const board = await submitBoard(spotlight);
  const guesser = findPlayer(board.currentGuesser?.id);
  return { act, read, findPlayer, host, spotlight, board, guesser, submitBoard };
}

describe("On My List Spotlight controls", () => {
  it("keeps answers private and applies competing decisions only once", async () => {
    const { act, read, spotlight, board, guesser } = await setupRoom();
    const { version } = board;
    expect(board.answers[0].text).toBe("Pizza");
    expect((await read(guesser)).answers.every(answer => answer.text === "")).toBe(true);

    await expect(act(guesser, "miss", { version })).rejects.toThrow("Only the Spotlight Player");
    await expect(act(guesser, "reveal-answer", { version, index: 0 })).rejects.toThrow("Only the Spotlight Player");
    await expect(act(spotlight, "got-it")).rejects.toThrow("Unknown action");

    const [reveal, miss] = await Promise.allSettled([
      act(spotlight, "reveal-answer", { version, index: 0 }),
      act(spotlight, "miss", { version }),
    ]);
    expect(reveal.status).toBe("fulfilled");
    expect(miss.status).toBe("rejected");
    const resumed = await read(guesser);
    expect(resumed.answers[0]).toMatchObject({ text: "Pizza", foundBy: guesser.playerId, revealed: true });
    expect(resumed.answers[1].text).toBe("");
    expect(resumed.players.find(player => player.id === guesser.playerId)?.score).toBe(board.answers[0].points);
    expect(resumed.currentGuesser?.id).not.toBe(guesser.playerId);
    expect(resumed.misses).toEqual({});
    await expect(act(spotlight, "miss", { version })).rejects.toThrow("The turn changed");
    await expect(act(spotlight, "reveal-answer", { version: resumed.version, index: 0 }))
      .rejects.toThrow("Choose an unrevealed answer");
  });

  it("lets only the host issue a single-use link that restores an active guest seat", async () => {
    const { act, read, host, spotlight, board, guesser, findPlayer } = await setupRoom();
    const scored = await act(spotlight, "reveal-answer", { version: board.version, index: 0 });
    const guest = guesser.playerId === host.playerId ? findPlayer(scored.currentGuesser?.id) : guesser;
    await expect(canRecoverOnMyListHost(host.code, "host-account", false)).resolves.toBe(true);
    await expect(canRecoverOnMyListHost(host.code, "other-account", false)).resolves.toBe(false);
    await expect(issueOnMyListPlayerRecovery(host.code, guest.playerId, guest.token, guest.playerId)).rejects.toThrow("Only the host");
    await expect(issueOnMyListPlayerRecovery(host.code, host.playerId, host.token, host.playerId)).rejects.toThrow("Choose a guest");
    const { recovery } = await issueOnMyListPlayerRecovery(host.code, host.playerId, host.token, guest.playerId);
    expect(JSON.stringify(await read(guest))).not.toContain("recovery");
    const restored = await recoverOnMyListPlayer(host.code, recovery);
    expect(restored.playerId).toBe(guest.playerId);
    expect(restored.state.status).toBe("guessing");
    expect(restored.state.players).toEqual(scored.players);
    expect(restored.state.currentGuesser).toEqual(scored.currentGuesser);
    expect(restored.state.answers[0].revealed).toBe(true);
    await expect(read(guest)).rejects.toThrow("Invalid player session");
    await expect(recoverOnMyListPlayer(host.code, recovery)).rejects.toThrow("expired or was used");
  });

  it("eliminates guessers at three misses, rotates the Spotlight, and invalidates rematch actions", async () => {
    const { act, findPlayer, host, spotlight, board, guesser, submitBoard } = await setupRoom();
    let turn = board;
    for (let i = 0; i < 5; i++) turn = await act(spotlight, "miss", { version: turn.version });
    expect(turn.misses[guesser.playerId]).toBe(3);
    expect(turn.currentGuesser?.id).not.toBe(guesser.playerId);
    const completed = await act(spotlight, "miss", { version: turn.version });
    expect(completed.status).toBe("round-reveal");
    expect(completed.answers[0]).toMatchObject({ text: "Pizza", foundBy: null });
    const next = await act(host, "next");
    expect(next.surveyed?.id).not.toBe(spotlight.playerId);

    await act(host, "restart");
    const rematch = await act(host, "start");
    const newSpotlight = findPlayer(rematch.surveyed?.id);
    await submitBoard(newSpotlight);
    await expect(act(newSpotlight, "miss", { version: board.version })).rejects.toThrow("The turn changed");
  });
});

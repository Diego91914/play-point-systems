import { beforeEach, expect, it, vi } from "vitest";
import type { Room } from "@/lib/play-point-core/sounds-wrong-engine";

const db = vi.hoisted(() => ({ row: null as null | { code: string; state: Room; version: number; updated_at: string; expires_at: string } }));
vi.mock("@/lib/play-point-core/quick-score-supabase", () => ({
  getSupabaseServerClient: () => ({
    from: () => {
      const conditions: Record<string, unknown> = {};
      let changes: Partial<NonNullable<typeof db.row>> | undefined;
      const query = {
        insert: (row: NonNullable<typeof db.row>) => {
          db.row = structuredClone({ ...row, updated_at: new Date().toISOString() });
          return Promise.resolve({ error: null });
        },
        select: () => query,
        eq: (key: string, val: unknown) => { conditions[key] = val; return query; },
        update: (values: typeof changes) => { changes = values; return query; },
        maybeSingle: async () => {
          await Promise.resolve();
          const row = db.row;
          if (!row || !Object.entries(conditions).every(([key, val]) => row[key as keyof typeof row] === val)) {
            return { data: null, error: null };
          }
          if (changes) Object.assign(row, structuredClone(changes));
          return { data: structuredClone(row), error: null };
        },
      };
      return query;
    },
  }),
}));
import { actRoom, createRoom, getRoom, joinRoom, recoverHost, recoverPlayer } from "@/lib/play-point-core/sounds-wrong-server";

beforeEach(() => { db.row = null; });
const code = "ABCDEF";
const expires = () => new Date(Date.now() + 60_000).toISOString();
it("serializes simultaneous winners and restores the same player after recoveries", async () => {
  const host = await createRoom("Host", "owner", code, expires());
  const guest = await joinRoom(code, "Guest", "e".repeat(64), false);
  const viewer = await joinRoom(code, "Crowd", "f".repeat(64), true);
  const settings = await actRoom(code, host.playerId, host.token, "settings",
    { ...host.state.config, mode: "Quick & Dirty", step: host.state.step });
  const first = await actRoom(code, host.playerId, host.token, "start", { step: settings.state.step });
  const answer = db.row!.state.current!.answer;
  const view = await getRoom(code, viewer.playerId, viewer.token);
  expect(view.state.clues).toHaveLength(1);
  expect(view.state.answer).toBeUndefined();
  await expect(actRoom(code, viewer.playerId, viewer.token, "submit", { text: answer, step: first.state.step })).rejects.toThrow();
  await expect(getRoom(code, guest.playerId, viewer.token)).rejects.toThrow();
  const race = await Promise.allSettled([host, guest].map(p =>
    actRoom(code, p.playerId, p.token, "submit", { text: answer, step: first.state.step })));
  expect(race.filter(result => result.status === "fulfilled")).toHaveLength(1);
  expect(db.row!.state.players.reduce((total, p) => total + p.score, 0)).toBe(3);
  expect((await getRoom(code, viewer.playerId, viewer.token)).state.answer).toBe(answer);
  expect((await joinRoom(code, "Guest", "e".repeat(64), false)).playerId).toBe(guest.playerId);
  expect((await recoverHost(code, "unrelated", true)).canRecover).toBe(false);
  await expect(recoverHost(code, "unrelated")).rejects.toThrow();
  const recovered = await recoverHost(code, "owner");
  expect(recovered.playerId).toBe(host.playerId);
  await expect(getRoom(code, host.playerId, host.token)).rejects.toThrow();
  const link = await actRoom(code, recovered.playerId, recovered.token, "recovery", { player: guest.playerId });
  const rejoin = await recoverPlayer(code, link.recovery);
  expect(rejoin.playerId).toBe(guest.playerId);
  expect(rejoin.state.phase).toBe("reveal");
  expect(rejoin.state.me.score).toBe(db.row!.state.players.find(p => p.id === guest.playerId)!.score);
  await expect(recoverPlayer(code, link.recovery)).rejects.toThrow();
});

it("rate limits repeated input attempts without consuming another player's allowance", async () => {
  const { acceptInputRequest } = await import("@/lib/play-point-core/sounds-wrong-rate-limit");
  for (let i = 0; i < 16; i++) expect(acceptInputRequest("token-one", "address", 1)).toBe(true);
  expect(acceptInputRequest("token-one", "address", 2)).toBe(false);
  expect(acceptInputRequest("token-two", "address", 2)).toBe(true);
  expect(acceptInputRequest("token-one", "address", 10_001)).toBe(true);
});

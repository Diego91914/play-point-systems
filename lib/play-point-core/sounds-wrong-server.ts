import "server-only";
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { getSupabaseServerClient } from "./quick-score-supabase";
import { act, defaults, emptyScore, project, tick, type Room, type Player } from "./sounds-wrong-engine";
import { riddles } from "./sounds-wrong-riddles";

const TABLE = "ppl_sounds_wrong_rooms";
type Row = {
  code: string;
  state: Room;
  version: number;
  updated_at: string;
  expires_at: string;
};
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");
function codeOf(value: unknown) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-Z2-9]{6}$/.test(code)) throw new Error("Enter a valid room code.");
  return code;
}
function nameOf(value: unknown) {
  const name =
    typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, " ").trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > 24)
    throw new Error("Enter a name up to 24 characters.");
  return name;
}
function auth(state: Room, id: unknown, secret: unknown) {
  const p = state.players.find((p) => p.id === id);
  if (!p || typeof secret !== "string" || !/^(?:[a-f0-9]{64}|[A-Za-z0-9_-]{43})$/.test(secret))
    throw new Error("Invalid player session.");
  const a = Buffer.from(p.tokenHash, "hex"),
    b = Buffer.from(hash(secret), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b))
    throw new Error("Invalid player session.");
  return p;
}
async function read(code: string): Promise<Row> {
  const { data, error } = await getSupabaseServerClient()
    .from(TABLE)
    .select("code,state,version,updated_at,expires_at")
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || Date.parse(data.expires_at) <= Date.now())
    throw new Error("Room not found or expired.");
  return data as Row;
}
async function mutate<T>(
  code: string,
  change: (state: Room) => T,
  skipWrite?: (result: T) => boolean,
) {
  for (let i = 0; i < 24; i++) {
    const row = await read(code);
    if (row.state.playAmplifiedEndedAt)
      throw new Error("The host ended this session.");
    const result = change(row.state);
    if (skipWrite?.(result)) return { state: row.state, result, version: row.version };
    const { data, error } = await getSupabaseServerClient()
      .from(TABLE)
      .update({
        state: row.state,
        version: row.version + 1,
        updated_at: new Date(
          Math.max(Date.now(), Date.parse(row.updated_at) + 1),
        ).toISOString(),
      })
      .eq("code", code)
      .eq("version", row.version)
      .eq("updated_at", row.updated_at)
      .select("code")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return { state: row.state, result, version: row.version + 1 };
  }
  throw new Error("The room is busy. Please retry.");
}
function newPlayer(name: string, secret: string, seat: number, spectator: boolean): Player {
  return { ...emptyScore(), id: randomUUID(), name, tokenHash: hash(secret), seat, spectator, adult: false, named: false };
}
export async function createRoom(nameValue: unknown, hostAccountId: string, reservedCode: string, expiresAt: string) {
  const code = codeOf(reservedCode);
  const secret = token();
  const player = newPlayer(nameOf(nameValue), secret, 0, false);
  const state: Room = {
    code, hostAccountId, hostPlayerId: player.id, players: [player],
    config: { ...defaults }, phase: "lobby", round: 0, clue: 0, step: 0,
    deadline: null, paused: false, remaining: null, deck: [], history: [],
    entries: [], ballot: [], nominations: {}, votes: {},
  };
  const { error } = await getSupabaseServerClient().from(TABLE).insert({ code, state, version: 1, expires_at: expiresAt });
  if (error) throw new Error(error.message);
  return { code, playerId: player.id, token: secret, state: project(state, player, Date.now(), 1) };
}
export async function joinRoom(codeValue: unknown, nameValue: unknown, joinToken: unknown, watch: boolean) {
  const code = codeOf(codeValue);
  const name = nameOf(nameValue);
  if (typeof joinToken !== "string" || !/^[a-f0-9]{64}$/.test(joinToken)) throw new Error("Invalid join attempt.");
  const tokenHash = hash(joinToken);
  const { state, result, version } = await mutate(code, room => {
    const previous = room.players.find(player => player.tokenHash === tokenHash);
    if (previous) return { player: previous, reused: true };
    if (watch && !room.config.spectators) throw new Error("The host disabled spectators.");
    if (!watch && room.phase !== "lobby") throw new Error("This game has started. Rejoin from your original device.");
    if (room.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new Error("Choose a different display name.");
    const seat = Math.max(-1, ...room.players.map(p => p.seat)) + 1;
    const player = newPlayer(name, joinToken, seat, watch);
    room.players.push(player);
    return { player, reused: false };
  }, result => result.reused);
  return { code, playerId: result.player.id, token: joinToken, state: project(state, result.player, Date.now(), version) };
}
export async function recoverHost(codeValue: unknown, accountId: string, probe = false) {
  const code = codeOf(codeValue);
  if (probe) {
    const row = await read(code);
    return { canRecover: row.state.hostAccountId === accountId && !row.state.playAmplifiedEndedAt };
  }
  const secret = token();
  const { state, result, version } = await mutate(code, room => {
    if (room.hostAccountId !== accountId) throw new Error("This account is not the room host.");
    const player = room.players.find(p => p.id === room.hostPlayerId)!;
    player.tokenHash = hash(secret);
    return player;
  });
  return { code, playerId: result.id, token: secret, state: project(state, result, Date.now(), version) };
}
export async function getRoom(codeValue: unknown, id: unknown, secret: unknown) {
  const code = codeOf(codeValue);
  const row = await read(code);
  const player = auth(row.state, id, secret);
  const now = Date.now();
  if (row.state.playAmplifiedEndedAt || row.state.deadline === null || row.state.deadline > now) {
    return { state: project(row.state, player, now, row.version) };
  }
  const { state, result, version } = await mutate(code, room => {
    const player = auth(room, id, secret);
    return { player, changed: tick(room, Date.now()) };
  }, result => !result.changed);
  return { state: project(state, result.player, Date.now(), version) };
}
export async function actRoom(codeValue: unknown, id: unknown, secret: unknown, action: unknown, payload: unknown) {
  if (typeof action !== "string" || !payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Invalid action.");
  const entryId = randomUUID();
  const recovery = action === "recovery" ? token() : undefined;
  const { state, result, version } = await mutate(codeOf(codeValue), room => {
    const player = auth(room, id, secret);
    const now = Date.now();
    if (recovery) {
      const target = room.players.find(p => p.id === (payload as Record<string, unknown>).player);
      if (player.id !== room.hostPlayerId || !target || target.id === player.id) throw new Error("Only the host may issue a player rejoin link.");
      target.recoveryHash = hash(recovery);
      target.recoveryExpires = now + 15 * 60_000;
    } else if (!tick(room, now)) {
      act(room, player, action, payload as Record<string, unknown>, riddles, now, entryId);
    }
    return player;
  });
  return { state: project(state, result, Date.now(), version), recovery };
}

export async function recoverPlayer(codeValue: unknown, recovery: unknown) {
  if (typeof recovery !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(recovery)) throw new Error("Invalid rejoin link.");
  const code = codeOf(codeValue);
  const secret = token();
  const recoveryHash = hash(recovery);
  const { state, result, version } = await mutate(code, room => {
    const player = room.players.find(p => p.recoveryHash === recoveryHash && (p.recoveryExpires ?? 0) > Date.now());
    if (!player) throw new Error("This rejoin link expired or was already used.");
    player.tokenHash = hash(secret);
    delete player.recoveryHash;
    delete player.recoveryExpires;
    return player;
  });
  return { code, playerId: result.id, token: secret, state: project(state, result, Date.now(), version) };
}

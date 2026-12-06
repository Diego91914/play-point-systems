import "server-only";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { getSupabaseServerClient } from "@/lib/play-point-core/quick-score-supabase";
import {
  ON_MY_LIST_QUESTIONS,
  formatOnMyListPrompt,
} from "@/lib/play-point-core/on-my-list-question-bank";
import { scoreOnMyListAnswers } from "@/lib/play-point-core/on-my-list-scoring";
import { assertPlayAmplifiedRoomActive } from "@/lib/play-point-core/play-amplified-room-state";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
type Player = { id: string; name: string; tokenHash: string; score: number; seat: number; recovery?: { hash: string; expires: number } };
type Answer = { text: string; points: number; revealed: boolean; foundBy: string | null };
type State = {
  code: string;
  status: "lobby" | "setup" | "guessing" | "round-reveal" | "finished";
  hostPlayerId: string;
  hostAccountId?: string;
  players: Player[];
  round: number;
  maxRounds: number;
  questionOrder: string[];
  surveyStartSeat: number;
  answers: Answer[];
  misses: Record<string, number>;
  guessOrder: string[];
  turnIndex: number;
  pendingHitBy?: string | null; // Retired field in existing rooms.
  message: string;
  // Legacy rooms may still contain this field in persisted JSON. It is ignored.
  questionPack?: unknown;
};
type Row = { code: string; state: State; version: number };

const hash = (v: string) => createHash("sha256").update(v).digest("hex");
function tokenMatches(expected: string, token: string) {
  const a = Buffer.from(hash(token), "hex"), b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
function cleanName(v: unknown) {
  const n = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  if (!n || n.length > 24) throw new Error("Enter a name up to 24 characters.");
  return n;
}
function cleanCode(v: unknown) {
  const c = typeof v === "string" ? v.trim().toUpperCase() : "";
  if (!/^[A-Z2-9]{6}$/.test(c)) throw new Error("Enter a valid 6-character room code.");
  return c;
}
function roomCode() {
  const b = randomBytes(6);
  return Array.from(b, v => ALPHABET[v % ALPHABET.length]).join("");
}
const playerToken = () => randomBytes(32).toString("base64url");
function shuffle<T>(items: T[]) {
  const c = [...items];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}
function activePack() {
  return ON_MY_LIST_QUESTIONS;
}
function surveyed(state: State) {
  if (!state.players.length) return null;
  const seat = (state.surveyStartSeat + state.round) % state.players.length;
  return state.players.find(p => p.seat === seat) ?? state.players[seat] ?? null;
}
function question(state: State) {
  const id = state.questionOrder[state.round];
  return ON_MY_LIST_QUESTIONS.find(q => q.id === id) ?? null;
}
function currentGuesser(state: State) {
  if (state.status !== "guessing") return null;
  for (let n = 0; n < state.guessOrder.length; n++) {
    const idx = (state.turnIndex + n) % state.guessOrder.length, id = state.guessOrder[idx];
    if ((state.misses[id] ?? 0) < 3) {
      state.turnIndex = idx;
      return state.players.find(p => p.id === id) ?? null;
    }
  }
  return null;
}
function advance(state: State) {
  if (!state.guessOrder.length) return;
  state.turnIndex = (state.turnIndex + 1) % state.guessOrder.length;
  currentGuesser(state);
}
function boardDone(state: State) {
  return state.answers.length > 0 && state.answers.every(a => a.revealed);
}
function allOut(state: State) {
  return state.guessOrder.length > 0 && state.guessOrder.every(id => (state.misses[id] ?? 0) >= 3);
}
function refillFutureQuestions(state: State, startIndex: number) {
  const bank = activePack();
  const needed = Math.max(0, state.maxRounds - startIndex);
  if (!needed) return;
  const usedBefore = new Set(state.questionOrder.slice(0, startIndex));
  const preferred = bank.map(q => q.id).filter(id => !usedBefore.has(id));
  const source = preferred.length >= needed ? preferred : bank.map(q => q.id);
  const picks = shuffle(source).slice(0, needed);
  state.questionOrder = [...state.questionOrder.slice(0, startIndex), ...picks];
}
async function read(code: string): Promise<Row | null> {
  const s = getSupabaseServerClient();
  const { data, error } = await s.from("ppl_on_my_list_rooms").select("code,state,version").eq("code", code).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Row | null;
}
async function save(row: Row, state: State) {
  const s = getSupabaseServerClient();
  const { data, error } = await s.from("ppl_on_my_list_rooms").update({
    state,
    version: row.version + 1,
    updated_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 86400000).toISOString(),
  }).eq("code", row.code).eq("version", row.version).select("code,state,version").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("The table changed. Try again.");
  return data as Row;
}
function auth(state: State, id: string, token: string) {
  const p = state.players.find(x => x.id === id);
  if (!p || !tokenMatches(p.tokenHash, token)) throw new Error("Invalid player session.");
  return p;
}
function project({ state, version }: Row, viewer: string) {
  const s = surveyed(state), q = question(state), isSurvey = s?.id === viewer;
  const showAll = state.status === "round-reveal" || state.status === "finished";
  const answers = state.answers.map(a => ({
    points: a.points,
    revealed: a.revealed,
    text: (a.revealed || showAll || isSurvey) ? a.text : "",
    foundBy: a.revealed || showAll ? a.foundBy : null,
  }));
  const { hostAccountId: _hostAccountId, questionPack: _questionPack, pendingHitBy: _pendingHitBy, ...publicState } = state;
  return {
    ...publicState,
    players: state.players.map(({ tokenHash: _t, recovery: _recovery, ...p }) => p),
    answers,
    version,
    me: { id: viewer, isHost: state.hostPlayerId === viewer, isSurveyed: isSurvey },
    surveyed: s ? { id: s.id, name: s.name } : null,
    currentGuesser: (() => {
      const g = currentGuesser(state);
      return g ? { id: g.id, name: g.name } : null;
    })(),
    currentQuestion: q && s ? {
      id: q.id,
      prompt: formatOnMyListPrompt(q.prompt, s.name),
      minAnswers: 5,
      maxAnswers: 10,
    } : null,
  };
}
function endRound(state: State) {
  state.status = "round-reveal";
  state.message = "Board complete. See what was left, then rotate the Spotlight Player.";
}

export async function createOnMyListRoom(nameValue: unknown, hostAccountId: string, reservedCode?: string) {
  const name = cleanName(nameValue);
  if (!hostAccountId) throw new Error("A signed-in host account is required.");
  for (let i = 0; i < 8; i++) {
    const code = roomCode(), token = playerToken(), id = randomUUID();
    const state: State = {
      code,
      status: "lobby",
      hostPlayerId: id,
      hostAccountId,
      players: [{ id, name, tokenHash: hash(token), score: 0, seat: 0 }],
      round: 0,
      maxRounds: 0,
      questionOrder: [],
      surveyStartSeat: 0,
      answers: [],
      misses: {},
      guessOrder: [],
      turnIndex: 0,
      message: "Invite the table, then find out who really knows your list.",
    };
    const s = getSupabaseServerClient();
    const { error } = await s.from("ppl_on_my_list_rooms").insert({ code, state, version: 1 });
    if (!error) return { code, playerId: id, token, state: project({ code, state, version: 1 }, id) };
  }
  throw new Error("Unable to create a room.");
}

export async function joinOnMyListRoom(codeValue: unknown, nameValue: unknown) {
  const code = cleanCode(codeValue), name = cleanName(nameValue), row = await read(code);
  if (!row) throw new Error("Room not found.");
  assertPlayAmplifiedRoomActive(row.state);
  if (row.state.status !== "lobby") throw new Error("That game has already started. If you already joined, open the original room link in the same browser or ask the host for a player rejoin link.");
  if (row.state.players.length >= 8) throw new Error("That room is full.");
  const token = playerToken(), id = randomUUID();
  row.state.players.push({ id, name, tokenHash: hash(token), score: 0, seat: row.state.players.length });
  const saved = await save(row, row.state);
  return { code, playerId: id, token, state: project(saved, id) };
}

export async function canRecoverOnMyListHost(codeValue: unknown, accountId: string, allowLegacyFounder: boolean) {
  const row = await read(cleanCode(codeValue));
  return Boolean(row && (row.state.hostAccountId === accountId || (!row.state.hostAccountId && allowLegacyFounder)));
}

export async function issueOnMyListPlayerRecovery(codeValue: unknown, hostId: string, token: string, playerId: unknown) {
  const row = await read(cleanCode(codeValue));
  if (!row) throw new Error("Room not found.");
  const { state } = row;
  auth(state, hostId, token);
  assertPlayAmplifiedRoomActive(state);
  if (state.hostPlayerId !== hostId) throw new Error("Only the host can create a rejoin link.");
  const player = state.players.find(p => p.id === playerId && p.id !== hostId);
  if (!player) throw new Error("Choose a guest player.");
  const recovery = playerToken();
  player.recovery = { hash: hash(recovery), expires: Date.now() + 15 * 60 * 1000 };
  await save(row, state);
  return { recovery };
}

export async function recoverOnMyListPlayer(codeValue: unknown, recovery: unknown) {
  const code = cleanCode(codeValue), row = await read(code);
  if (!row) throw new Error("Room not found.");
  const { state } = row;
  assertPlayAmplifiedRoomActive(state);
  if (typeof recovery !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(recovery)) throw new Error("Ask the host for a new rejoin link.");
  const player = state.players.find(p => p.id !== state.hostPlayerId && p.recovery &&
    p.recovery.expires > Date.now() && tokenMatches(p.recovery.hash, recovery));
  if (!player) throw new Error("This rejoin link expired or was used. Ask the host for a new one.");
  const token = playerToken();
  player.tokenHash = hash(token);
  delete player.recovery;
  const saved = await save(row, state);
  return { code, playerId: player.id, token, state: project(saved, player.id) };
}

export async function recoverOnMyListHost(codeValue: unknown, accountId: string, allowLegacyFounder = false) {
  const code = cleanCode(codeValue), row = await read(code);
  if (!row) throw new Error("Room not found.");
  const state = row.state;
  assertPlayAmplifiedRoomActive(state);
  const accountMatches = Boolean(state.hostAccountId && state.hostAccountId === accountId);
  const legacyFounderRecovery = Boolean(!state.hostAccountId && allowLegacyFounder);
  if (!accountMatches && !legacyFounderRecovery) throw new Error("This signed-in account is not the host of that room.");
  const host = state.players.find(p => p.id === state.hostPlayerId);
  if (!host) throw new Error("The host seat could not be found.");
  const token = playerToken();
  host.tokenHash = hash(token);
  state.hostAccountId = accountId;
  state.message = `${host.name} rejoined as host.`;
  const saved = await save(row, state);
  return { code, playerId: host.id, token, state: project(saved, host.id) };
}

export async function getOnMyListRoom(codeValue: unknown, id: string, token: string) {
  const code = cleanCode(codeValue), row = await read(code);
  if (!row) throw new Error("Room not found.");
  auth(row.state, id, token);
  return { state: project(row, id) };
}

export async function actOnMyListRoom(codeValue: unknown, id: string, token: string, action: string, payload: Record<string, unknown> = {}) {
  const code = cleanCode(codeValue), row = await read(code);
  if (!row) throw new Error("Room not found.");
  const state = row.state;
  auth(state, id, token);
  assertPlayAmplifiedRoomActive(state);
  const s = surveyed(state);

  if (action === "start") {
    if (state.hostPlayerId !== id) throw new Error("Only the host can start.");
    if (state.players.length < 2) throw new Error("Invite at least one more player.");
    state.status = "setup";
    state.round = 0;
    state.maxRounds = state.players.length * 2;
    state.questionOrder = shuffle(activePack().map(q => q.id)).slice(0, state.maxRounds);
    state.surveyStartSeat = Math.floor(Math.random() * state.players.length);
    state.answers = [];
    state.misses = {};
    state.guessOrder = [];
    state.turnIndex = 0;
    state.players.forEach(p => p.score = 0);
    state.message = "Spotlight Player: build your ranked board privately.";
  }
  else if (action === "skip-question") {
    if (state.status !== "setup" || !s || s.id !== id) throw new Error("Only the Spotlight Player can skip this question.");
    const bank = activePack();
    const currentId = state.questionOrder[state.round];
    const scheduled = new Set(state.questionOrder);
    const unused = bank.map(q => q.id).filter(qid => !scheduled.has(qid));
    const pool = unused.length ? unused : bank.map(q => q.id).filter(qid => qid !== currentId);
    if (!pool.length) throw new Error("No alternate questions are available.");
    state.questionOrder[state.round] = pool[Math.floor(Math.random() * pool.length)];
    state.answers = [];
    state.message = "Different question selected. Build your new board privately.";
  }
  else if (action === "submit-board") {
    if (state.status !== "setup" || !s || s.id !== id) throw new Error("Only the Spotlight Player can build this board.");
    if (!question(state)) throw new Error("Question missing.");
    const raw = Array.isArray(payload.answers) ? payload.answers : [];
    const texts = raw.map(v => typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "").filter(Boolean);
    if (texts.length < 5 || texts.length > 10) throw new Error("Enter between 5 and 10 answers.");
    if (texts.some(v => v.length > 60)) throw new Error("Keep every answer to 60 characters or fewer.");
    if (new Set(texts.map(v => v.toLowerCase())).size !== texts.length) throw new Error("Each answer must be different.");
    state.answers = scoreOnMyListAnswers(texts);
    state.misses = {};
    state.guessOrder = shuffle(state.players.filter(p => p.id !== s.id).map(p => p.id));
    state.turnIndex = 0;
    state.status = "guessing";
    state.message = `${currentGuesser(state)?.name ?? "A player"} guesses first.`;
  }
  else if (action === "miss" || action === "reveal-answer") {
    if (state.status !== "guessing" || !s || s.id !== id) throw new Error("Only the Spotlight Player can judge guesses.");
    if (payload.version !== row.version) throw new Error("The turn changed. Try again.");
    const g = currentGuesser(state);
    if (!g) throw new Error("No active guesser.");
    if (action === "miss") {
      state.misses[g.id] = (state.misses[g.id] ?? 0) + 1;
      if (allOut(state)) endRound(state);
      else {
        advance(state);
        state.message = state.misses[g.id] >= 3 ? `${g.name} is out for this board.` : `${g.name} has ${state.misses[g.id]} of 3 misses.`;
      }
    } else {
      const index = payload.index;
      if (typeof index !== "number" || !Number.isInteger(index)) throw new Error("Choose an unrevealed answer.");
      const a = state.answers[index];
      if (!a || a.revealed) throw new Error("Choose an unrevealed answer.");
      a.revealed = true;
      a.foundBy = g.id;
      g.score += a.points;
      if (boardDone(state)) endRound(state);
      else {
        advance(state);
        state.message = `${g.name} scored ${a.points}. Next guess.`;
      }
    }
  }
  else if (action === "next") {
    if (state.hostPlayerId !== id) throw new Error("Only the host can continue.");
    if (state.status !== "round-reveal") throw new Error("Finish this board first.");
    if (state.round + 1 >= state.maxRounds) {
      state.status = "finished";
      state.message = "Final scores are in.";
    } else {
      state.round++;
      state.status = "setup";
      state.answers = [];
      state.misses = {};
      state.guessOrder = [];
      state.turnIndex = 0;
      state.message = "New Spotlight Player. Build the next board.";
    }
  }
  else if (action === "restart") {
    if (state.hostPlayerId !== id) throw new Error("Only the host can restart.");
    state.status = "lobby";
    state.round = 0;
    state.maxRounds = 0;
    state.questionOrder = [];
    state.answers = [];
    state.misses = {};
    state.guessOrder = [];
    state.turnIndex = 0;
    state.players.forEach(p => p.score = 0);
    state.message = "Ready for another game.";
  }
  else throw new Error("Unknown action.");

  // Drop retired fields when saving a legacy room.
  delete state.questionPack;
  delete state.pendingHitBy;
  const saved = await save(row, state);
  return { state: project(saved, id) };
}

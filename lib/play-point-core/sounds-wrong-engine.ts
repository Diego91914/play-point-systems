export type Rating = "Family Friendly" | "Cheeky" | "Adults Only";
export type Mode = "Think Clean" | "Quick & Dirty" | "Twisted Minds";
export type Config = {
  mode: Mode; rating: Rating; rounds: number; seconds: number;
  bonus: boolean; anonymous: boolean; sound: boolean; hostPlays: boolean; spectators: boolean;
};
export const defaults: Config = {
  mode: "Think Clean", rating: "Cheeky", rounds: 10, seconds: 15,
  bonus: true, anonymous: true, sound: false, hostPlays: true, spectators: true,
};
export const modes: Mode[] = ["Think Clean", "Quick & Dirty", "Twisted Minds"];
export const ratings: Rating[] = ["Family Friendly", "Cheeky", "Adults Only"];
export type Riddle = {
  id: string; rating: Rating; category: string; difficulty: string; clues: [string, string, string];
  answer: string; aliases: string[]; active: boolean; version: number; explanation?: string;
};
type Score = { score: number; guessing: number; correct: number; first: number; wins: number; humor: number };
export const emptyScore = (): Score => ({ score: 0, guessing: 0, correct: 0, first: 0, wins: 0, humor: 0 });
export type Player = Score & {
  id: string; name: string; tokenHash: string; seat: number; spectator: boolean; adult: boolean; named: boolean; recoveryHash?: string; recoveryExpires?: number;
};
type Entry = { id: string; player: string; clue: number; text: string; correct: boolean };
type Phase = "lobby" | "guess" | "reveal" | "voting" | "results" | "over";
export type Room = {
  code: string; hostAccountId: string; hostPlayerId: string; players: Player[];
  config: Config; phase: Phase; round: number; clue: number; step: number;
  deadline: number | null; paused: boolean; remaining: number | null;
  deck: string[]; history: string[]; current?: Riddle;
  entries: Entry[]; ballot: string[]; nominations: Record<string, string>; votes: Record<string, string | null>;
  playAmplifiedEndedAt?: string;
};
export const active = (room: Room) => room.players.filter(p => !p.spectator && (p.id !== room.hostPlayerId || room.config.hostPlays));
export const minimum = (room: Room) => room.config.mode === "Twisted Minds" ? 3 : 2;
const clean = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, " ").trim().replace(/^(?:an?|the) +/, "");
const singular = (text: string) => text.split(" ").map(word =>
  word.length > 4 && word.endsWith("ies") ? word.slice(0, -3) + "y" :
  word.length > 3 && /(?:sh|ch|ss|x|zz)es$/.test(word) ? word.slice(0, -2) :
  word.length > 3 && /[^su]s$/.test(word) ? word.slice(0, -1) : word).join(" ");
function near(a: string, b: string) {
  const left = a.split(" "), right = b.split(" ");
  if (left.length !== right.length) return false;
  const differences = left.flatMap((word, i) => word === right[i] ? [] : [[word, right[i]]]);
  if (differences.length !== 1) return false;
  const [x, y] = differences[0];
  if (x.length < 6 || x.length !== y.length) return false;
  const positions = [...x].flatMap((char, i) => char === y[i] ? [] : [i]);
  return positions.length === 1 || (positions.length === 2 && positions[1] === positions[0] + 1 &&
    x[positions[0]] === y[positions[1]] && x[positions[1]] === y[positions[0]]);
}
export function matches(text: string, riddle: Riddle) {
  const guess = clean(text);
  return [riddle.answer, ...riddle.aliases].some(answer => {
    const target = clean(answer);
    return guess === target || singular(guess) === singular(target) || near(guess, target);
  });
}
export function shuffle<T>(values: T[], random = Math.random) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function transition(room: Room, phase: Phase, deadline: number | null = null) {
  room.phase = phase;
  room.deadline = deadline;
  room.step++;
}
function reveal(room: Room) { transition(room, "reveal"); }
const creative = (room: Room) => room.config.mode === "Twisted Minds";
const quick = (room: Room) => room.config.mode === "Quick & Dirty";
function clueDeadline(room: Room, now: number) {
  return room.config.seconds ? now + room.config.seconds * 1000 : null;
}
function advanceClue(room: Room, now: number) {
  if (room.clue === 2 || creative(room)) reveal(room);
  else {
    room.clue++;
    transition(room, "guess", clueDeadline(room, now));
  }
}
function newRound(room: Room, bank: Riddle[], now: number) {
  const riddle = bank.find(item => item.id === room.deck[room.round]);
  if (!riddle) throw new Error("This round's riddle is unavailable.");
  room.current = riddle;
  room.history = [...room.history.filter(id => id !== riddle.id), riddle.id].slice(-280);
  room.clue = 0;
  room.entries = [];
  room.ballot = [];
  room.nominations = {};
  room.votes = {};
  transition(room, "guess", clueDeadline(room, now));
}
const wrong = (room: Room) => room.entries.filter(e => !e.correct && !room.entries.some(other =>
  other.player === e.player && other.correct && other.text === e.text));
function candidates(room: Room) {
  const eligible = wrong(room);
  return active(room).flatMap(p => {
    const entries = eligible.filter(e => e.player === p.id);
    const selection = entries.find(e => e.id === room.nominations[p.id]) ?? entries.at(-1);
    return selection ? [selection] : [];
  });
}
const ballotEntries = (room: Room) => room.ballot.flatMap(id => room.entries.filter(e => e.id === id));
const countVotes = (room: Room, id: string) => Object.values(room.votes).filter(vote => vote === id).length;
const voted = (room: Room, id: string) => Object.hasOwn(room.votes, id);
function finishVote(room: Room) {
  const entries = ballotEntries(room);
  const high = Math.max(0, ...entries.map(e => countVotes(room, e.id)));
  for (const entry of entries) {
    const votes = countVotes(room, entry.id);
    const player = room.players.find(p => p.id === entry.player)!;
    const winner = votes > 0 && votes === high;
    if (winner) player.wins++;
    player.humor += votes;
    player.score += creative(room) ? votes : Number(winner);
  }
  transition(room, "results");
}
function canVote(room: Room) {
  return active(room).length >= 3 && (creative(room) || room.config.bonus) && candidates(room).length >= 2;
}
function openVote(room: Room, now: number) {
  if (!canVote(room)) { transition(room, "results"); return; }
  room.ballot = shuffle(candidates(room).map(e => e.id));
  transition(room, "voting", now + 20_000);
}
export function tick(room: Room, now: number) {
  if (room.paused || room.deadline === null || room.deadline > now) return false;
  if (room.phase === "guess") {
    if (creative(room)) openVote(room, now);
    else advanceClue(room, now);
  }
  else if (room.phase === "voting") finishVote(room);
  else return false;
  return true;
}
function award(room: Room, entry: Entry) {
  const player = room.players.find(p => p.id === entry.player)!;
  entry.correct = true;
  const points = quick(room) ? 3 : 3 - entry.clue;
  player.score += points;
  player.guessing += points;
  player.correct++;
  player.first += Number(entry.clue === 0);
}
const eligible = (room: Room) => active(room).filter(p => !room.entries.some(e => e.player === p.id && e.correct));
const submitted = (room: Room, id: string) => room.entries.find(e => e.player === id && e.clue === room.clue);
function textOf(input: unknown) {
  if (typeof input !== "string" || input.length > 160) throw new Error("Enter an answer up to 160 characters.");
  const text = input.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!text) throw new Error("Enter an answer.");
  return text;
}
function settings(room: Room, payload: Record<string, unknown>) {
  const { mode, rating, rounds, seconds, bonus, anonymous, sound, hostPlays, spectators } = payload;
  if (!modes.includes(mode as Mode) || !ratings.includes(rating as Rating) ||
      ![5, 10, 15, 20].includes(rounds as number) || ![0, 10, 15, 20, 30].includes(seconds as number) ||
      typeof bonus !== "boolean" || typeof anonymous !== "boolean" || typeof sound !== "boolean" ||
      typeof hostPlays !== "boolean" || typeof spectators !== "boolean") throw new Error("Invalid game settings.");
  if (rating === "Adults Only" && room.config.rating !== rating && payload.adultSelection !== true) {
    throw new Error("Confirm Adults Only content first.");
  }
  if (room.config.rating !== rating) room.players.forEach(p => { p.adult = false; });
  room.config = { mode: mode as Mode, rating: rating as Rating, rounds: rounds as number, seconds: seconds as number,
    bonus, anonymous, sound, hostPlays, spectators };
  room.step++;
}
function start(room: Room, bank: Riddle[], now: number) {
  if (active(room).length < minimum(room)) throw new Error("Invite more active players.");
  if (room.config.rating === "Adults Only" && room.players.some(p => (!p.spectator || room.config.spectators) && !p.adult)) {
    throw new Error("Everyone in this room must confirm Adults Only content.");
  }
  const pool = bank.filter(r => r.active && r.rating === room.config.rating).map(r => r.id);
  const unused = shuffle(pool.filter(id => !room.history.includes(id)));
  room.deck = [...unused, ...pool.filter(id => room.history.includes(id))
    .sort((a, b) => room.history.indexOf(a) - room.history.indexOf(b))].slice(0, room.config.rounds);
  if (room.deck.length < room.config.rounds) throw new Error("There are too few riddles for these settings.");
  room.players.forEach(p => Object.assign(p, emptyScore()));
  room.round = 0;
  newRound(room, bank, now);
}
export function act(room: Room, player: Player, action: string, payload: Record<string, unknown>, bank: Riddle[], now: number, id: string) {
  if (payload.step !== room.step) throw new Error("The game advanced. Refresh and try again.");
  const host = room.hostPlayerId === player.id;
  const plays = active(room).some(p => p.id === player.id);
  if (action === "consent" && (room.phase === "lobby" || (player.spectator && room.config.spectators))) {
    player.adult = payload.adult === true;
    player.named = payload.named === true;
    return;
  }
  if (room.paused && action !== "resume") throw new Error("The host paused the game.");
  if (action === "submit" && plays && room.phase === "guess" && !submitted(room, player.id) &&
      eligible(room).some(p => p.id === player.id)) {
    const text = textOf(payload.text);
    const entry = { id, player: player.id, text, clue: room.clue, correct: false };
    room.entries.push(entry);
    if (!creative(room) && matches(text, room.current!)) award(room, entry);
    if ((quick(room) && entry.correct) || eligible(room).length === 0) reveal(room);
    else if (room.config.seconds && eligible(room).every(p => submitted(room, p.id))) {
      if (creative(room)) openVote(room, now);
      else advanceClue(room, now);
    }
    return;
  }
  if (action === "nominate" && plays && room.phase === "reveal" && wrong(room).some(e => e.id === payload.entry && e.player === player.id)) {
    room.nominations[player.id] = payload.entry as string;
    return;
  }
  if (action === "vote" && plays && room.phase === "voting" && !voted(room, player.id) &&
      (payload.entry === null || ballotEntries(room).some(e => e.id === payload.entry && e.player !== player.id))) {
    room.votes[player.id] = payload.entry as string | null;
    if (active(room).every(p => voted(room, p.id))) finishVote(room);
    return;
  }
  if (!host) throw new Error("This action is unavailable for your player.");
  if (action === "settings" && room.phase === "lobby") return settings(room, payload);
  if (action === "start" && room.phase === "lobby") return start(room, bank, now);
  if (action === "lobby" && room.phase === "over") {
    room.current = undefined;
    room.entries = [];
    room.ballot = [];
    room.votes = {};
    room.players.forEach(p => Object.assign(p, emptyScore()));
    transition(room, "lobby");
    return;
  }
  if (action === "again" && room.phase === "over") return start(room, bank, now);
  if (action === "pause" && room.phase !== "lobby" && room.phase !== "over") {
    room.remaining = room.deadline === null ? null : Math.max(0, room.deadline - now);
    room.deadline = null;
    room.paused = true;
    room.step++;
    return;
  }
  if (action === "resume" && room.paused) {
    room.deadline = room.remaining === null ? null : now + room.remaining;
    room.remaining = null;
    room.paused = false;
    room.step++;
    return;
  }
  if (room.phase === "guess") {
    if (action === "clue") return advanceClue(room, now);
    if (action === "close") return reveal(room);
  }
  if (room.phase === "reveal") {
    if (action === "voting") return openVote(room, now);
    if (action === "skip") { transition(room, "results"); return; }
    if (action === "approve" && !creative(room)) {
      const entry = room.entries.find(e => e.id === payload.entry && !e.correct);
      if (entry && !room.entries.some(e => e.correct && (quick(room) || e.player === entry.player))) {
        award(room, entry);
        return;
      }
    }
  }
  if (action === "next" && room.phase === "results") {
    if (room.round + 1 >= room.config.rounds) transition(room, "over");
    else { room.round++; newRound(room, bank, now); }
    return;
  }
  if (action === "remove" && room.phase === "lobby" && payload.player !== room.hostPlayerId) {
    room.players = room.players.filter(p => p.id !== payload.player);
    return;
  }
  throw new Error("That action is unavailable in this phase.");
}
export function project(room: Room, player: Player, now: number, version: number) {
  const host = room.hostPlayerId === player.id;
  const visible = (!player.spectator || room.config.spectators) && (room.config.rating !== "Adults Only" || player.adult);
  const revealed = !room.playAmplifiedEndedAt && visible && ["reveal", "voting", "results", "over"].includes(room.phase);
  const input = !room.playAmplifiedEndedAt && visible && room.phase === "guess";
  const result = room.phase === "results" || room.phase === "over";
  const me = active(room).some(p => p.id === player.id);
  const correct = room.entries.find(e => e.player === player.id && e.correct);
  const pendingPoints = new Map(room.entries.filter(e => e.correct).map(e => [e.player, quick(room) ? 3 : 3 - e.clue]));
  const players = active(room).map(({ id, name, score, guessing, first, correct, wins, humor, seat }) => ({
    id, name, score: result || id === player.id ? score : score - (pendingPoints.get(id) ?? 0),
    guessing: result ? guessing : undefined, first: result ? first : undefined,
    correct: result ? correct : undefined, wins: result ? wins : undefined, humor: result ? humor : undefined, seat,
  }));
  const display = (e: Entry, named: boolean) => ({
    id: e.id, text: e.text, own: e.player === player.id,
    name: named ? room.players.find(p => p.id === e.player)?.name : undefined,
  });
  const pool = wrong(room);
  return {
    code: room.code, config: room.config, phase: room.phase, round: room.round, clue: room.clue,
    step: room.step, version, now, deadline: room.deadline, remaining: room.remaining,
    paused: room.paused, min: minimum(room), players, canVote: revealed && canVote(room),
    ended: Boolean(room.playAmplifiedEndedAt),
    roster: host && room.phase === "lobby" ? room.players.map(({ id, name, spectator, adult }) => ({ id, name, spectator, adult })) : [],
    clues: input || revealed ? room.current?.clues.slice(0, room.clue + 1) ?? [] : [],
    answer: revealed ? room.current?.answer : undefined,
    winningGuess: revealed && quick(room) ? room.entries.find(e => e.correct)?.text : undefined,
    explanation: revealed ? room.current?.explanation : undefined,
    submitted: input ? room.entries.filter(e => e.clue === room.clue).length : 0,
    wrong: revealed && room.phase !== "voting" ? pool.slice().sort((a, b) => a.id.localeCompare(b.id)).map(e => display(e,
      !creative(room) && !room.config.anonymous && room.players.every(p => p.named))) : [],
    review: host && revealed && room.phase === "reveal" && !creative(room) ? pool.filter(e =>
      !room.entries.some(other => other.correct && (quick(room) || other.player === e.player))).map(e => display(e, false)) : [],
    ballot: revealed ? ballotEntries(room).map(e => ({
      ...display(e, false), votes: result ? countVotes(room, e.id) : undefined,
    })) : [],
    me: { id: player.id, host, plays: me, spectator: player.spectator, adult: player.adult, named: player.named,
      score: player.score, correct: Boolean(correct), points: correct ? quick(room) ? 3 : 3 - correct.clue : 0,
      submitted: Boolean(submitted(room, player.id)), everSubmitted: room.entries.some(e => e.player === player.id),
      voted: voted(room, player.id), nominated: room.nominations[player.id] },
  };
}
export type View = ReturnType<typeof project>;

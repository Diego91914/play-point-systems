"use client";
import { platformFetch, gameInviteOrigin } from "@/lib/play-point-core/platform-fetch";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { RoomJoinPanel } from "../_components/RoomJoinPanel";
import { SocialRoomController } from "../_components/SocialRoomController";
import { PhoneGameRules } from "../_components/PhoneGameRules";
import { saveBrowserGameSession, useBrowserGameSession, useBrowserLocationSearch } from "../_components/browser-session-store";
import type { Config, View } from "@/lib/play-point-core/sounds-wrong-engine";

type Session = { code: string; playerId: string; token: string };
const KEY = "pps-sounds-wrong-session";
const API = "/api/games/sounds-wrong";
const PATH = "/games/sounds-wrong";
const button = "min-h-12 rounded-2xl border border-white/20 bg-white/5 px-4 py-3 font-bold text-white disabled:opacity-40";
const primary = "min-h-12 rounded-2xl bg-[#FFD047] px-4 py-3 font-black text-[#20152F] disabled:opacity-40";
const field = "block w-full min-w-0 rounded-xl border border-white/25 bg-[#20152F] px-4 py-3 text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD047]";
const panel = "min-w-0 space-y-3 rounded-3xl border border-white/15 bg-white/5 p-4 sm:p-5";
const codePattern = /^[A-Z2-9]{6}$/;

async function request(path: string, body?: object, session?: Session) {
  const response = await platformFetch(path, {
    cache: "no-store", method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : session ? {
      "x-room-player": session.playerId, authorization: `Bearer ${session.token}`,
    } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error ?? "Room request failed.");
  return value;
}
function secondsRemaining(game: View, elapsed: number) {
  if (game.paused) return game.remaining === null ? null : Math.ceil(game.remaining / 1000);
  return game.deadline === null ? null : Math.max(0, Math.ceil((game.deadline - game.now - elapsed) / 1000));
}
function Countdown({ game }: { game: View }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const origin = performance.now();
    const timer = window.setInterval(() => setElapsed(performance.now() - origin), 150);
    return () => window.clearInterval(timer);
  }, [game.now]);
  const seconds = secondsRemaining(game, elapsed);
  return <span role="timer" aria-label={seconds === null ? "Untimed" : `${seconds} seconds remaining`}>
    {game.paused ? "Paused · " : ""}{seconds === null ? "Untimed" : `${seconds}s`}
  </span>;
}
function Leaderboard({ game }: { game: View }) {
  const leaders = [...game.players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.seat - b.seat);
  const awards = game.config.mode === "Twisted Minds" ? [["Champion", "score"], ["Crowd Favorite", "humor"]] as const :
    [["Champion", "score"], ["Cleanest Mind", "guessing"], ["Quick Thinker", "first"], ["Crowd Favorite", "humor"]] as const;
  return <section className={panel}>
    <h2 className="text-2xl font-black">{game.phase === "over" ? "Final leaderboard" : "Leaderboard"}</h2>
    <ol className="space-y-2">
      {leaders.map(p => <li key={p.id} className="rounded-xl bg-black/30 p-3">
        <div className="flex justify-between gap-4 font-bold"><span>{p.name}</span><span>{p.score ?? "—"}</span></div>
        {p.correct !== undefined && <p className="text-sm text-white/75">{p.correct} correct · {p.first} first-clue · {p.wins} humor wins · {p.humor} votes received</p>}
      </li>)}
    </ol>
    {game.phase === "over" && awards.map(([label, key]) => {
      const high = Math.max(0, ...leaders.map(p => p[key] ?? 0));
      return (key === "score" || high > 0) && <p key={label}><strong>{label}</strong> · {leaders.filter(p => p[key] === high).map(p => p.name).join(" & ")}</p>;
    })}
  </section>;
}
function Settings({ game, busy, update }: { game: View; busy: boolean; update: (config: Config, adultSelection?: boolean) => void }) {
  const config = game.config;
  const flags = [["bonus", "Funniest Wrong Answer bonus"], ["anonymous", "Anonymous answer reveals"], ["sound", "Sound effects"],
    ["hostPlays", "Host participates"], ["spectators", "Allow viewers"]] as const;
  return <fieldset className={panel} disabled={busy || !game.me.host}>
    <legend className="px-2 font-black">Game settings</legend>
    <label className="block">Mode<select className={field} value={config.mode}
      onChange={e => update({ ...config, mode: e.target.value as Config["mode"] })}>
      {["Think Clean", "Quick & Dirty", "Twisted Minds"].map(mode => <option key={mode}>{mode}</option>)}
    </select></label>
    <label className="block">Rounds<select className={field} value={config.rounds}
      onChange={e => update({ ...config, rounds: Number(e.target.value) })}>
      {[5, 10, 15, 20].map(rounds => <option key={rounds}>{rounds}</option>)}
    </select></label>
    <label className="block">Content level<select className={field} value={config.rating} onChange={e => {
      const rating = e.target.value as Config["rating"];
      if (rating === "Adults Only" && !window.confirm("Select Adults Only content? Everyone must confirm before seeing it.")) return;
      update({ ...config, rating }, rating === "Adults Only");
    }}>
      {["Family Friendly", "Cheeky", "Adults Only"].map(rating => <option key={rating}>{rating}</option>)}
    </select></label>
    <label className="block">Time per clue<select className={field} value={config.seconds}
      onChange={e => update({ ...config, seconds: Number(e.target.value) })}>
      {[10, 15, 20, 30, 0].map(seconds => <option key={seconds} value={seconds}>{seconds ? `${seconds} seconds` : "Untimed"}</option>)}
    </select></label>
    {flags.map(([key, label]) => <label className="flex min-h-11 items-center gap-3" key={key}>
      <input type="checkbox" className="h-5 w-5 accent-[#FFD047]" checked={config[key]}
        disabled={key === "bonus" && game.config.mode === "Twisted Minds"}
        onChange={e => update({ ...config, [key]: e.target.checked })} />{label}
    </label>)}
  </fieldset>;
}
export function SoundsWrongClient() {
  const stored = useBrowserGameSession<Session>(KEY);
  const search = useBrowserLocationSearch();
  const invite = new URLSearchParams(search).get("code")?.toUpperCase() ?? "";
  const recovery = new URLSearchParams(search).get("rejoin") ?? "";
  const [session, setSession] = useState<Session | null>(null);
  const [game, setGame] = useState<View | null>(null);
  const [codeInput, setCode] = useState<string>();
  const [name, setName] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState("");
  const [canRecover, setCanRecover] = useState(false);
  const [playerLink, setPlayerLink] = useState("");
  const [showLeaders, setShowLeaders] = useState(false);
  const [origin, setOrigin] = useState("");
  const lock = useRef(false);
  const lastSound = useRef(0);
  const code = codeInput ?? invite;
  const credentials = session ?? (stored?.code === invite ? stored : null);
  const accept = useCallback((next: View) => {
    setGame(previous => previous?.code === next.code && previous.version > next.version ? previous : next);
  }, []);
  useEffect(() => {
    const update = () => setOrigin(gameInviteOrigin());
    const id = window.setTimeout(update, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!codePattern.test(code)) return;
    let live = true;
    request(API, { intent: "host_status", code })
      .then(result => { if (live) setCanRecover(result.canRecover === true); })
      .catch(() => { if (live) setCanRecover(false); });
    return () => { live = false; };
  }, [code]);
  useEffect(() => {
    if (!credentials) return;
    let live = true;
    let reading = false;
    async function refresh() {
      if (!credentials || reading || lock.current) return;
      reading = true;
      try {
        const result = await request(API + "/" + credentials.code, undefined, credentials);
        if (live && !lock.current) { accept(result.state); setConnection(""); }
      } catch (reason) {
        if (live) setConnection(reason instanceof Error ? reason.message : "Reconnecting to the room…");
      } finally { reading = false; }
    }
    void refresh();
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 1000);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      window.clearInterval(interval);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [credentials, accept]);
  useEffect(() => {
    if (!game?.config.sound || game.phase !== "reveal" || lastSound.current === game.step) return;
    lastSound.current = game.step;
    if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
    try {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      volume.gain.value = 0.04;
      oscillator.frequency.value = 523;
      oscillator.connect(volume).connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.14);
      oscillator.onended = () => { void audio.close(); };
    } catch {}
  }, [game?.config.sound, game?.phase, game?.step]);
  async function perform(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try { await work(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Try again."); }
    finally { lock.current = false; setBusy(false); }
  }
  function open(intent: "create" | "join" | "rejoin_host" | "rejoin_player", watch = false) {
    void perform(async () => {
      let joinToken: string | undefined;
      const pendingKey = `${KEY}:pending:${code}:${watch ? "watch" : "play"}`;
      if (intent === "join") {
        joinToken = localStorage.getItem(pendingKey) ?? Array.from(crypto.getRandomValues(new Uint8Array(32)),
          byte => byte.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(pendingKey, joinToken);
      }
      const response = await request(API, { intent, code, name, joinToken, watch, recovery });
      const next = { code: response.code, playerId: response.playerId, token: response.token };
      window.history.replaceState(null, "", PATH + "?code=" + next.code);
      saveBrowserGameSession(KEY, { ...next, updatedAt: Date.now() });
      if (joinToken) localStorage.removeItem(pendingKey);
      setSession(next);
      setConnection("");
      accept(response.state);
    });
  }
  function action(action: string, payload: Record<string, unknown> = {}, after?: () => void) {
    if (!credentials || !game) return;
    void perform(async () => {
      const result = await request(API + "/" + credentials.code, { ...credentials, action, payload: { ...payload, step: game.step } });
      accept(result.state);
      if (result.recovery) setPlayerLink(origin + PATH + "?code=" + game.code + "&rejoin=" + result.recovery);
      after?.();
    });
  }
  const confirmed = (message: string, next: () => void) => { if (window.confirm(message)) next(); };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.trim()) action("submit", { text: draft }, () => setDraft(""));
  };
  const host = game?.me.host;
  const creative = game?.config.mode === "Twisted Minds";
  const quick = game?.config.mode === "Quick & Dirty";
  const adultGate = game?.config.rating === "Adults Only" && !game.me.adult;
  const consent = (adult: boolean, named: boolean) => action("consent", { adult, named });
  const control = (label: string, id: string) => <button type="button" className={button} disabled={busy} onClick={() => action(id)}>{label}</button>;
  const hostControls = game && <div className="mb-3 grid gap-2">
    {game.phase !== "lobby" && game.phase !== "over" && control(game.paused ? "Resume Game" : "Pause Game", game.paused ? "resume" : "pause")}
    {!game.paused && game.phase === "guess" && <>
      {!creative && game.clue < 2 && control("Reveal Next Clue", "clue")}
      <button className={button} disabled={busy} onClick={() => confirmed("Close guessing for everyone?", () => action("close"))}>Close Guessing</button>
    </>}
    <button className={button} onClick={() => setShowLeaders(value => !value)}>View Leaderboard</button>
    {game.phase !== "lobby" && game.players.length > 0 && <details>
      <summary className="cursor-pointer p-2">Rejoin Player</summary>
      {game.players.filter(p => p.id !== game.me.id).map(p => <button key={p.id} className={button} disabled={busy}
        onClick={() => action("recovery", { player: p.id })}>{p.name}</button>)}
      {playerLink && <label className="block">Private one-time rejoin link<input className={field} value={playerLink} readOnly onFocus={e => e.target.select()} /></label>}
    </details>}
  </div>;
  return (
    <main className="mx-auto min-w-0 max-w-2xl space-y-4 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 text-white [overflow-wrap:anywhere]">
      <Link className="inline-flex min-h-11 items-center text-sm font-bold text-[#C8A5F4]" href="/play-amplified/games/sounds-wrong">← Back to game details</Link>
      <header className="relative overflow-hidden rounded-[30px] border border-[#C8A5F4]/25 bg-[#20152F] p-5 sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-12 rotate-12 text-[12rem] font-black text-[#C8A5F4]/10">?</span>
        <h1 className="relative text-4xl font-black tracking-tight text-[#FFD047] sm:text-6xl">SOUNDS WRONG!</h1>
        <p className="relative mt-2 font-bold text-[#C8A5F4]">It’s not what you’re thinking.</p>
        <p className="relative mt-1 text-white/80">Suspicious clues. Innocent answers.</p>
      </header>
      <PhoneGameRules game="sounds-wrong" />
      {error && <p role="alert" className="rounded-xl bg-rose-950 p-3">{error}</p>}
      {connection && <p role="status" className="rounded-xl bg-amber-950 p-3">{connection}</p>}
      {!credentials ? <section className={panel}>
        {recovery && <button className={primary} disabled={busy} onClick={() => open("rejoin_player")}>Rejoin Game</button>}
        <label className="block">Your name<input className={field} autoComplete="given-name" disabled={!origin} value={name} maxLength={24} onChange={e => setName(e.target.value)} /></label>
        {!code && <button className={primary} disabled={busy || !name.trim()} onClick={() => open("create")}>Create Room</button>}
        <label className="block">Room code<input className={field} disabled={!origin} value={code} maxLength={6} autoCapitalize="characters" spellCheck={false} onChange={e => {
          setCanRecover(false); setCode(e.target.value.toUpperCase());
        }} /></label>
        <div className="flex flex-wrap gap-2">
          <button className={primary} disabled={busy || !codePattern.test(code) || !name.trim()} onClick={() => open("join")}>Join Room</button>
          <button className={button} disabled={busy || !codePattern.test(code) || !name.trim()} onClick={() => open("join", true)}>Watch Game</button>
          {canRecover && <button className={button} disabled={busy} onClick={() => open("rejoin_host")}>Rejoin as Host</button>}
        </div>
        <p className="text-sm text-white/75">2+ players · Recommended for 4–12 · Selectable content</p>
      </section> : !game ? <section className={panel}>
        <p>Rejoining your game…</p>
        {canRecover && <button className={button} disabled={busy} onClick={() => open("rejoin_host")}>Rejoin as Host</button>}
      </section> : game.ended ? <p>The host ended the game.</p> : <>
        {adultGate && <section className={panel}>
          <p>This room selected Adults Only clues. Confirm that you are an adult and want to see this content.</p>
          <button className={primary} disabled={busy} onClick={() => consent(true, game.me.named)}>Confirm Adults Only</button>
        </section>}
        {game.phase === "lobby" ? <>
          <Settings game={game} busy={busy} update={(config, adultSelection) => action("settings", { ...config, adultSelection })} />
          {!game.config.anonymous && <label className={panel + " flex items-center gap-3"}>
            <input type="checkbox" className="h-5 w-5" checked={game.me.named} disabled={busy}
              onChange={e => consent(game.me.adult, e.target.checked)} />I agree to named wrong-answer reveals.
          </label>}
          {host && <details className={panel}><summary className="cursor-pointer font-bold">Manage Players</summary>
            {game.roster.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{p.name}{p.spectator ? " · Viewer" : ""}{game.config.rating === "Adults Only" && !p.adult ? " · Confirmation needed" : ""}</span>
              {p.id !== game.me.id && <button className={button} disabled={busy} onClick={() =>
                confirmed(`Remove ${p.name} from this room?`, () => action("remove", { player: p.id }))}>Remove</button>}
            </div>)}
          </details>}
          <RoomJoinPanel code={game.code} gameName="Sounds Wrong!" joinUrl={origin + PATH + "?code=" + game.code}
            players={game.players} currentPlayerId={game.me.id} isHost={host} minPlayers={game.min}
            busy={busy} onStart={() => action("start")} />
        </> : !adultGate && <>
          <section className={panel + " bg-[#20152F]"}>
            <div className="flex flex-wrap justify-between gap-2 text-sm font-black text-[#C8A5F4]">
              <span>Round {game.round + 1} of {game.config.rounds}</span>
              {game.me.plays && <span>Your score · {game.me.score}</span>}
              {["guess", "voting"].includes(game.phase) && <Countdown game={game} />}
            </div>
            {game.phase === "guess" && <>
              <p className="text-sm">{creative ? "Write a funny alternative" : `Clue ${game.clue + 1} of 3 · ${quick ? 3 : 3 - game.clue} points available`}</p>
              <p>{game.submitted} submitted this clue</p>
            </>}
            {game.clues.map((clue, index) => <p className={index === game.clue ? "rounded-2xl bg-[#FFD047] p-4 text-2xl font-black text-[#20152F]" : "rounded-2xl bg-black/30 p-3 text-white/80"} key={clue}>{clue}</p>)}
            {game.phase === "guess" && game.me.plays && (game.me.correct ?
              <p role="status">Correct · +{game.me.points} points. Waiting for the other players.</p> : game.me.submitted ?
                <p role="status">{creative ? "Answer submitted. Waiting for other players." : "Incorrect · Wait for the next clue."}</p> :
                <form className="grid gap-3" onSubmit={submit}>
                  {game.me.everSubmitted && <p role="status">Your previous guess was incorrect. Try this clue.</p>}
                  <label>Your {creative ? "funny answer" : "guess"}<input className={field} value={draft} maxLength={160}
                    disabled={busy || game.paused} onChange={e => setDraft(e.target.value)} autoComplete="off" enterKeyHint="send" /></label>
                  <button className={primary} disabled={busy || game.paused || !draft.trim()}>Submit Answer</button>
                </form>)}
            {game.answer && <div className="motion-safe:transition-colors rounded-2xl bg-[#C8A5F4] p-4 text-[#20152F]">
              <p className="font-bold">The innocent answer</p><h2 className="text-3xl font-black">{game.answer}</h2>
              {game.explanation && <p>{game.explanation}</p>}
              {game.winningGuess && <p>Winning guess · {game.winningGuess}</p>}
            </div>}
          </section>
          {game.wrong.length > 0 && game.phase === "reveal" && <section className={panel}>
            <h2 className="text-xl font-black">{creative ? "Funny answers" : "Wrong answers"}</h2>
            {game.wrong.map(entry => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 p-3">
              <span>{entry.text}{entry.name ? ` · ${entry.name}` : ""}</span>
              {!creative && game.canVote && entry.own && <button className={button} disabled={busy || game.paused || game.me.nominated === entry.id}
                onClick={() => action("nominate", { entry: entry.id })}>{game.me.nominated === entry.id ? "Nominated" : "Nominate"}</button>}
            </div>)}
          </section>}
          {host && game.phase === "reveal" && <section className={panel}>
            {game.review.length > 0 && <details><summary className="cursor-pointer font-black">Review Disputed Answers</summary>
              {game.review.map(entry => <div key={entry.id} className="flex flex-wrap items-center gap-2 p-2">
                <span>{entry.text}</span><button className={button} disabled={busy || game.paused} onClick={() =>
                  confirmed("Accept this guess and award its points?", () => action("approve", { entry: entry.id }))}>Accept guess</button>
              </div>)}
            </details>}
            <div className="flex flex-wrap gap-2">
              {game.canVote && !game.paused && control("Start Voting", "voting")}
              {!game.paused && control(game.canVote ? "Skip Voting" : "Show Leaderboard", "skip")}
            </div>
          </section>}
          {game.ballot.length > 0 && <section className={panel}>
            <h2 className="text-xl font-black">{game.phase === "voting" ? "Vote for the funniest answer" : "Voting results"}</h2>
            {game.ballot.map(entry => <div key={entry.id} className="rounded-xl bg-black/30 p-3">
              {game.phase === "voting" && game.me.plays ? <button className={button + " w-full text-left"} type="button"
                disabled={entry.own || game.me.voted || busy || game.paused} onClick={() => action("vote", { entry: entry.id })}>{entry.text}{entry.own ? " · Yours" : ""}</button> :
                <p>{entry.text}{entry.votes !== undefined && ` · ${entry.votes} votes`}{entry.votes && entry.votes === Math.max(...game.ballot.map(v => v.votes ?? 0)) ? " · Winner" : ""}</p>}
            </div>)}
            {game.phase === "voting" && game.me.plays && (game.me.voted ? <p role="status">Vote locked. Waiting for everyone else.</p> :
              <button className={button} disabled={busy || game.paused} onClick={() => action("vote", { entry: null })}>Abstain</button>)}
          </section>}
          {(showLeaders || game.phase === "results" || game.phase === "over") && <Leaderboard game={game} />}
          {host && game.phase === "results" && !game.paused && control(game.round + 1 === game.config.rounds ? "Final Results" : "Next Round", "next")}
          {host && game.phase === "over" && <section className={panel + " flex flex-wrap gap-2"}>
            {control("Play Again", "again")}{control("Return to Lobby", "lobby")}{control("Change Game Settings", "lobby")}
          </section>}
        </>}
      </>}
      <SocialRoomController game="sounds-wrong" storageKey={KEY} roomApiBase={API} hostActions={hostControls} />
    </main>
  );
}

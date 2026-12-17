import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { OnMyListClient } from "@/app/games/on-my-list/OnMyListClient";
import { ThatsYourStoryClient } from "@/app/games/thats-your-story/ThatsYourStoryClient";
import { SoundsWrongClient } from "@/app/games/sounds-wrong/SoundsWrongClient";
import { ClearTheStackClient } from "@/app/games/clear-the-stack/ClearTheStackClient";
import { RoomInviteSessionGuard } from "@/app/games/_components/RoomInviteSessionGuard";
import { getPlayPointBrowserSupabaseClient } from "@/lib/play-point-core/play-point-browser-supabase";
import { platformFetch, setMobileGameSession } from "@/lib/play-point-core/platform-fetch";
import { ShotClient } from "./ShotClient";
import { isShotRoute, shotPath, shotUtilities } from "./shot-routes";
import { APPLICATIONS, mobileGames, type MobileTarget } from "./registry";
import { apiOrigin, go, initializeMobile, native, openExternal, restoreAccount, scanInvite, tapFeedback } from "./runtime";
import "./mobile.css";

declare const __PA_TARGET__: MobileTarget;
const target = __PA_TARGET__;
const home = "/play-amplified";
const lastRouteKey = "pa-mobile-last-route:" + target;
const field = "w-full rounded-xl border border-white/20 bg-black/40 p-3 text-white";
const button = "min-h-12 rounded-2xl bg-cyan-300 px-4 py-3 font-black text-slate-950 disabled:opacity-50";
const games = mobileGames(target);
const availablePaths = new Set(games.filter(g => g.bundled).map(g => g.launchHref.split("?")[0]));

function Account({ close, signedIn, update }: { close: () => void; signedIn: boolean; update: (v: boolean) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const auth = getPlayPointBrowserSupabaseClient().auth;
  async function signIn() {
    setBusy(true); setMessage("");
    try {
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) throw error;
      const ok = await restoreAccount();
      update(ok);
      if (ok) close(); else setMessage("Account verification failed. Check your connection and try again.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Sign-in failed."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try { await auth.signOut(); setMobileGameSession(); update(false); close(); }
    finally { setBusy(false); }
  }
  async function deleteAccount() {
    if (confirmDelete !== "DELETE") return;
    setBusy(true); setMessage("");
    try {
      const { data } = await auth.getSession();
      if (!data.session) throw new Error("Sign in again to delete your account.");
      const response = await platformFetch("/api/games/account/delete", {
        method: "DELETE",
        headers: { "content-type": "application/json", authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Account deletion failed.");
      await auth.signOut({ scope: "local" });
      setMobileGameSession(); update(false); close();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Account deletion failed."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-md space-y-4 p-5">
    <h1 className="text-3xl font-black">Play Amplified account</h1>
    {signedIn ? <><p>Your account is connected.</p><button className={button} disabled={busy} onClick={signOut}>Sign out</button>
      <section className="space-y-3 rounded-xl border border-red-300/30 p-4">
        <h2 className="font-black">Delete account</h2>
        <p>Account deletion is permanent. Type DELETE to confirm.</p>
        <input className={field} value={confirmDelete} onChange={e => setConfirmDelete(e.target.value)} />
        <button className="rounded-xl bg-red-700 px-4 py-3 font-bold disabled:opacity-40" disabled={busy || confirmDelete !== "DELETE"} onClick={deleteAccount}>Delete account</button>
      </section></> :
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); void signIn(); }}>
        <label className="block">Email<input className={field} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="block">Password<input className={field} type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button className={button} disabled={busy}>Sign in</button>
      </form>}
    {message && <p role="alert">{message}</p>}
    <button className="p-3 underline" onClick={close}>Back</button>
  </main>;
}

function AppRoot() {
  const [route, setRoute] = useState(window.location.pathname + window.location.search);
  const [ready, setReady] = useState(false);
  const [released, setReleased] = useState<Set<string>>(new Set());
  const [releaseReady, setReleaseReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [account, setAccount] = useState(false);
  const [online, setOnline] = useState(true);
  const [locked, setLocked] = useState(false);
  const [confirmBack, setConfirmBack] = useState(false);
  const [wake, setWake] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const path = route.split("?")[0];
  const inShot = target === "disc-golf" && isShotRoute(route);
  const inGame = availablePaths.has(path) || inShot;
  const current = games.find(g => g.launchHref.split("?")[0] === path && g.bundled);

  async function refreshReleases() {
    try {
      const response = await platformFetch("/api/mobile/releases", { cache: "no-store" });
      const body = await response.json();
      setReleased(new Set(response.ok && Array.isArray(body.games) ? body.games : []));
    } catch { setReleased(new Set()); }
    finally { setReleaseReady(true); }
  }
  useEffect(() => {
    if (ready) void refreshReleases();
    if (!ready) return;
    const refresh = () => { void refreshReleases(); };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [ready, signedIn]);
  useEffect(() => {
    let alive = true;
    let dispose: (() => Promise<unknown>) | undefined;
    const readRoute = () => setRoute(window.location.pathname + window.location.search);
    const saveRoute = () => {
      if (availablePaths.has(window.location.pathname) || isShotRoute(window.location.pathname)) {
        try { localStorage.setItem(lastRouteKey, window.location.pathname + window.location.search); } catch {}
      }
    };
    const resume = () => {
      void refreshReleases();
      window.dispatchEvent(new Event("focus"));
      if (native && (availablePaths.has(window.location.pathname) || isShotRoute(window.location.pathname))) setLocked(true);
      void restoreAccount().then(ok => { if (alive) setSignedIn(ok); });
    };
    const back = () => {
      if (availablePaths.has(window.location.pathname) || isShotRoute(window.location.pathname)) setConfirmBack(true);
      else go(home);
    };
    window.addEventListener("popstate", readRoute);
    window.addEventListener("pa-back", back);
    const online = () => setOnline(true);
    window.addEventListener("online", online);
    const offline = () => setOnline(false);
    window.addEventListener("offline", offline);
    const saveTimer = window.setInterval(saveRoute, 1000);
    if (native && window.location.pathname === "/") {
      try {
        const saved = localStorage.getItem(lastRouteKey);
        if (saved && (availablePaths.has(saved.split("?")[0]) || isShotRoute(saved))) go(saved);
      } catch {}
    }
    void initializeMobile(resume, () => { saveRoute(); if (availablePaths.has(window.location.pathname)) setLocked(true); },
      connected => { if (alive) setOnline(connected); }).then(result => {
      if (!alive) { void result.dispose(); return; }
      dispose = result.dispose; setSignedIn(result.authenticated); setReady(true);
    }).catch(() => { if (alive) setReady(true); });
    return () => {
      alive = false; if (dispose) void dispose();
      window.removeEventListener("popstate", readRoute);
      window.removeEventListener("pa-back", back);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.clearInterval(saveTimer);
    };
  }, []);
  useEffect(() => {
    if (inGame) { try { localStorage.setItem(lastRouteKey, route); } catch {} }
    else { try { localStorage.removeItem(lastRouteKey); } catch {} }
  }, [route, inGame]);
  useEffect(() => {
    if (!wake || !inGame || !("wakeLock" in navigator)) return;
    let cancelled = false;
    const acquire = () => {
      if (document.visibilityState === "visible") void navigator.wakeLock.request("screen").then(lock => {
        if (cancelled) void lock.release(); else wakeRef.current = lock;
      }).catch(() => {});
    };
    acquire(); document.addEventListener("visibilitychange", acquire);
    return () => { cancelled = true; document.removeEventListener("visibilitychange", acquire); void wakeRef.current?.release(); wakeRef.current = null; };
  }, [wake, inGame]);

  function leave() {
    setConfirmBack(false); setLocked(false); setWake(false);
    try { localStorage.removeItem(lastRouteKey); } catch {}
    go(home);
  }
  let content: React.ReactNode = null;
  if (account) content = <Account close={() => setAccount(false)} signedIn={signedIn} update={setSignedIn} />;
  else if (inShot) content = <ShotClient route={route.slice("/shot".length)} onExit={leave}
    onRoute={(path, replace) => {
      const next = "/shot" + path;
      if (replace) { window.history.replaceState(null, "", next); window.dispatchEvent(new PopStateEvent("popstate")); }
      else go(next);
    }} />;
  else if (current && !released.has(current.id)) content = <p className="p-5">Game unavailable. Check your connection or release access.</p>;
  else if (current?.id === "clear-the-stack") content = <ClearTheStackClient recordsEnabled={signedIn} />;
  else if (current?.id === "on-my-list") content = <RoomInviteSessionGuard storageKey="pps-on-my-list-session" roomApiBase="/api/games/on-my-list"><OnMyListClient /></RoomInviteSessionGuard>;
  else if (current?.id === "thats-your-story") content = <RoomInviteSessionGuard credentialsInHeaders storageKey="pps-thats-your-story-session" roomApiBase="/api/games/thats-your-story"><ThatsYourStoryClient /></RoomInviteSessionGuard>;
  else if (current?.id === "sounds-wrong") content = <RoomInviteSessionGuard credentialsInHeaders storageKey="pps-sounds-wrong-session" roomApiBase="/api/games/sounds-wrong"><SoundsWrongClient /></RoomInviteSessionGuard>;
  else content = <main className="mx-auto max-w-3xl space-y-4 p-5">
    <p className="text-xs font-black uppercase tracking-widest text-cyan-200">Play Point Systems LLC</p>
    <h1 className="text-4xl font-black">{APPLICATIONS[target].name}</h1>
    {native && <button className={button} onClick={async () => {
      try {
        const path = await scanInvite();
        if (path && (availablePaths.has(path.split("?")[0]) || (target === "disc-golf" && isShotRoute(path)))) { setScanMessage(""); go(path); }
        else setScanMessage("This code does not open a game in this app. You can still join on the web.");
      } catch { setScanMessage("Camera scan was cancelled or unavailable. Enter the room code in the game instead."); }
    }}>Scan room QR code</button>}
    {!releaseReady && <p role="status">Checking game releases…</p>}
    {releaseReady && released.size === 0 && <p role="status">Release service unavailable or no games released. Reconnect to retry.</p>}
    {scanMessage && <p role="status">{scanMessage}</p>}
    {target === "disc-golf" && <div className="grid gap-3 sm:grid-cols-2">{shotUtilities.filter(tool => released.has(tool.id)).map(tool => <article key={tool.id} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-4">
      <h2 className="text-xl font-black">{tool.title}</h2><p className="text-sm text-white/70">{tool.description}</p>
      <button className={button} onClick={() => go("/shot" + tool.path + "?paGame=" + tool.id)}>Play</button>
    </article>)}</div>}
    <div className="grid gap-3 sm:grid-cols-2">{games.filter(game => released.has(game.id)).map(game => <article key={game.id} className="space-y-2 rounded-2xl border border-white/15 bg-white/5 p-4">
      <h2 className="text-xl font-black">{game.title}</h2><p className="text-sm text-white/70">{game.description}</p>
      <button className={button} onClick={() => {
        void tapFeedback();
        const shot = target === "disc-golf" ? shotPath(game) : null;
        if (shot) go("/shot" + shot);
        else if (game.bundled) go(game.launchHref);
        else void openExternal(apiOrigin + game.launchHref);
      }}>{game.bundled || (target === "disc-golf" && shotPath(game)) ? "Play" : "Open web version"}</button>
    </article>)}</div>
  </main>;

  return <div className="mobile-shell">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-2">
      <button className="min-h-11 font-black text-cyan-200" onClick={() => inGame ? setConfirmBack(true) : (setAccount(false), go(home))}>Play Amplified</button>
      {inGame && <label className="text-xs"><input type="checkbox" checked={wake} onChange={e => setWake(e.target.checked)} /> Keep screen awake</label>}
      <button className="min-h-11 rounded-xl border border-white/20 px-3 text-sm font-bold" onClick={() => setAccount(!account)}>{account ? "Back" : signedIn ? "Account" : "Sign in"}</button>
    </header>
    {!online && <div role="status" className="bg-amber-300 px-4 py-2 text-sm font-bold text-black">Offline. Multiplayer updates require a connection.</div>}
    {ready ? content : <p role="status" className="p-5">Connecting…</p>}
    {(locked || confirmBack) && <div role="dialog" aria-modal="true" className="fixed inset-0 z-[200] grid place-items-center bg-black/95 p-5">
      <div className="space-y-4 text-center">
        <h2 className="text-2xl font-black">{locked ? "Game paused on this device" : "Leave this screen?"}</h2>
        <button className={button} onClick={() => { setLocked(false); setConfirmBack(false); }}>Resume</button>
        {!locked && <button className="block w-full p-3 underline" onClick={leave}>Return to game library</button>}
      </div>
    </div>}
  </div>;
}
createRoot(document.getElementById("root")!).render(<AppRoot />);

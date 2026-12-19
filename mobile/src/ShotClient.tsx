import React, { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { knownReleaseGame, mobileClientSupports, gameIdForShotPath } from "@/lib/play-point-core/release-policy";
import { platformFetch, shotClientFetch } from "@/lib/play-point-core/platform-fetch";

type Config = { url: string; anonKey: string; joinBaseUrl: string };
type Snapshot = { path: string; values: Record<string, string> };
type Bridge = { initialPath: string; config: Config; fetch: typeof fetch; snapshot?: Snapshot; save?: (snapshot: Snapshot) => void };
const snapshotKey = "pa-shot-client-snapshot-v1";
async function snapshotStorage() {
  if (Capacitor.isNativePlatform()) {
    const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
    return { get: () => SecureStorage.getItem(snapshotKey), set: (v: string) => SecureStorage.setItem(snapshotKey, v) };
  }
  return { get: async () => localStorage.getItem(snapshotKey), set: async (v: string) => { localStorage.setItem(snapshotKey, v); } };
}
declare global { interface Window { __PA_SHOT_BRIDGE__?: Bridge } }

export function ShotClient({ route, onRoute, onExit }: {
  route: string; onRoute: (path: string, replace: boolean) => void; onExit: () => void;
}) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const initial = useRef(route);
  const last = useRef(route);
  const callbacks = useRef({ onRoute, onExit });
  callbacks.current = { onRoute, onExit };
  useEffect(() => {
    let active = true;
    async function connect() {
      try {
        const initialUrl = new URL(initial.current, "https://local.invalid");
        let gameId = initialUrl.searchParams.get("paGame") ?? gameIdForShotPath(initial.current);
        const join = /^\/join\/([A-Z0-9]{6})$/i.exec(initialUrl.pathname);
        if (join) {
          const resolved = await platformFetch("/api/mobile/shot/resolve/" + join[1], { cache: "no-store" });
          if (!resolved.ok) throw new Error("This game is unavailable.");
          gameId = (await resolved.json()).gameId;
        }
        if (!gameId) gameId = localStorage.getItem("pa-shot-active-game");
        if (!gameId || !knownReleaseGame(gameId) || !mobileClientSupports(gameId, "disc-golf")) throw new Error("This game is unavailable.");
        const releases = await platformFetch("/api/mobile/releases", { cache: "no-store" });
        const allowed = await releases.json();
        if (!releases.ok || !allowed.games?.includes(gameId)) throw new Error("This game is unavailable.");
        const selectedGame = gameId;
        const response = await platformFetch("/api/mobile-client/config", { cache: "no-store" });
        if (!response.ok) throw new Error("Shot Caddy connection is unavailable.");
        const config = await response.json();
        if (!config.url || !config.anonKey || !config.joinBaseUrl) throw new Error("Shot Caddy configuration is incomplete.");
        const storage = await snapshotStorage();
        const raw = await storage.get().catch(() => null);
        let snapshot: Snapshot | undefined;
        try { snapshot = raw ? JSON.parse(raw) : undefined; } catch {}
        if (!active) return;
        localStorage.setItem("pa-shot-active-game", selectedGame);
        window.__PA_SHOT_BRIDGE__ = { initialPath: initial.current, config, fetch: (input, init) => shotClientFetch(selectedGame, input, init),
          snapshot: snapshot?.path === initial.current ? snapshot : undefined,
          save: value => { void storage.set(JSON.stringify(value)).catch(() => {}); } };
        setReady(true);
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Unable to load game."); }
    }
    void connect();
    const message = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || (event.origin !== window.location.origin && window.location.origin !== "null")) return;
      if (event.data?.type === "shot-exit") callbacks.current.onExit();
      if (event.data?.type === "shot-route" && typeof event.data.path === "string" && /^\/(?!\/)/.test(event.data.path)) {
        last.current = event.data.path;
        callbacks.current.onRoute(event.data.path, Boolean(event.data.replace));
      }
    };
    window.addEventListener("message", message);
    return () => { active = false; window.removeEventListener("message", message); delete window.__PA_SHOT_BRIDGE__; };
  }, [attempt]);
  useEffect(() => {
    if (ready && last.current !== route) {
      last.current = route;
      frame.current?.contentWindow?.postMessage({ type: "shot-navigate", path: route }, window.location.origin === "null" ? "*" : window.location.origin);
    }
  }, [route, ready]);
  if (error) return <div className="space-y-3 p-5"><p role="alert">{error}</p><button onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry</button><button onClick={onExit}> Back to games</button></div>;
  return ready ? <iframe ref={frame} title="Play Amplified Disc Golf game" src="/shot-client/index.html" className="block w-full border-0" style={{height: "calc(100dvh - 64px)"}} /> : <p className="p-5" role="status">Loading game…</p>;
}

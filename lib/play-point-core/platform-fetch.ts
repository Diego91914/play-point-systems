// The web uses its normal same-origin requests. The bundled app configures this
// before mounting any game components.
let mobileOrigin: string | undefined;
let gameSession: string | undefined;
let useDevelopmentProxy = false;
let releaseHeaders: Record<string, string> = {};
export function configureReleaseTransport(surface: string, channel: string, version: string) {
  releaseHeaders = { "x-pa-release-surface": surface, "x-pa-release-channel": channel, "x-pa-app-version": version };
}
export function mobileReleaseHeaders() {
  const headers = new Headers(releaseHeaders);
  if (gameSession) headers.set("x-pa-native-session", gameSession);
  return headers;
}

export function configureMobileTransport(origin: string, developmentProxy = false) {
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Mobile API origin must be an HTTPS origin.");
  }
  mobileOrigin = url.origin;
  useDevelopmentProxy = developmentProxy;
}

export function setMobileGameSession(token?: string) {
  gameSession = token;
}

export function gameInviteOrigin() {
  return mobileOrigin ?? (typeof window !== "undefined" ? window.location.origin : "");
}

export function platformFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!mobileOrigin || typeof input !== "string" || !input.startsWith("/api/")) {
    return fetch(input, init);
  }
  const headers = new Headers(init?.headers);
  for (const [key, value] of Object.entries(releaseHeaders)) headers.set(key, value);
  if (input === "/api/mobile/releases" || input.startsWith("/api/mobile/shot/")) {
    if (gameSession) headers.set("x-pa-native-session", gameSession);
  }
  if (gameSession && /^\/api\/games\/(on-my-list|thats-your-story|sounds-wrong|clear-the-stack|social-room-control)(?:[/?]|$)/.test(input)) {
    headers.set("x-pa-native-session", gameSession);
  }
  return fetch(useDevelopmentProxy ? input : new URL(input, mobileOrigin).toString(), { ...init, headers });
}

export function navigateGameHome() {
  if (mobileOrigin) {
    window.history.pushState(null, "", "/play-amplified");
    window.dispatchEvent(new PopStateEvent("popstate"));
  } else {
    window.location.href = "/play-amplified";
  }
}

export function isMobileShell() { return Boolean(mobileOrigin); }

export async function shareGameInvite(url: string) {
  if (mobileOrigin) {
    const { Share } = await import("@capacitor/share");
    await Share.share({ title: "Join Play Amplified", url });
  } else if (navigator.share) {
    await navigator.share({ title: "Join Play Amplified", url });
  } else {
    await navigator.clipboard.writeText(url);
  }
}

export function shotClientFetch(gameId: string, input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof input !== "string" || !input.startsWith("/api/") || input.startsWith("//")) {
    return Promise.reject(new Error("Invalid Shot Caddy API path"));
  }
  if (/^\/api\/checkout(?:[/?]|$)/.test(input)) {
    return Promise.resolve(Response.json({ error: "Purchases are unavailable in this mobile preview." }, { status: 403 }));
  }
  return platformFetch("/api/mobile/shot/" + encodeURIComponent(gameId) + input.slice("/api".length), init);
}

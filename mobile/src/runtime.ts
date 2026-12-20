import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Network } from "@capacitor/network";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Browser } from "@capacitor/browser";
import { Share } from "@capacitor/share";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { configureMobileTransport, configureReleaseTransport, platformFetch, setMobileGameSession } from "@/lib/play-point-core/platform-fetch";
import { configurePlayPointAuthStorage, getPlayPointBrowserSupabaseClient } from "@/lib/play-point-core/play-point-browser-supabase";

declare const __PA_API_ORIGIN__: string;
declare const __PA_RELEASE_CHANNEL__: string;
declare const __PA_APP_VERSION__: string;
declare const __PA_TARGET__: string;
const __PA_TARGET_VALUE__ = __PA_TARGET__;
export const releaseChannel = __PA_RELEASE_CHANNEL__;
export const appVersion = __PA_APP_VERSION__;
export const native = Capacitor.isNativePlatform();
export const apiOrigin = __PA_API_ORIGIN__;
export const gamePaths = ["/games/clear-the-stack", "/games/on-my-list", "/games/thats-your-story", "/games/sounds-wrong"];

export function routeFromUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (!(url.protocol === "https:" && ["playamplified.com", "www.playamplified.com"].includes(url.hostname)) &&
        !(["playamplified-disc-golf:", "playamplified-social-games:"].includes(url.protocol) && url.hostname === "join")) return null;
    const shotJoin = /^\/shot-caddy\/join\/([A-Z0-9]{6})\/?$/i.exec(url.pathname);
    if (shotJoin && url.protocol === "https:" && Capacitor.getPlatform() !== "web") return "/shot/join/" + shotJoin[1].toUpperCase();
    const path = url.protocol.startsWith("playamplified-") ? "/games/" + url.pathname.replace(/^\//, "") : url.pathname;
    if (!gamePaths.includes(path)) return null;
    const code = url.searchParams.get("code");
    if (!code || !/^[A-Z2-9]{6}$/.test(code.toUpperCase())) return null;
    return path + "?code=" + code.toUpperCase();
  } catch { return null; }
}

export function go(path: string) {
  window.history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export async function openExternal(url: string) {
  if (native) await Browser.open({ url });
  else window.open(url, "_blank", "noopener,noreferrer");
}

export async function shareInvite(url: string) {
  if (native) await Share.share({ url, title: "Join Play Amplified" });
  else if (navigator.share) await navigator.share({ url, title: "Join Play Amplified" });
  else await navigator.clipboard.writeText(url);
}

export async function tapFeedback() {
  if (native) await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

export async function restoreAccount() {
  const { data } = await getPlayPointBrowserSupabaseClient().auth.getSession();
  if (!data.session) { setMobileGameSession(); return false; }
  try {
    const response = await platformFetch("/api/mobile/session", {
      method: "POST", headers: { authorization: "Bearer " + data.session.access_token },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) { setMobileGameSession(); return false; }
    const body = await response.json();
    setMobileGameSession(typeof body.token === "string" ? body.token : undefined);
    return typeof body.token === "string";
  } catch { setMobileGameSession(); return false; }
}

export async function initializeMobile(onResume: () => void, onPause: () => void, onNetwork: (online: boolean) => void) {
  configureMobileTransport(apiOrigin, !native);
  configureReleaseTransport(__PA_TARGET_VALUE__, releaseChannel, appVersion);
  if (native) {
    const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
    configurePlayPointAuthStorage(SecureStorage);
  }
  const authenticated = await restoreAccount();
  const handles: Array<{ remove: () => Promise<void> }> = [];
  if (native) {
    await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    const launch = await App.getLaunchUrl();
    const path = launch?.url ? routeFromUrl(launch.url) : null;
    if (path) go(path);
    handles.push(await App.addListener("appUrlOpen", ({ url }) => {
      const path = routeFromUrl(url);
      if (path) go(path);
    }));
    handles.push(await App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) onResume(); else onPause();
    }));
    handles.push(await Network.addListener("networkStatusChange", ({ connected }) => onNetwork(connected)));
    onNetwork((await Network.getStatus()).connected);
    handles.push(await App.addListener("backButton", () => {
      window.dispatchEvent(new Event("pa-back"));
    }));
  }
  return { authenticated, dispose: () => Promise.all(handles.map(handle => handle.remove())) };
}

export async function scanInvite(): Promise<string | null> {
  if (!native) return null;
  const { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint } = await import("@capacitor/barcode-scanner");
  const result = await CapacitorBarcodeScanner.scanBarcode({ hint: CapacitorBarcodeScannerTypeHint.QR_CODE });
  return routeFromUrl(result.ScanResult);
}

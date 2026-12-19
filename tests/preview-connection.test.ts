import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { shotPreviewOrigin, shotServerHeaders } from "../lib/play-point-core/preview-connection";
import { proxy } from "../proxy";

vi.mock("../lib/play-point-core/release-server", () => ({
  WEB_RELEASE: { surface: "web", channel: "production", version: "1.0.0" },
  isGameReleased: vi.fn(async () => true), canContinueGame: vi.fn(async () => false),
  getShotRound: vi.fn(async () => null),
}));
const origin = "https://shot-caddy-web-git-test-example.vercel.app";
const secret = "preview-test-credential-with-at-least-32-characters";
beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("SHOT_CADDY_PREVIEW_ORIGIN", origin);
  vi.stubEnv("SHOT_CADDY_PREVIEW_BYPASS_SECRET", secret);
});
afterEach(() => vi.unstubAllEnvs());

describe("protected companion Preview", () => {
  it("attaches the target credential while preserving application headers", () => {
    const headers = shotServerHeaders({ authorization: "Bearer app-token", "x-vercel-protection-bypass": "browser-input" });
    expect(headers.get("authorization")).toBe("Bearer app-token");
    expect(headers.get("x-vercel-protection-bypass")).toBe(secret);
  });
  it.each(["production", "development"])("never sends a bypass in %s", environment => {
    vi.stubEnv("VERCEL_ENV", environment);
    expect(shotPreviewOrigin()).toBeUndefined();
    expect(shotServerHeaders({ "x-vercel-protection-bypass": "browser-input" }).has("x-vercel-protection-bypass")).toBe(false);
  });
  it.each(["https://attacker.vercel.app", "https://shot-caddy-web.vercel.app", "http://shot-caddy-test.vercel.app", origin + "/path", origin + ".evil.test"])("rejects unsafe origin %s", value => {
    vi.stubEnv("SHOT_CADDY_PREVIEW_ORIGIN", value);
    expect(shotPreviewOrigin()).toBeUndefined();
    expect(shotServerHeaders().has("x-vercel-protection-bypass")).toBe(false);
  });
  it("never sends the credential to a different target", () => {
    expect(shotServerHeaders(undefined, "https://elsewhere.vercel.app").has("x-vercel-protection-bypass")).toBe(false);
  });
  it("adds internal forwarding headers only on Shot Caddy rewrites", async () => {
    for (const path of ["/api/health/supabase", "/api/private-access", "/shot-caddy/builder-access"]) {
      const response = await proxy(new NextRequest("https://example.vercel.app" + path));
      expect(response.status).toBe(200);
      expect(response.headers.get("x-middleware-request-x-vercel-protection-bypass")).toBe(secret);
      expect(response.headers.has("x-vercel-protection-bypass")).toBe(false);
    }
    const response = await proxy(new NextRequest("https://example.vercel.app/api/mobile/releases", {
      headers: { "x-pa-native-session": "route-verified-token", "x-vercel-protection-bypass": "browser-input" },
    }));
    expect(response.status).toBe(200);
    expect(response.headers.has("x-middleware-request-x-vercel-protection-bypass")).toBe(false);
    expect(response.headers.get("x-middleware-request-x-pa-native-session")).toBe("route-verified-token");
  });
});

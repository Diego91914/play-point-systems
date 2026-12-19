import { afterEach, describe, expect, it, vi } from "vitest";
import { configureMobileTransport, gameInviteOrigin, platformFetch, setMobileGameSession } from "@/lib/play-point-core/platform-fetch";
import { MEMBERSHIP_PRODUCTS, membershipScopes } from "@/lib/play-point-core/mobile-entitlements";
import { mobileGames } from "@/mobile/src/registry";

describe("mobile game catalog", () => {
  it("separates game lanes and identifies bundled adapters", () => {
    const disc = mobileGames("disc-golf"), social = mobileGames("social-games");
    expect(disc.find(g => g.id === "clear-the-stack")?.bundled).toBe(true);
    expect(disc.find(g => g.id === "wolf")?.bundled).toBe(false);
    for (const id of ["on-my-list", "thats-your-story", "sounds-wrong"]) {
      expect(social.find(g => g.id === id)?.bundled).toBe(true);
      expect(disc.some(g => g.id === id)).toBe(false);
    }
  });
  it("keeps billing products inactive", () => {
    expect(MEMBERSHIP_PRODUCTS).toHaveLength(0);
    expect(membershipScopes("all-access")).toEqual(["disc-golf", "social-games"]);
    expect(membershipScopes("free")).toEqual([]);
  });
});

describe("mobile transport", () => {
  afterEach(() => { setMobileGameSession(); vi.unstubAllGlobals(); });
  it("rejects unsafe origins", () => {
    expect(() => configureMobileTransport("http://example.com")).toThrow();
    expect(() => configureMobileTransport("https://example.com/path")).toThrow();
    expect(() => configureMobileTransport("https://user@example.com")).toThrow();
  });
  it("only attaches the game session to supported API paths", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    configureMobileTransport("https://example.com");
    setMobileGameSession("signed-test-token");
    await platformFetch("/api/games/on-my-list", { method: "POST" });
    expect(fetchMock.mock.calls[0][0]).toBe("https://example.com/api/games/on-my-list");
    expect(fetchMock.mock.calls[0][1].headers.get("x-pa-native-session")).toBe("signed-test-token");
    await platformFetch("/api/mobile/session", { method: "POST" });
    expect(fetchMock.mock.calls[1][1].headers.has("x-pa-native-session")).toBe(false);
    await platformFetch("https://other.example/api/games/on-my-list");
    expect(fetchMock.mock.calls[2][1]).toBeUndefined();
    expect(gameInviteOrigin()).toBe("https://example.com");
  });
});

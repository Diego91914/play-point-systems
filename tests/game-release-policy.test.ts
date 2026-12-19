import { describe, expect, it } from "vitest";
import {
  canContinue, canRelease, defaultRelease, gameIdForSku, gameIdForWebPath, mobileClientSupports,
  parseReleaseContext, shotGameFromRound, validRelease, versionAtLeast,
  type ReleaseContext,
} from "@/lib/play-point-core/release-policy";

const disc: ReleaseContext = { surface: "disc-golf", channel: "production", version: "1.0.0" };
const web: ReleaseContext = { surface: "web", channel: "production", version: "1.0.0" };
const founder = { id: "founder", founder: true };
const tester = { id: "tester", founder: false };

describe("game release policy", () => {
  it("keeps Quest on the web and denies unknown mobile games", () => {
    for (const id of ["quest-disc-golf", "quest-digital"]) {
      const p = defaultRelease(id);
      expect(canRelease(p, web, null)).toBe(true);
      expect(canRelease(p, disc, founder)).toBe(false);
      expect(mobileClientSupports(id, "social-games")).toBe(false);
    }
    expect(defaultRelease("future-game").surfaces["disc-golf"].status).toBe("disabled");
    expect(canRelease(defaultRelease("future-game"), disc, founder)).toBe(false);
  });
  it("separates surfaces, channels, testers and minimum versions", () => {
    const p = defaultRelease("wolf");
    p.surfaces["disc-golf"] = { status: "beta", minVersion: "1.2.0" };
    p.testers = [tester.id];
    expect(canRelease(p, web, null)).toBe(true);
    expect(canRelease(p, disc, founder)).toBe(false);
    const beta = { ...disc, channel: "beta" as const, version: "1.2" };
    expect(canRelease(p, beta, null)).toBe(false);
    expect(canRelease(p, beta, tester)).toBe(true);
    expect(canRelease(p, { ...beta, channel: "production" }, founder)).toBe(false);
    p.surfaces["disc-golf"].status = "development";
    expect(canRelease(p, { ...beta, channel: "development" }, tester)).toBe(false);
    expect(canRelease(p, { ...beta, channel: "development" }, founder)).toBe(true);
  });
  it("only drains verified unfinished sessions when explicitly enabled", () => {
    const p = defaultRelease("wolf");
    p.surfaces["disc-golf"] = { status: "disabled", minVersion: "1.0", allowActive: true };
    expect(canRelease(p, disc, founder)).toBe(false);
    expect(canContinue(p, disc, { gameMode: "WOLF_MODE" })).toBe(true);
    expect(canContinue(p, disc, { gameMode: "WOLF_MODE", hostEndedAt: "2026-01-01" })).toBe(false);
    expect(canContinue(p, disc, { gameMode: "WOLF_PACK" })).toBe(false);
    p.surfaces["disc-golf"].allowActive = false;
    expect(canContinue(p, disc, { gameMode: "WOLF_MODE" })).toBe(false);
  });
  it("validates versions and rejects unsupported or malformed changes", () => {
    expect(versionAtLeast("1.10", "1.9.9")).toBe(true);
    expect(versionAtLeast("1.0", "2.0")).toBe(false);
    expect(versionAtLeast("bad", "1.0")).toBe(false);
    const p = defaultRelease("quest-disc-golf");
    expect(validRelease(p)).toBe(true);
    p.surfaces["disc-golf"].status = "public";
    expect(validRelease(p)).toBe(false);
    expect(parseReleaseContext(new Headers({ "x-pa-release-surface": "disc-golf" }))).toBeNull();
    expect(parseReleaseContext(new Headers({ "x-pa-release-surface": "disc-golf", "x-pa-release-channel": "beta", "x-pa-app-version": "1.2" }))).toEqual({ surface: "disc-golf", channel: "beta", version: "1.2" });
  });
  it("resolves web paths and authoritative round variants", () => {
    expect(gameIdForWebPath("/shot-caddy/mode/wolf")).toBe("wolf");
    expect(gameIdForWebPath("/shot-caddy/mode/classic?variant=CHAOS")).toBe("shot-chaos");
    expect(gameIdForWebPath("/games/mystery")).toBe("last-call");
    expect(gameIdForWebPath("/api/games/clear-the-stack/join")).toBe("clear-the-stack");
    expect(gameIdForWebPath("/api/trivia/sessions")).toBe("play-point-trivia");
    expect(gameIdForSku("game.thats_your_story")).toBe("thats-your-story");
    expect(gameIdForSku("game.phone_holdem")).toBe("phone-holdem");
    expect(gameIdForSku("game.unknown")).toBeNull();
    expect(shotGameFromRound({ gameMode: "CLASSIC_GAME", scoreOnlyMode: true })).toBe("shot-quick-score");
    expect(shotGameFromRound({ gameMode: "CARD_SHARK", cardSharkState: { variant: "DRAW" } })).toBe("card-shark-draw");
    expect(shotGameFromRound({ gameMode: "AROUND_THE_WORLD", aroundTheWorldState: { variant: "SPRINT" } })).toBe("atw-sprint");
    expect(shotGameFromRound({ gameMode: "UNKNOWN" })).toBeNull();
  });
});

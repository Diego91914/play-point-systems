import { describe, expect, it } from "vitest";
import { MASTER_GAME_CATALOG } from "@/lib/play-point-core/master-game-catalog";
import { isShotRoute, shotPath, shotUtilities } from "@/mobile/src/shot-routes";

describe("bundled Shot Caddy routes", () => {
  it("maps the disc golf catalog to local client paths", () => {
    for (const id of ["wolf", "redemption-wolf", "wolf-pack", "shot-classic", "shot-chaos",
      "battle-mode", "call-your-score", "challenge-skins-pro", "card-shark-classic",
      "card-shark-stud", "card-shark-draw", "atw-ladder", "atw-sprint", "atw-survival",
      "disc-warrior"]) {
      const game = MASTER_GAME_CATALOG.find(entry => entry.id === id);
      expect(game, id).toBeDefined();
      expect(shotPath(game!), id).toMatch(/^\/[^/]/);
    }
  });
  it("keeps digital adventures outside the disc client", () => {
    expect(shotPath(MASTER_GAME_CATALOG.find(g => g.id === "quest-digital")!)).toBeNull();
    expect(shotPath(MASTER_GAME_CATALOG.find(g => g.id === "quest-disc-golf")!)).toBeNull();
    expect(shotUtilities.map(g => g.path)).toEqual(["/score", "/tools/random-doubles"]);
    expect(isShotRoute("/shot/join/ABC123")).toBe(true);
    expect(isShotRoute("/shot//evil")).toBe(false);
  });
});

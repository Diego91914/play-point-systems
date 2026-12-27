import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { MASTER_GAME_CATALOG, withWolfDoubles } from "../lib/play-point-core/master-game-catalog";
import { coverPath } from "../app/play-amplified/coverPaths";

it("ships a distinct cover for each catalog game, Wolf Doubles and private Split Happens", () => {
  const ids = [...MASTER_GAME_CATALOG.flatMap(withWolfDoubles).map(game => game.id), "split-happens"];
  const paths = ids.map(id => {
    const path = coverPath(id);
    expect(path, id).toBeTruthy();
    expect(existsSync(`public${path}`), id).toBe(true);
    return path;
  });
  expect(new Set(paths).size).toBe(ids.length);
});

import { expect, it } from "vitest";
import { MASTER_GAME_CATALOG, withWolfDoubles } from "../lib/play-point-core/master-game-catalog";

it("lists Classic Wolf Doubles once beside Wolf and preserves the original launch", () => {
  const games = MASTER_GAME_CATALOG.flatMap(withWolfDoubles);
  expect(games).toHaveLength(MASTER_GAME_CATALOG.length + 1);
  const index = games.findIndex(game => game.id === "wolf");
  expect(games[index].launchHref).toBe("/shot-caddy/mode/wolf");
  expect(games[index + 1]).toMatchObject({
    title: "Classic Wolf Doubles", id: "wolf-doubles", lane: "course",
    href: "/shot-caddy/mode/wolf-doubles", launchHref: "/shot-caddy/mode/wolf-doubles",
  });
  expect(games.filter(game => game.id === "wolf-doubles")).toHaveLength(1);
});

it("inherits Wolf access and does not add doubles to a library without Wolf", () => {
  const shelf = MASTER_GAME_CATALOG.map(game => ({ ...game, owned: game.id !== "wolf" }));
  expect(shelf.filter(game => game.owned).flatMap(withWolfDoubles).some(game => game.id === "wolf-doubles")).toBe(false);
  expect(shelf.flatMap(withWolfDoubles).find(game => game.id === "wolf-doubles")?.owned).toBe(false);
});

import { expect, it } from "vitest";
import { resultRows, scoreText } from "../app/games/_components/resultRows";

it("preserves the game order and shows equal places for tied scores", () => {
  const players = [9, 9, 5, 3, 3].map((score, i) => ({ id: String(i), name: String(i), score }));
  expect(resultRows(players).map(p => p.place)).toEqual([1, 1, 3, 4, 4]);
  expect(players.map(p => p.id)).toEqual(["0", "1", "2", "3", "4"]);
  expect(resultRows([])).toEqual([]);
});

it("shares just place, name and score even when the player has extra fields", () => {
  const players = [{ id: "private-id", name: "Sam", score: 0, code: "ROOM42", answer: "hidden" }];
  expect(scoreText(players)).toBe("#1 Sam · 0");
});

import { expect, it } from "vitest";
import { finishes, restore, totals, type Finish } from "../app/games/split-happens/scoring";

const pair = (a: Finish, b: Finish) => [{strokes: 2, finish: a}, {strokes: 4, finish: b}];
it("keeps strokes independent for all 16 combinations of finishing pairs", () => {
  const own = [1,0,1,2];
  finishes.forEach((a,i) => finishes.forEach((b,j) => {
    expect(totals([pair(a,b)])).toEqual([
      {points:own[i]+Number(j===1),strokes:2},
      {points:own[j]+Number(i===1),strokes:4},
    ]);
  }));
});
it("ignores incomplete holes and recalculates corrections after restore", () => {
  const holes = Array.from({length:9}, () => pair("Split","Long double"));
  const round = restore(JSON.stringify({names:["A","B"],holes,current:9}))!;
  expect(totals(round.holes)[1]).toEqual({points:27,strokes:36});
  round.holes[0] = pair("Made both","Split");
  expect(totals([...round.holes, [{finish:null, strokes:3}]])).toEqual([
    {points:2,strokes:18},{points:24,strokes:36}
  ]);
  expect(restore("broken")).toBeNull();
});

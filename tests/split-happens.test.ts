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
  const round = restore(JSON.stringify({id:"test",course:{id:"custom",name:"Test"},layout:"WHITE",pars:Array(9).fill(3),names:["A","B"],holes,current:9}))!;
  expect(totals(round.holes)[1]).toEqual({points:27,strokes:36});
  round.holes[0] = pair("Made both","Split");
  expect(totals([...round.holes, [{finish:null, strokes:3}]])).toEqual([
    {points:2,strokes:18},{points:24,strokes:36}
  ]);
  expect(restore("broken")).toBeNull();
});

import { scorecard, syncRound } from "../app/games/split-happens/shotCaddy";
import { vi } from "vitest";

it("posts best-shot strokes separately from points and reuses the session after correction",async()=>{
  const card={id:"test",course:{id:"park",name:"Park"},layout:"WHITE",pars:Array(18).fill(3),
    names:["A","B"],holes:Array.from({length:18},()=>pair("Split","Long double")),current:18};
  const state=scorecard(card,"host");
  expect(state.holes[0].players.host.strokes).toBe(2);
  expect(state.splitHappens.scores).toEqual([{points:0,strokes:36},{points:54,strokes:72}]);
  const storage={getItem:(k:string)=>k==="sc_player_id"?"host":null};
  const send=vi.fn(async(path:string,options:RequestInit)=>Response.json(path.endsWith("ensure")
    ? {playerId:"host",deviceCredential:"test"} : path.endsWith("create") ? {code:"ABCDEF"} : JSON.parse(String(options.body))));
  vi.stubGlobal("localStorage",storage);
  vi.stubGlobal("sessionStorage",storage);
  vi.stubGlobal("fetch",send);
  try {
    const session=await syncRound(card,()=>{});
    card.holes[0]=pair("Made both","Split");
    await syncRound({...card,session},()=>{});
    expect(send.mock.calls.filter(([url])=>url.endsWith("create"))).toHaveLength(1);
    expect(send.mock.calls.at(-1)?.[0]).toBe("/api/sessions/ABCDEF/update");
    expect(JSON.parse(String(send.mock.calls.at(-1)?.[1].body)).roundState.splitHappens.scores[0].points).toBe(2);
  } finally {vi.unstubAllGlobals();}
});

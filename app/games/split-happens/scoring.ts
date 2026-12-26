import type { Course, Session } from "./shotCaddy";
export const finishes = ["Made both", "Split", "Long single", "Long double"] as const;
export type Finish = typeof finishes[number];
export type Entry = { strokes: number; finish: Finish | null };
export type Hole = Entry[];
export type Round = { id:string; course:Course; layout:string; pars:number[]; session?:Session; synced?:boolean; names: string[]; holes: Hole[]; current: number };

export function ready(hole: Hole) {
  return hole.length === 2 && hole.every(e => e.finish && finishes.includes(e.finish)
    && Number.isSafeInteger(e.strokes) && e.strokes > 0 && e.strokes <= 19);
}

// Only the finishing pair awards points. Each earlier pair counts in strokes.
export function totals(holes: Hole[]) {
  const scores = [0, 1].map(() => ({ points: 0, strokes: 0 }));
  for (const hole of holes) {
    if (!ready(hole)) continue;
    hole.forEach(({ strokes, finish }, i) => {
      scores[i].strokes += strokes;
      scores[finish === "Split" ? 1 - i : i].points += finish === "Long double" ? 2 : 1;
    });
  }
  return scores;
}

export function restore(raw: string): Round | null {
  try {
    const r: Round = JSON.parse(raw);
    if (typeof r.id === "string" && typeof r.course?.name === "string" && typeof r.course.id === "string"
      && Array.isArray(r.pars) && r.pars.length === r.holes.length && r.pars.every(p=>Number.isInteger(p) && p>=1 && p<=9)
      && Array.isArray(r.names) && r.names.length === 2 && r.names.every(n => typeof n === "string")
      && Array.isArray(r.holes) && [9, 18].includes(r.holes.length)
      && Number.isInteger(r.current) && r.current >= 0 && r.current <= r.holes.length
      && r.holes.every((h, i) => Array.isArray(h) && h.length === 2 && (i >= r.current || ready(h))
        && h.every(e => Number.isSafeInteger(e.strokes) && e.strokes > 0 && e.strokes <= 19 && (!e.finish || finishes.includes(e.finish))))) return r;
  } catch { /* Ignore damaged browser data. */ }
  return null;
}

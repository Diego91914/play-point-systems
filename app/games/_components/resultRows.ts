export type Score = { id: string; name: string; score: number };

// The game supplies standings in score order. Equal scores share a place.
export function resultRows(standings: readonly Score[]) {
  let place = 0;
  return standings.map(({ id, name, score }, i) => {
    if (!i || score !== standings[i - 1].score) place = i + 1;
    return { id, name, score, place };
  });
}

export function scoreText(standings: readonly Score[]) {
  return resultRows(standings).map(p => `#${p.place} ${p.name} · ${p.score}`).join("\n");
}

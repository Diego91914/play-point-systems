"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { finishes, ready, restore, totals, type Entry, type Round } from "./scoring";
import styles from "./game.module.css";

export default function SplitHappens({ account }: { account: string }) {
  const key = "split-happens:v1:" + account;
  const [round, setRound] = useState<Round | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [warning, setWarning] = useState(false);
  const [count, setCount] = useState(18);
  const [edit, setEdit] = useState<number | null>(null);
  const [setup, setSetup] = useState(false);

  useEffect(() => {
    try { setRound(restore(localStorage.getItem(key) || "null")); }
    catch { setWarning(true); }
    setLoaded(true);
  }, [key]);

  function save(next: Round) {
    setRound(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setWarning(false); }
    catch { setWarning(true); }
  }

  const index = edit ?? round?.current ?? 0;
  const hole = round?.holes[index];
  const scores = totals(round?.holes.slice(0, round.current) ?? []);
  const points = totals(hole ? [hole] : []);
  function change(player: number, patch: Partial<Entry>) {
    if (!round || !hole) return;
    const updated = hole.map((entry, i) => i === player ? { ...entry, ...patch } : entry);
    save({ ...round, holes: round.holes.map((h, i) => i === index ? updated : h) });
  }
  function winner(field: "points" | "strokes") {
    const delta = scores[0][field] - scores[1][field];
    return delta === 0 ? "Tie" : round?.names[(field === "points" ? delta : -delta) > 0 ? 0 : 1] + " wins";
  }
  return <main className={styles.game}><div>
    <nav><Link href="/games">‹ My Games</Link><span>DISC GOLF · 2 PLAYERS</span></nav>
    <h1>Split <em>Happens</em></h1>
    <details>
      <summary>How to play</summary>
      <p>Throw two discs from the same lie, even if the first goes in. Count each pair as one stroke. Miss both? Take the better lie and keep playing. No points yet.</p>
      <p>Record total strokes and only the finishing pair. Measure from where you threw.</p>
      <p><b>33 ft or closer</b> · Make both for one point. Split and your opponent gets the point.</p>
      <p><b>Over 33 ft</b> · Score one per make, including aces. A single gives your opponent nothing.</p>
      <p>Most points wins Split Happens. Fewest strokes wins stroke play. Ties stand.</p>
    </details>
    {warning && <p role="alert">Storage unavailable. Keep this tab open to keep your scores.</p>}
    {!loaded ? <p>Checking for a round…</p> : !round || setup ?
      <form onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const names = [0,1].map(i => String(data.get("player" + i)).trim() || "Player " + (i+1));
        if (round && !window.confirm("Replace this device’s saved round?")) return;
        save({ names, current: 0, holes: Array.from({length: count}, () =>
          names.map(() => ({ strokes: 3, finish: null }))) });
        setSetup(false);
        setEdit(null);
      }}>
        <h2>Double or Trouble</h2>
        <p>Play your best lie. Inside 33 feet, sink both or give away a point.</p>
        {[0,1].map(i => <label key={i}>Player {i+1}
          <input name={"player"+i} maxLength={24} defaultValue={round?.names[i]} placeholder="Enter name" />
        </label>)}
        <section>{[9,18].map(n => <button key={n} type="button" aria-pressed={n === count} onClick={() => setCount(n)}>{n} holes</button>)}</section>
        <button className={styles.primary}>Start round →</button>
        {round && <button type="button" onClick={() => setSetup(false)}>Back to round</button>}
        <small>One phone · One saved round on this device</small>
      </form> :
      <>
        <h2>{edit !== null ? "Editing hole " + (index+1) : hole ? "Hole " + (index+1) + " / " + round.holes.length : "Final results"}</h2>
        <section>{scores.map((s,i) => <article key={i}><b>{round.names[i]}</b>
          <div><strong>{s.points}</strong> pts · {s.strokes} strokes</div></article>)}</section>
        {hole ? <>
          {hole.map((e,i) => <article key={i}>
            <header><b>{round.names[i]}</b>
              <button aria-label={"Remove stroke for "+round.names[i]} disabled={e.strokes <= 1} onClick={() => change(i,{strokes:e.strokes-1})}>−</button>
              <span>{e.strokes} {e.strokes === 1 ? "stroke" : "strokes"}</span>
              <button aria-label={"Add stroke for "+round.names[i]} onClick={() => change(i,{strokes:e.strokes+1})}>+</button>
            </header>
            <section>{finishes.map((f,j) => <button key={f} aria-pressed={e.finish === f} onClick={() => change(i,{finish:f})}>
              <small>{j < 2 ? "33 ft or closer" : "Over 33 ft"}</small>{f}
            </button>)}</section>
            {e.finish === "Split" && <p role="status">Split Happens! {round.names[1-i]} steals a point.</p>}
          </article>)}
          {ready(hole) && <small>This hole · {round.names[0]} +{points[0].points} / {round.names[1]} +{points[1].points}</small>}
          <button className={styles.primary} disabled={!ready(hole)} onClick={() => {
            if (edit === null) save({...round, current: index+1});
            setEdit(null);
            window.scrollTo(0,0);
          }}>{edit !== null ? "Done editing" : index+1 === round.holes.length ? "Finish round" : "Save hole & continue →"}</button>
        </> : <article><h2>Split Happens · {winner("points")}</h2><p>Stroke play · {winner("strokes")}</p></article>}
        {round.current > 0 && <details key={index} open={!hole}>
          <summary>Scorecard · Edit scores</summary>
          <small>Hole / strokes · finish / points</small>
          {round.holes.slice(0, round.current).map((h,k) => {
            const result = totals([h]);
            return <button key={k} onClick={() => {setEdit(k); window.scrollTo(0,0);}}>
              #{k+1} · Edit
              {h.map((e,i) => <small key={i}>{round.names[i]} · {e.strokes} · {e.finish} · +{result[i].points} pts</small>)}
            </button>;
          })}
        </details>}
        <button onClick={() => {setSetup(true); window.scrollTo(0,0);}}>New round</button>
      </>}
  </div></main>;
}

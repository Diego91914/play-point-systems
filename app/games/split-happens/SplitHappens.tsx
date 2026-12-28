"use client";

import { GameHeading } from "../_components/GameHeading";
import { ShareResult } from "../_components/ScoreSummary";
import CoursePicker from "./CoursePicker";
import {syncRound, type Course} from "./shotCaddy";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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

  const [course,setCourse]=useState<Course>({id:"custom",name:"Practice round"});
  const [layout,setLayout]=useState("WHITE");
  const choose=useCallback((value:Course,tee:string)=>{setCourse(value);setLayout(tee)},[]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [archive,setArchive]=useState<Round[]>([]);
  useEffect(() => {
    try { const old: unknown = JSON.parse(localStorage.getItem(key+":history") || "[]");
      if(Array.isArray(old)) setArchive(old.map(r=>restore(JSON.stringify(r))).filter((r):r is Round=>!!r));
      setRound(restore(localStorage.getItem(key) || "null")); }
    catch { setWarning(true); }
    setLoaded(true);
  }, [key]);

  function save(next: Round) {
    setRound(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      if(next.current===next.holes.length){
        const history=[next,...archive.filter(r=>r.id!==next.id)];
        localStorage.setItem(key+":history",JSON.stringify(history));
        setArchive(history);
      }
      setWarning(false);
    }
    catch { setWarning(true); }
  }

  async function sync(card:Round) {
    setBusy(true);
    setError("");
    try {
      const session=await syncRound(card, session=>save({...card,session}));
      save({...card,session,synced:true});
    } catch(err) {setError(err instanceof Error ? err.message : "Save failed. Try again.");}
    finally {setBusy(false);}
  }
  const parTotal=round?.pars.slice(0,round.current).reduce((a,b)=>a+b,0) ?? 0;
  function relative(n:number){return n===0?"E":n>0?"+"+n:String(n)}
  const index = edit ?? round?.current ?? 0;
  const hole = round?.holes[index];
  const scores = totals(round?.holes.slice(0, round.current) ?? []);
  const points = totals(hole ? [hole] : []);
  function change(player: number, patch: Partial<Entry>) {
    if (!round || !hole) return;
    const updated = hole.map((entry, i) => i === player ? { ...entry, ...patch } : entry);
    save({ ...round, synced:false, holes: round.holes.map((h, i) => i === index ? updated : h) });
  }
  function winner(field: "points" | "strokes") {
    const delta = scores[0][field] - scores[1][field];
    return delta === 0 ? "Tie" : round?.names[(field === "points" ? delta : -delta) > 0 ? 0 : 1] + " wins";
  }
  return <main className={styles.game}><div>
    <nav><Link href="/games">‹ My Games</Link><span>DISC GOLF · 2 PLAYERS</span></nav>
    <GameHeading gameId="split-happens" title="Split Happens" compact={Boolean(round && !setup)} />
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
        if (round && round.current < round.holes.length && !window.confirm("Replace this device’s saved round?")) return;
        const pars=Array.from({length:count},(_,i)=>{
          const p=course.pars?.[i+1] ?? 3;
          return Number.isInteger(p) && p>=1 && p<=9 ? p : 3;
        });
        setError("");
        save({ names, id:crypto.randomUUID(), course, layout, pars, current: 0, holes: pars.map(par =>
          names.map(() => ({ strokes: par, finish: null }))) });
        setSetup(false);
        setEdit(null);
      }}>
        <h2>Double or Trouble</h2>
        <p>Play your best lie. Inside 33 feet, sink both or give away a point.</p>
        {[0,1].map(i => <label key={i}>Player {i+1}
          <input name={"player"+i} maxLength={24} defaultValue={round?.names[i]} placeholder="Enter name" />
        </label>)}
        <CoursePicker count={count} onChange={choose}/>
        <section>{[9,18].map(n => <button key={n} type="button" aria-pressed={n === count} onClick={() => setCount(n)}>{n} holes</button>)}</section>
        <button className={styles.primary}>Start round →</button>
        {round && <button type="button" onClick={() => setSetup(false)}>Back to round</button>}
        <small>Two-disc best shot · History saved on this device</small>
      </form> :
      <>
        <fieldset disabled={busy}>
        <small>{round.course.name} · {round.layout} · Two-disc best shot</small>
        <h2>{hole && <select aria-label="Hole par" value={round.pars[index]} onChange={event=>{
          const value=Number(event.target.value);
          save({...round,synced:false,pars:round.pars.map((p,k)=>k===index?value:p)});
        }}>{[1,2,3,4,5,6,7,8,9].map(p=><option key={p} value={p}>Par {p}</option>)}</select>}{edit !== null ? "Editing hole " + (index+1) : hole ? "Hole " + (index+1) + " / " + round.holes.length : "Final results"}</h2>
        <section>{scores.map((s,i) => <article key={i}><b>{round.names[i]}</b>
          <div><strong>{s.points}</strong> pts · {s.strokes} strokes ({relative(s.strokes-parTotal)})</div></article>)}</section>
        {hole ? <>
          {hole.map((e,i) => <article key={i}>
            <header><b>{round.names[i]}</b>
              <button aria-label={"Remove stroke for "+round.names[i]} disabled={e.strokes <= 1} onClick={() => change(i,{strokes:e.strokes-1})}>−</button>
              <span>{e.strokes} {e.strokes === 1 ? "stroke" : "strokes"}</span>
              <button disabled={e.strokes>=19} aria-label={"Add stroke for "+round.names[i]} onClick={() => change(i,{strokes:e.strokes+1})}>+</button>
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
        </> : <article><h2>Split Happens · {winner("points")}</h2><p>Stroke play · {winner("strokes")}</p><ShareResult title="Split Happens" result={scores.map((s,i) => round.names[i] + " · " + s.strokes + " strokes · " + s.points + " points").join("\n")} /></article>}
        {!hole && <>
          <button className={styles.primary} disabled={round.synced} onClick={()=>sync(round)}>
            {busy?"Saving…":round.synced?"Saved to Shot Caddy":"Save to Shot Caddy"}
          </button>
          <small>Player 1 uses this device’s Shot Caddy profile. Player 2 is a guest.</small>
          {error && <p role="alert">{error} Try saving again.</p>}
        </>}
        {round.current > 0 && <details key={index} open={!hole}>
          <summary>Scorecard · Edit scores</summary>
          <small>Hole / strokes · finish / points</small>
          {round.holes.slice(0, round.current).map((h,k) => {
            const result = totals([h]);
            return <button key={k} onClick={() => {setEdit(k); window.scrollTo(0,0);}}>
              #{k+1} · Par {round.pars[k]} · Edit
              {h.map((e,i) => <small key={i}>{round.names[i]} · {e.strokes} · {e.finish} · +{result[i].points} pts</small>)}
            </button>;
          })}
        </details>}
        {archive.some(r=>r.id!==round.id) && <details>
          <summary>Past rounds on this device</summary>
          {archive.filter(r=>r.id!==round.id).map(r=><button key={r.id} onClick={()=>{
            if(hole && round.current<round.holes.length && !window.confirm("Discard this unfinished round?"))return;
            setEdit(null);setError("");save(r);window.scrollTo(0,0);
          }}>{r.course.name} · {r.holes.length} holes
            {totals(r.holes).map((score,i)=><small key={i}>{r.names[i]} · {score.strokes} strokes · {score.points} points</small>)}
          </button>)}
        </details>}
        <button onClick={() => {setSetup(true); window.scrollTo(0,0);}}>New round</button></fieldset>
      </>}
  </div></main>;
}

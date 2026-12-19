"use client";
import { platformFetch, gameInviteOrigin } from "@/lib/play-point-core/platform-fetch";
import { saveBrowserGameSession } from "../_components/browser-session-store";
import { useCallback,useEffect,useMemo,useRef,useState } from "react";
import { SocialRoomController } from "@/app/games/_components/SocialRoomController";
import { RoomJoinPanel } from "@/app/games/_components/RoomJoinPanel";

type Player={id:string;name:string;score:number;seat:number};
type Answer={text:string;points:number;revealed:boolean;foundBy:string|null};
type Game={code:string;status:"lobby"|"setup"|"guessing"|"round-reveal"|"finished";hostPlayerId:string;players:Player[];round:number;maxRounds:number;answers:Answer[];misses:Record<string,number>;version:number;message:string;surveyed:{id:string;name:string}|null;currentGuesser:{id:string;name:string}|null;currentQuestion:{id:string;prompt:string;minAnswers:number;maxAnswers:number}|null;me:{id:string;isHost:boolean;isSurveyed:boolean}};
type Session={code:string;playerId:string;token:string};

const KEY="pps-on-my-list-session",MIN=5,MAX=10;

export function OnMyListClient(){
const[game,setGame]=useState<Game|null>(null),[session,setSession]=useState<Session|null>(null),[name,setName]=useState(""),[code,setCode]=useState(""),[draft,setDraft]=useState<string[]>(Array(MAX).fill("")),[busy,setBusy]=useState(false),[error,setError]=useState("");
const [recovery,setRecovery]=useState("");
const [canRecoverHost,setCanRecoverHost]=useState(false);
const [guestLinkError,setGuestLinkError]=useState("");
const [guestLink,setGuestLink]=useState<{name:string;url:string}|null>(null);
const request=useCallback(async(url:string,init?:RequestInit)=>{const r=await platformFetch(url,{...init,cache:"no-store",headers:{"content-type":"application/json",...(init?.headers||{})}});const j=await r.json();if(!r.ok)throw new Error(j.error||"Something went wrong.");return j},[]);
useEffect(()=>{
  const roomCode=new URLSearchParams(location.search).get("code")?.toUpperCase();
  if(roomCode)setCode(roomCode);
  const recovery=new URLSearchParams(location.hash.slice(1)).get("rejoin");
  if(recovery){setRecovery(recovery);return;}
  try{
    const raw=localStorage.getItem(KEY);
    if(raw){
      const saved=JSON.parse(raw) as Session;
      if(roomCode && saved.code===roomCode)setSession(saved);
    }
  }catch{}
},[]);
useEffect(()=>{
  setCanRecoverHost(false);
  if(game||recovery||!/^[A-Z2-9]{6}$/.test(code))return;
  const controller=new AbortController();
  void request("/api/games/on-my-list",{
    method:"POST",signal:controller.signal,body:JSON.stringify({intent:"host_rejoin_status",code}),
  }).then(j=>{if(!controller.signal.aborted)setCanRecoverHost(j.canRecoverHost===true)}).catch(()=>{});
  return()=>controller.abort();
},[code,game,recovery,request]);
const actionPending=useRef(false);
const acceptState=useCallback((next:Game)=>{
  setGame(current=>current?.code===next.code && current.me.id===next.me.id &&
    current.version>next.version ? current : next);
},[]);
useEffect(()=>{
  if(!session)return;
  let cancelled=false;
  let timer:ReturnType<typeof setTimeout>;
  async function poll(){
    if(!session)return;
    try{
      const j=await request(`/api/games/on-my-list/${session.code}?playerId=${encodeURIComponent(session.playerId)}&token=${encodeURIComponent(session.token)}`, { signal: AbortSignal.timeout(5000) });
      if(!cancelled)acceptState(j.state);
    }catch{}
    if(!cancelled)timer=setTimeout(poll,1000);
  }
  void poll();
  return()=>{cancelled=true;clearTimeout(timer)};
},[acceptState,request,session]);
async function open(intent:"create"|"join"|"rejoin_host"|"rejoin_player"){setBusy(true);setError("");try{const j=await request("/api/games/on-my-list",{method:"POST",body:JSON.stringify({intent,name,code,recovery})});const s={code:j.code,playerId:j.playerId,token:j.token};saveBrowserGameSession(KEY, s);setSession(s);acceptState(j.state);history.replaceState(null,"",`/games/on-my-list?code=${j.code}`)}catch(e){setError(e instanceof Error?e.message:"Unable to join.")}finally{setBusy(false)}}
async function makeGuestLink(player:Player){
  if(!session||actionPending.current)return;
  actionPending.current=true;
  setBusy(true);
  setGuestLinkError("");
  setGuestLink(null);
  try{
    const j=await request("/api/games/on-my-list",{
      method:"POST",
      body:JSON.stringify({intent:"issue_player_recovery",...session,targetPlayerId:player.id}),
    });
    const url=new URL("/games/on-my-list",gameInviteOrigin());
    url.searchParams.set("code",session.code);
    url.hash=new URLSearchParams({rejoin:j.recovery}).toString();
    setGuestLink({name:player.name,url:url.toString()});
  }catch(e){
    setGuestLinkError(e instanceof Error?e.message:"Unable to create a rejoin link.");
  }finally{
    actionPending.current=false;
    setBusy(false);
  }
}
async function act(action:string,payload:Record<string,unknown>={}){
  if(!session||actionPending.current)return;
  actionPending.current=true;
  setBusy(true);
  setError("");
  try{
    const j=await request(`/api/games/on-my-list/${session.code}`,{method:"POST",body:JSON.stringify({...session,action,payload})});
    acceptState(j.state);
    if(action==="next"||action==="skip-question")setDraft(Array(MAX).fill(""));
  }catch(e){
    setError(e instanceof Error?e.message:"Try again.");
  }finally{
    actionPending.current=false;
    setBusy(false);
  }
}
useEffect(()=>{if(game?.status==="setup"&&game.me.isSurveyed)setDraft(Array(MAX).fill(""))},[game?.status,game?.round,game?.me.isSurveyed]);
const filled=draft.filter(v=>v.trim()).length;
const sorted=useMemo(()=>[...(game?.players??[])].sort((a,b)=>b.score-a.score||a.seat-b.seat),[game?.players]);
const joinUrl=game&&typeof window!=="undefined"?`${gameInviteOrigin()}/games/on-my-list?code=${game.code}`:"";
const validCode=/^[A-Z2-9]{6}$/.test(code);

function renderGame(){
if(!game&&recovery)return (
  <main className="mx-auto max-w-xl px-5 py-10">
    <h1 className="text-3xl font-black text-white">Rejoin On My List</h1>
    <p className="mt-3 text-white/70">Return to your original seat in room {code}.</p>
    <button disabled={busy||!validCode} onClick={()=>open("rejoin_player")} className="mt-5 w-full rounded-2xl bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40">REJOIN GAME</button>
    {error&&<p role="alert" className="mt-4 text-rose-200">{error}</p>}
  </main>
);

if(!game)return <main className="px-5 py-10 sm:px-8"><div className="mx-auto max-w-xl rounded-[32px] border border-cyan-300/20 bg-cyan-300/[.06] p-7"><div className="flex items-center justify-between gap-3"><div className="text-xs font-black uppercase tracking-[.24em] text-cyan-200">Play Point Family Games</div></div><h1 className="mt-3 text-5xl font-black tracking-tight text-white">On My List</h1><p className="mt-4 leading-7 text-white/65">One person builds the hidden board. Everyone else tries to uncover what made their list before three misses knock them out.</p><input className="mt-7 w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-4 text-lg text-white" placeholder="Your first name" value={name} onChange={e=>setName(e.target.value)}/>{!validCode&&<><button disabled={busy} onClick={()=>open("create")} className="mt-3 w-full rounded-2xl bg-cyan-300 px-5 py-4 font-black text-slate-950 disabled:opacity-40">CREATE FAMILY GAME</button><div className="my-5 text-center text-xs font-black uppercase tracking-widest text-white/35">or join a table</div></>}<input className={`${validCode?"mt-3":""} w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-4 text-center text-xl font-black uppercase tracking-[.3em] text-white`} placeholder="ROOM CODE" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,"").slice(0,6))}/><button disabled={busy||!validCode} onClick={()=>open("join")} className="mt-3 w-full rounded-2xl border border-white/15 px-5 py-4 font-black text-white disabled:opacity-40">JOIN GAME</button>{validCode&&!canRecoverHost&&<p className="mt-4 text-sm text-white/65">Already playing? Open your original room link in the same browser or ask the host for a player rejoin link.</p>}{validCode&&canRecoverHost&&<div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[.07] p-4"><div className="text-sm font-black text-amber-100">Already in this game?</div><p className="mt-1 text-xs leading-5 text-white/55">If you are the host and lost your session after signing out, closing the browser, or switching devices, reclaim your original host seat.</p><button disabled={busy} onClick={()=>open("rejoin_host")} className="mt-3 w-full rounded-xl border border-amber-300/30 bg-amber-300/12 px-4 py-3 text-sm font-black text-amber-50 disabled:opacity-40">REJOIN AS HOST</button></div>}{error&&<p className="mt-4 text-sm text-rose-200">{error}</p>}</div></main>;

return <main className="px-4 py-7 sm:px-8"><div className="mx-auto max-w-3xl"><header className="flex items-center justify-between gap-4"><div><div className="text-xs font-black uppercase tracking-[.2em] text-cyan-200">On My List</div><div className="mt-1 text-sm text-white/50">Room <b className="text-white">{game.code}</b></div></div><div className="flex items-center gap-2"><div className="text-right text-xs text-white/45">{game.status==="lobby"?"Lobby":`Board ${Math.min(game.round+1,game.maxRounds)} of ${game.maxRounds}`}</div></div></header>
<div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{game.players.map(p=><div key={p.id} className={`rounded-2xl border p-3 ${game.surveyed?.id===p.id&&game.status!=="lobby"?"border-amber-300/40 bg-amber-300/10":"border-white/10 bg-white/[.03]"}`}><div className="truncate text-sm font-bold text-white">{p.name}{p.id===session?.playerId?" · You":""}</div><div className="mt-1 flex items-end justify-between"><span className="text-2xl font-black text-cyan-100">{p.score}</span>{game.status==="guessing"&&p.id!==game.surveyed?.id&&<span className={`text-xs font-black ${(game.misses[p.id]??0)>=3?"text-rose-300":"text-white/45"}`}>{(game.misses[p.id]??0)>=3?"OUT":`${game.misses[p.id]??0}/3 MISS`}</span>}</div></div>)}</div>

{game.status==="lobby"&&<section className="mt-6 rounded-[28px] border border-white/10 bg-white/[.04] p-6"><h2 className="text-2xl font-black text-white">Get everyone in</h2><p className="mt-2 text-sm leading-6 text-white/60">The Spotlight Player creates a ranked board with 5–10 answers. Ten is encouraged, but never required. Every board has the same 55-point value, with higher-ranked answers worth more. Three misses and you are out for that board. Two players can play heads-up.</p><RoomJoinPanel code={game.code} joinUrl={joinUrl} gameName="On My List" players={game.players} currentPlayerId={session?.playerId} isHost={game.me.isHost} minPlayers={2} busy={busy} onStart={()=>act("start")}/></section>}

{game.status!=="lobby"&&game.status!=="finished"&&game.currentQuestion&&<section className="mt-6 rounded-[28px] border border-cyan-300/15 bg-cyan-300/[.06] p-6"><div className="text-center text-xs font-black uppercase tracking-[.22em] text-amber-200">{game.surveyed?.name} is the Spotlight Player</div><h2 className="mt-3 text-center text-2xl font-black leading-tight text-white">{game.currentQuestion.prompt}</h2>{game.status==="setup"&&game.me.isSurveyed&&<button disabled={busy} onClick={()=>{if(filled>0&&!window.confirm("This will clear the answers you've entered. Choose a different question?"))return;void act("skip-question")}} className="mx-auto mt-4 block rounded-xl border border-white/15 bg-black/20 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white/75 disabled:opacity-40">↻ DIFFERENT QUESTION</button>}</section>}

{game.status==="setup"&&<section className="mt-4 rounded-[28px] border border-white/10 bg-white/[.035] p-6">{game.me.isSurveyed?<><div className="text-sm font-black uppercase tracking-widest text-cyan-200">Build your board privately</div><p className="mt-2 text-sm text-white/55">Enter at least 5 answers and up to 10. Rank them strongest to weakest. Every board is worth 55 total points, so choosing 5 or 10 answers does not change the round’s total value.</p><div className="mt-3 rounded-xl bg-black/20 px-4 py-3 text-sm font-bold text-white/60">{filled}/10 answers entered · {filled<MIN?`${MIN-filled} more needed to submit`:"You can submit now or keep going to 10."}</div><div className="mt-4 space-y-2">{draft.map((v,i)=><div key={i} className="flex items-center gap-3"><div className="w-14 text-center text-sm font-black text-cyan-100">#{i+1}</div><input autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-white" placeholder={i<MIN?`Answer ${i+1} · required`:`Answer ${i+1} · optional`} value={v} onChange={e=>setDraft(d=>d.map((x,n)=>n===i?e.target.value:x))}/></div>)}</div><button disabled={busy||filled<MIN} onClick={()=>act("submit-board",{answers:draft})} className="mt-5 w-full rounded-2xl bg-cyan-300 px-4 py-4 font-black text-slate-950 disabled:opacity-40">SUBMIT BOARD · {filled} ANSWERS</button></>:<div className="py-8 text-center"><div className="text-xl font-black text-white">{game.surveyed?.name} is building the board…</div><p className="mt-2 text-sm text-white/50">They can submit anywhere from 5 to 10 ranked answers. Their answers stay private until you uncover them.</p></div>}</section>}

{(game.status==="guessing"||game.status==="round-reveal")&&<>
{game.status==="guessing"&&<section className="mt-4 rounded-[28px] border border-white/10 bg-white/[.035] p-6 text-center">
{game.me.isSurveyed?<><div className="text-xs font-black uppercase tracking-widest text-amber-200">You control the board</div><div className="mt-2 text-2xl font-black text-white">{game.currentGuesser?.name} is guessing</div><div className="mt-4 space-y-1 text-base font-black"><p className="text-cyan-200">Correct? Tap the matching tile below.</p><p className="text-rose-200">Wrong? Tap MISS.</p></div><button disabled={busy||!game.currentGuesser} onClick={event=>{if(event.detail<=1)void act("miss",{version:game.version})}} className="mt-4 w-full rounded-2xl border border-rose-200 bg-rose-200 px-4 py-4 font-black text-slate-950 disabled:opacity-40">MISS</button></>:game.currentGuesser?.id===session?.playerId?<><div className="text-2xl font-black text-cyan-200">YOUR TURN — SAY YOUR GUESS</div><p className="mt-2 text-sm text-white/50">{game.surveyed?.name} will reveal the matching answer or record a miss.</p></>:<><div className="text-xs font-black uppercase tracking-widest text-white/40">Up now</div><div className="mt-2 text-3xl font-black text-white">{game.currentGuesser?.name}</div><p className="mt-2 text-sm text-white/50">Wait for your turn to guess.</p></>}
</section>}
<section className="mt-4 space-y-2">{game.answers.map((a,i)=>{
const canReveal=game.status==="guessing"&&game.me.isSurveyed&&!a.revealed;
const showRevealed=game.me.isSurveyed&&a.revealed;
const content=<>
  <div className="flex min-w-0 items-center gap-3">
    <span className="w-8 shrink-0 text-sm font-black opacity-70">#{i+1}</span>
    <div className="min-w-0">
      {showRevealed&&<div className="text-xs font-black uppercase tracking-wide text-emerald-200">✓ Revealed</div>}
      <div className="break-words font-black">{a.text||"?????"}</div>
    </div>
  </div>
  <span className="ml-3 shrink-0 text-xl font-black">{a.points}</span>
</>;
const classes=`flex min-h-16 w-full items-center justify-between rounded-2xl border px-4 py-3 text-left ${showRevealed?"border-emerald-300 bg-emerald-900 text-emerald-50":canReveal?"border-cyan-200 bg-cyan-200 text-slate-950":a.revealed||game.status==="round-reveal"?"border-emerald-300/20 bg-emerald-300/10 text-white":"border-white/10 bg-black/20 text-white"}`;
return canReveal?<button key={i} type="button" disabled={busy||!game.currentGuesser} onClick={()=>act("reveal-answer",{index:i,version:game.version})} aria-label={`Reveal ${a.text} for ${game.currentGuesser?.name??"current guesser"}`} className={classes+" disabled:opacity-40"}>{content}</button>:<div key={i} className={classes}>{content}</div>;
})}</section>
{game.status==="round-reveal"&&<section className="mt-4 rounded-[28px] border border-emerald-300/20 bg-emerald-300/10 p-6 text-center"><h3 className="text-2xl font-black text-white">Board complete</h3><p className="mt-2 text-sm text-white/55">Unfound answers are now revealed. Next up: a new Spotlight Player.</p>{game.me.isHost?<button disabled={busy} onClick={()=>act("next")} className="mt-5 w-full rounded-2xl bg-white px-4 py-4 font-black text-slate-950">{game.round+1>=game.maxRounds?"SEE FINAL SCORE":"NEXT BOARD"}</button>:<p className="mt-4 text-sm text-white/50">Waiting for the host…</p>}</section>}</>}

{game.status==="finished"&&<section className="mt-6 rounded-[28px] border border-emerald-300/20 bg-emerald-300/10 p-6 text-center"><div className="text-xs font-black uppercase tracking-widest text-emerald-100">Final score</div><h2 className="mt-2 text-3xl font-black text-white">{sorted[0]?.name} knew what was On My List!</h2><div className="mt-5 space-y-2">{sorted.map((p,i)=><div key={p.id} className="flex items-center justify-between rounded-2xl bg-black/20 px-4 py-3"><span className="font-bold text-white">{i+1}. {p.name}</span><span className="text-xl font-black text-emerald-100">{p.score}</span></div>)}</div>{game.me.isHost&&<button onClick={()=>act("restart")} className="mt-5 w-full rounded-2xl bg-white px-4 py-4 font-black text-slate-950">PLAY AGAIN</button>}</section>}
{error&&<p className="mt-4 text-center text-sm text-rose-200">{error}</p>}<p className="mt-5 text-center text-xs text-white/35">{game.message}</p></div></main>
}

return (
  <>
    {renderGame()}
    <SocialRoomController
      game="on-my-list"
      storageKey={KEY}
      roomApiBase="/api/games/on-my-list"
      hostActions={game?.me.isHost&&game.players.length>1&&(
        <details className="mb-2 rounded-2xl border border-cyan-300/30 bg-cyan-300/[.06] p-3 text-cyan-50">
          <summary className="cursor-pointer font-bold">REJOIN A PLAYER</summary>
          <p className="mt-2 text-sm text-white/70">Choose the player and share their one-time link privately. It expires in 15 minutes.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {game.players.filter(player=>player.id!==game.me.id).map(player=>(
              <button key={player.id} type="button" disabled={busy} onClick={()=>makeGuestLink(player)} className="rounded-xl border border-cyan-300/40 px-3 py-2 text-sm font-bold text-cyan-100 disabled:opacity-40">{player.name}</button>
            ))}
          </div>
          {guestLink&&<label className="mt-3 block text-sm font-bold">
            Rejoin link for {guestLink.name}
            <input readOnly value={guestLink.url} onFocus={event=>event.currentTarget.select()} className="mt-1 w-full rounded-lg border border-white/20 bg-black/30 p-2 text-white"/>
          </label>}
          {guestLinkError&&<p role="alert" className="mt-2 text-sm text-rose-200">{guestLinkError}</p>}
        </details>
      )}
    />
  </>
);
}

import { ready, totals, type Round } from "./scoring";

export type Course = { id: string; name: string; pars?: Record<number,number> };
export type Session = { code: string; host: string };

export async function lookup(course: Course, layout: string, count: number) {
  const params = new URLSearchParams({courseId:course.id, layout, holeCount:String(count)});
  const response = await fetch("/api/courses/layout-pars?" + params, {signal:AbortSignal.timeout(5000)});
  if (!response.ok) throw Error("Layout unavailable");
  return (await response.json()).pars ?? course.pars;
}

// Same v1.2 score-only contract as Shot Caddy's regular course setup.
// Putts never enter token, challenge, handicap or gross stroke calculations.
export function scorecard(round: Round, host: string) {
  if (round.current !== round.holes.length || !round.holes.every(ready)) throw Error("Incomplete round");
  const players = round.names.map((name,i) => ({name,id:i ? "guest-" + round.id : host}));
  const zero = Object.fromEntries(players.map(p => [p.id,0]));
  const scores = totals(round.holes);
  return {
    version:"v1.2", runtime:"app_v13_plus", preset:"CASUAL", tone:"fun", sessionSeed:round.id,
    gameMode:"CLASSIC_GAME", classicVariant:"CLASSIC", scoreOnlyMode:true, classicEnabledPacks:[],
    competitionMode:"strokes", scoringMode:"gross", totalHoles:round.current, hostPlayerId:host, players,
    courseMetadata:{courseId:round.course.id, courseName:round.course.name + " · Split Happens (two-disc best shot)",
      layoutName:round.layout, sport:"disc_golf"},
    coursePars:Object.fromEntries(round.pars.map((p,i)=>[i+1,p])),
    splitHappens:{version:1, bestShot:true, scores, finishes:round.holes.map(h=>h.map(e=>e.finish))},
    carryoverSkins:0, skinsWon:zero, tokenPoints:zero,
    holes:round.holes.map((h,i)=>({
      holeNumber:i+1, challengeId:"score-only", challengeText:"", pack:"DIRECT",
      skinPot:0, winnerPlayerId:null, carryoverAfter:0,
      players:Object.fromEntries(players.map((p,j)=>[p.id,{strokes:h[j].strokes, usedPowerUp:null}]))
    }))
  };
}

export async function syncRound(round: Round, checkpoint: (session: Session)=>void) {
  const read = (key:string) => sessionStorage.getItem(key) || localStorage.getItem(key);
  const existingPlayerId = read("sc_player_id");
  if (round.session && existingPlayerId !== round.session.host) throw Error("Use the original Shot Caddy profile.");
  const headers:Record<string,string> = {"Content-Type":"application/json"};
  const token = read("sc_device_credential");
  if (token) headers["x-sc-device-credential"] = token;
  async function send(path:string, body:unknown, method="POST") {
    const response = await fetch(path,{method,headers,body:JSON.stringify(body),signal:AbortSignal.timeout(18000)});
    if (!response.ok) throw Error("Shot Caddy could not save ("+response.status+"). Check your connection and profile.");
    return response.json();
  }
  const identity = await send("/api/auth/anonymous/ensure",existingPlayerId ?
    {existingPlayerId,recoveryCode:read("sc_recovery_code")} : {});
  const host = identity.playerId;
  if (!host || !identity.deviceCredential || (existingPlayerId && host !== existingPlayerId)) throw Error("Check your Shot Caddy profile.");
  if (!existingPlayerId && identity.recoveryCode) {
    localStorage.setItem("sc_recovery_code",identity.recoveryCode);
    localStorage.setItem("sc_player_id",host);
  }
  headers["x-sc-device-credential"] = identity.deviceCredential;
  const card = scorecard(round,host);
  let session = round.session;
  if (!session) {
    const created = await send("/api/sessions/create",{
      hostPlayerId:host, courseSlug:"split-happens-"+round.course.id.replace(/[^a-z0-9-]/gi,"-"),
      roundState:{...card,holes:[]}
    });
    if (!created.code) throw Error("Missing Shot Caddy round code.");
    session = {code:created.code,host};
    checkpoint(session);
  }
  const saved = await send("/api/sessions/"+encodeURIComponent(session.code)+"/update",
    {roundState:card,submittedByPlayerId:host},"PUT");
  if (saved.roundState?.holes?.length !== round.current) throw Error("Round save unconfirmed.");
  return session;
}

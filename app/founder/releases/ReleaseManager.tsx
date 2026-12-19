"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getPlayPointBrowserSupabaseClient } from "@/lib/play-point-core/play-point-browser-supabase";
import { RELEASE_SURFACES, RELEASE_STATUSES, mobileClientSupports, type GameRelease, type ReleaseStatus } from "@/lib/play-point-core/release-policy";

export function ReleaseManager({ authorized }: { authorized: boolean }) {
  const [policies, setPolicies] = useState<GameRelease[]>([]);
  const [selected, setSelected] = useState("quest-disc-golf");
  const [draft, setDraft] = useState<GameRelease | null>(null);
  const [audit, setAudit] = useState<Array<{revision:number;actor_id:string;changed_at:string}>>([]);
  const [testers, setTesters] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  async function headers() {
    const { data } = await getPlayPointBrowserSupabaseClient().auth.getSession();
    if (!data.session) throw new Error("Sign in as the founder to continue.");
    return { authorization: "Bearer " + data.session.access_token, "content-type": "application/json" };
  }
  async function load(id?: string) {
    const r = await fetch("/api/founder/releases" + (id ? "?gameId=" + encodeURIComponent(id) : ""), { headers: await headers(), cache: "no-store" });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    if (id) { setDraft(j.policy); setTesters(j.policy.testers.join(", ")); setAudit(j.audit ?? []); }
    else setPolicies(j.policies);
  }
  useEffect(() => { if (authorized) void load().catch(e => setMessage(e.message)); }, [authorized]);
  useEffect(() => { if (authorized && policies.length) { setDraft(null); void load(selected).catch(e => setMessage(e.message)); } }, [selected, authorized, policies.length]);
  async function signIn() {
    setBusy(true); setMessage("");
    try {
      const client = getPlayPointBrowserSupabaseClient();
      const { error } = await client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      const r = await fetch("/api/games/account/session", { method: "POST", headers: await headers(), cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Unable to verify your account.");
      if (!j.account?.founder) throw new Error("Founder access required.");
      setPassword("");
      location.reload();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Sign-in failed."); }
    finally { setBusy(false); }
  }
  async function save() {
    if (!draft) return;
    setBusy(true); setMessage("");
    try {
      const payload = { ...draft, testers: [...new Set(testers.split(/[\s,]+/).filter(Boolean))] };
      const r = await fetch("/api/founder/releases", { method: "PUT", headers: await headers(), body: JSON.stringify(payload) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      await load(selected); setMessage("Release settings saved.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Save failed."); }
    finally { setBusy(false); }
  }
  const accountUrl = "/account?returnTo=" + encodeURIComponent("/founder/releases");
  if (!authorized) return <form className="space-y-3" onSubmit={e => { e.preventDefault(); void signIn(); }}>
    <p>Sign in with your existing Play Amplified founder password. No email link is sent.</p>
    <label className="block">Email
      <input className="block rounded p-2 text-black" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
    </label>
    <label className="block">Password
      <input className="block rounded p-2 text-black" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
    </label>
    <button className="rounded bg-cyan-300 p-3 text-black" disabled={busy}>Sign in</button>
    <p role="status">{message}</p>
    <Link className="underline" href={accountUrl}>Use an email link instead</Link>
  </form>;
  return <section className="space-y-4">
    <p>Changes apply to new requests immediately. Public mobile updates still require an approved build.</p>
    <label>Game <select className="rounded p-2 text-black" value={selected} onChange={e => setSelected(e.target.value)}>
      {policies.map(p => <option key={p.gameId} value={p.gameId}>{p.gameId}</option>)}
    </select></label>
    {draft && draft.gameId === selected && <div className="space-y-4 rounded border border-white/20 p-4">
      {RELEASE_SURFACES.map(surface => <fieldset key={surface} className="space-y-2">
        <legend className="font-bold">{surface}</legend>
        <select className="rounded p-2 text-black" value={draft.surfaces[surface].status}
          onChange={e => setDraft({ ...draft, surfaces: { ...draft.surfaces, [surface]: { ...draft.surfaces[surface], status: e.target.value as ReleaseStatus } } })}>
          {RELEASE_STATUSES.map(status => <option key={status} disabled={!mobileClientSupports(draft.gameId, surface) && !["disabled","web-only"].includes(status)}>{status}</option>)}
        </select>
        <label className="ml-3">Minimum app version <input className="w-24 rounded p-2 text-black" value={draft.surfaces[surface].minVersion}
          onChange={e => setDraft({ ...draft, surfaces: { ...draft.surfaces, [surface]: { ...draft.surfaces[surface], minVersion: e.target.value } } })} /></label>
        {draft.surfaces[surface].status === "disabled" && <label className="block">
          <input type="checkbox" checked={draft.surfaces[surface].allowActive === true}
            onChange={e => setDraft({ ...draft, surfaces: { ...draft.surfaces, [surface]: { ...draft.surfaces[surface], allowActive: e.target.checked } } })} />
          {" "}Allow existing unfinished Shot Caddy sessions to continue
        </label>}
      </fieldset>)}
      <label className="block">Private and beta tester user IDs <textarea className="block w-full rounded p-2 text-black" value={testers} onChange={e => setTesters(e.target.value)} placeholder="Supabase user UUIDs, separated by commas" /></label>
      <button className="rounded bg-cyan-300 p-3 text-black" disabled={busy} onClick={() => void save()}>Save release settings</button>
      <h2 className="font-bold">Audit history</h2>
      {audit.length ? <ul>{audit.map(a => <li key={a.revision}>Revision {a.revision} · {a.changed_at} · {a.actor_id}</li>)}</ul> : <p>No recorded changes.</p>}
    </div>}
    <p role="status">{message}</p>
    {message && <Link className="underline" href={accountUrl}>Reconnect your Play Amplified account</Link>}
  </section>;
}

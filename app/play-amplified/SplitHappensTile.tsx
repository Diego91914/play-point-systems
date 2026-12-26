import Link from "next/link";
import { GuardedActionLink } from "./PlayAmplifiedGameHubCards";

export function SplitHappensTile({ library = false }: { library?: boolean }) {
  const Launch = library ? Link : GuardedActionLink;
  return (
    <Launch href="/games/split-happens" className={`flex ${library ? "min-h-56" : "aspect-square"} flex-col items-center justify-between overflow-hidden rounded-[22px] border border-lime-200/30 bg-[radial-gradient(circle_at_top_right,#176460,#0a212a_70%)] p-3 text-center text-white focus-visible:ring-2 focus-visible:ring-lime-200`}>
      <span className="text-[10px] font-black uppercase tracking-widest text-lime-200">2 players · Preview</span>
      <svg viewBox="0 0 144 68" aria-hidden="true" className="min-h-0 w-full max-w-52 flex-1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M72 4v60M45 13l17 29m-6-29 11 29m32-29L82 42m6-29L77 42M41 42h62l-6 12H47Z" />
        <path d="M42 10h60" stroke="#cefc60" strokeWidth="8" />
        <ellipse cx="48" cy="32" rx="21" ry="5" fill="#cefc60" stroke="#071319" transform="rotate(12 48 32)" />
        <ellipse cx="116" cy="23" rx="21" ry="5" fill="#ff9563" stroke="#071319" transform="rotate(-19 116 23)" />
      </svg>
      <span className="text-lg font-black italic leading-none tracking-tight sm:text-2xl">Split <span className="text-lime-200">Happens</span></span>
      <span className="mt-2 text-xs font-bold">Play now →</span>
    </Launch>
  );
}

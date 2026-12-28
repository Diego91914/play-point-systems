"use client";

import { useState, type ReactNode } from "react";

type ShelfItem = { id: string; name: string; category: string; card: ReactNode };

function normalize(text: string) {
  return text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export function LibraryShelf({ items }: { items: ShelfItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = Array.from(new Set(items.map(item => item.category)));
  const words = normalize(query).split(" ");
  const results = items.filter(item =>
    (!category || item.category === category) &&
    words.every(word => normalize(item.name).includes(word))
  );
  const filtered = Boolean(query || category);

  return (
    <>
      {items.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input type="search" aria-label="Search my games" placeholder="Search my games"
            className="min-h-11 min-w-0 flex-[2_1_10rem] rounded-xl border border-white/20 bg-black/30 px-3 text-base text-white placeholder:text-white/65 focus-visible:outline-amber-300"
            value={query} onChange={event => setQuery(event.target.value)} />
          {categories.length > 1 && (
            <select aria-label="Game category" value={category} onChange={event => setCategory(event.target.value)}
              className="min-h-11 min-w-0 max-w-full flex-[1_1_8rem] rounded-xl border border-white/20 bg-[#121723] px-2 text-sm font-bold text-white focus-visible:outline-amber-300">
              <option value="">All games</option>
              {categories.map(name => <option key={name}>{name}</option>)}
            </select>
          )}
        </div>
      )}
      <div role="status" className={filtered ? "mb-3 flex items-center justify-between gap-2 text-sm text-white/80" : "sr-only"}>
        {results.length ? `${results.length} of ${items.length} games` : "No matching games"}
        {filtered && <button type="button" onClick={() => { setQuery(""); setCategory(""); }}
          className="min-h-11 px-2 font-bold text-amber-200 underline underline-offset-4">Clear filters</button>}
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {results.map(item => <div className="grid min-w-0" key={item.id}>{item.card}</div>)}
      </div>
    </>
  );
}

import { useState } from "react";
import { ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import type { GameEntry, GameStatus, GroundedSource } from "../types/kairo";
import { createId } from "../lib/storage";

interface GamingModuleProps {
  games: GameEntry[];
  onAddGame: (game: GameEntry) => void;
  onUpdateGame: (game: GameEntry) => void;
  onDeleteGame: (id: string) => void;
}

const STATUSES: Array<"All" | GameStatus> = [
  "All",
  "Playing",
  "Backlog",
  "Completed",
  "Wishlist",
];

export function GamingModule({
  games,
  onAddGame,
  onUpdateGame,
  onDeleteGame,
}: GamingModuleProps) {
  const [filter, setFilter] = useState<"All" | GameStatus>("All");
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("PC");
  const [status, setStatus] = useState<GameStatus>("Playing");
  const [genre, setGenre] = useState("Action RPG");
  const [hoursPlayed, setHoursPlayed] = useState("0");
  const [notes, setNotes] = useState("");

  const [intelQuery, setIntelQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [intelError, setIntelError] = useState<string | null>(null);
  const [intelResult, setIntelResult] = useState<{
    query: string;
    summary: string;
    sources: GroundedSource[];
  } | null>(null);

  const filtered = games.filter((g) => filter === "All" || g.status === filter);
  const totalHours = games.reduce((sum, g) => sum + (Number(g.hoursPlayed) || 0), 0);

  const handleAdd = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return;
    onAddGame({
      id: createId("game"),
      title: title.trim(),
      platform: platform.trim() || "PC",
      status,
      genre: genre.trim() || "Action",
      hoursPlayed: Math.max(0, Number(hoursPlayed) || 0),
      rating: 0,
      notes: notes.trim(),
    });
    setTitle("");
    setHoursPlayed("0");
    setNotes("");
    setShowAdd(false);
  };

  const runIntelSearch = async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setIntelQuery(q);
    setSearching(true);
    setIntelError(null);
    try {
      const res = await fetch("/api/kairo/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, focus: "gaming" }),
      });
      const data = (await res.json()) as {
        summary?: string;
        sources?: GroundedSource[];
        error?: string;
      };
      if (!res.ok) {
        setIntelError(data.error || "Gaming search failed.");
      } else {
        setIntelResult({
          query: q,
          summary: data.summary || "No gaming intel returned.",
          sources: data.sources || [],
        });
      }
    } catch {
      setIntelError("Could not reach KAiro gaming intel service.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
            Gaming Hub
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {games.length} titles tracked ·{" "}
            <span className="font-mono tabular-nums">{totalHours}</span> total hours logged
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Game
        </button>
      </div>

      {/* Live Gaming Intel via Google Search Grounding */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Live Gaming Search
          </h2>
          <span className="text-xs text-slate-400">Powered by Gemini + Google Search</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runIntelSearch(intelQuery);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={intelQuery}
              onChange={(e) => setIntelQuery(e.target.value)}
              placeholder="Search patch notes, release dates, builds, or esports news…"
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#030814] border border-sky-400/20 focus:border-sky-400/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !intelQuery.trim()}
            className="h-10 px-4 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {searching ? "Looking up…" : "Get Briefing"}
          </button>
        </form>

        {intelError && <p className="mt-3 text-xs text-rose-300">{intelError}</p>}
        {intelResult && (
          <div className="mt-4 pt-4 border-t border-sky-400/12">
            <p className="text-xs text-sky-300 mb-1">{intelResult.query}</p>
            <p className="text-sm text-slate-200 leading-relaxed">{intelResult.summary}</p>
            {intelResult.sources.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-3">
                {intelResult.sources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-200 underline underline-offset-2"
                  >
                    {src.title || "Source"}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-sky-400/25 bg-[#071126] p-5 space-y-4"
        >
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Add Game to Library
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <label className="md:col-span-2 text-xs text-slate-300 space-y-1">
              <span>Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Hollow Knight: Silksong"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Platform</span>
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="PC / PS5"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GameStatus)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {STATUSES.filter((s) => s !== "All").map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Hours</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={hoursPlayed}
                onChange={(e) => setHoursPlayed(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>Genre</span>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Notes / build progress</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Boss progress, co-op squad, or backlog note"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-2 text-xs text-slate-400 hover:text-white border border-slate-700 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-md cursor-pointer"
            >
              Save Game
            </button>
          </div>
        </form>
      )}

      {/* Status Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === s
                ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Games Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((game) => (
          <article
            key={game.id}
            className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-[var(--font-display)] text-base font-semibold text-slate-100">
                    {game.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {game.platform} · {game.genre} ·{" "}
                    <span className="font-mono tabular-nums text-slate-300">
                      {game.hoursPlayed}h
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteGame(game.id)}
                  className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  aria-label={`Remove ${game.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {game.notes && (
                <p className="mt-3 text-xs text-slate-300 leading-relaxed">{game.notes}</p>
              )}
            </div>

            <div className="pt-3 border-t border-sky-400/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={game.status}
                  onChange={(e) =>
                    onUpdateGame({ ...game, status: e.target.value as GameStatus })
                  }
                  aria-label={`Status for ${game.title}`}
                  className="h-8 px-2 text-xs rounded-md bg-[#030814] border border-sky-400/25 text-sky-200 cursor-pointer"
                >
                  {STATUSES.filter((s) => s !== "All").map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGame({ ...game, hoursPlayed: Number(game.hoursPlayed) + 1 })
                  }
                  className="h-8 px-2.5 text-xs font-mono text-slate-300 hover:text-sky-200 border border-sky-400/15 rounded-md cursor-pointer"
                >
                  +1h
                </button>
              </div>

              <button
                type="button"
                onClick={() => runIntelSearch(`Latest patch notes and updates for ${game.title}`)}
                className="text-xs text-sky-400 hover:text-sky-200 whitespace-nowrap cursor-pointer"
              >
                Check updates
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

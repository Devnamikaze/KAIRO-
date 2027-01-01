import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  ContentFormat,
  ContentItem,
  ContentPlatform,
  ContentStatus,
} from "../types/kairo";
import { createId } from "../lib/storage";

interface CreatorModuleProps {
  items: ContentItem[];
  onAddItem: (item: ContentItem) => void;
  onUpdateItem: (item: ContentItem) => void;
  onDeleteItem: (id: string) => void;
  onAskKairo: (prompt: string) => void;
}

const PLATFORMS: Array<"All" | ContentPlatform> = [
  "All",
  "Twitch",
  "YouTube",
  "TikTok",
  "X",
  "Newsletter",
];
const FORMATS: ContentFormat[] = ["Livestream", "Long-form", "Short", "Clip", "Post"];
const STATUSES: ContentStatus[] = ["Idea", "Scripting", "Scheduled", "Live", "Published"];

export function CreatorModule({
  items,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAskKairo,
}: CreatorModuleProps) {
  const [platformFilter, setPlatformFilter] = useState<"All" | ContentPlatform>("All");
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ContentPlatform>("Twitch");
  const [format, setFormat] = useState<ContentFormat>("Livestream");
  const [status, setStatus] = useState<ContentStatus>("Idea");
  const [scheduledFor, setScheduledFor] = useState(() => new Date().toISOString().slice(0, 10));
  const [hook, setHook] = useState("");
  const [notes, setNotes] = useState("");

  const filtered = [...items]
    .sort((a, b) => (a.scheduledFor > b.scheduledFor ? 1 : -1))
    .filter((i) => platformFilter === "All" || i.platform === platformFilter);

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return;
    onAddItem({
      id: createId("cnt"),
      title: title.trim(),
      platform,
      format,
      status,
      scheduledFor,
      hook: hook.trim(),
      notes: notes.trim(),
    });
    setTitle("");
    setHook("");
    setNotes("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
            Streaming &amp; Content Creation
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {items.filter((i) => i.status === "Scheduled").length} scheduled ·{" "}
            {items.filter((i) => i.status === "Scripting").length} in scripting ·{" "}
            {items.filter((i) => i.status === "Published").length} published
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onAskKairo(
                "Brainstorm three punchy stream titles and short-form clip hooks that combine my running, grad school, and gaming niche."
              )
            }
            className="px-3.5 py-2 text-xs font-medium text-sky-200 bg-sky-500/12 hover:bg-sky-500/20 border border-sky-400/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Brainstorm with KAiro
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Content
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-sky-400/25 bg-[#071126] p-5 space-y-4"
        >
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Add Stream or Content Item
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className="md:col-span-2 text-xs text-slate-300 space-y-1">
              <span>Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Late-night ranked climb & Q&A"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Platform</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {PLATFORMS.filter((p) => p !== "All").map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ContentFormat)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Scheduled date</span>
              <input
                type="date"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Hook / angle</span>
              <input
                type="text"
                value={hook}
                onChange={(e) => setHook(e.target.value)}
                placeholder="Opening 5-second hook"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
          </div>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Production notes</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Scenes, thumbnails, or edit checklist"
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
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
              Save Item
            </button>
          </div>
        </form>
      )}

      {/* Platform Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {PLATFORMS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPlatformFilter(p)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              platformFilter === p
                ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Pipeline Table */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sky-400/12 text-[11px] font-mono text-slate-400">
                <th className="py-3 px-5 font-medium">Title &amp; Hook</th>
                <th className="py-3 px-4 font-medium">Platform</th>
                <th className="py-3 px-4 font-medium">Format</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/8 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    No content items match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-sky-500/5 transition-colors align-top">
                    <td className="py-3.5 px-5 min-w-[240px]">
                      <p className="text-sm font-medium text-slate-100">{item.title}</p>
                      {item.hook && (
                        <p className="mt-0.5 text-xs text-slate-400">{item.hook}</p>
                      )}
                      {item.notes && (
                        <p className="mt-0.5 text-[11px] text-slate-500">{item.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-200 whitespace-nowrap">
                      {item.platform}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {item.format}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                      {item.scheduledFor}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          onUpdateItem({ ...item, status: e.target.value as ContentStatus })
                        }
                        aria-label={`Stage for ${item.title}`}
                        className="h-8 px-2 text-xs rounded-md bg-[#030814] border border-sky-400/25 text-sky-200 cursor-pointer"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

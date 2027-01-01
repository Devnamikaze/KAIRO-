import { useRef, useState } from "react";
import { Download, Pin, Plus, Trash2, Upload, Volume2 } from "lucide-react";
import type {
  KairoState,
  MemoryCategory,
  MemoryItem,
  UserProfile,
  VoiceName,
} from "../types/kairo";
import { createId } from "../lib/storage";

interface ProfileMemoryModuleProps {
  state: KairoState;
  locationStatus: "detecting" | "ready" | "unavailable";
  locationLabel: string | null;
  onRefreshLocation: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onAddMemory: (mem: MemoryItem) => void;
  onTogglePinMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  onImportState: (next: KairoState) => void;
  onClearChat: () => void;
  onResetAll: () => void;
  onTestVoice: (voice: VoiceName) => void;
}

const MEMORY_CATEGORIES: Array<"All" | MemoryCategory> = [
  "All",
  "fact",
  "preference",
  "goal",
  "fitness",
  "academic",
  "creator",
  "gaming",
];

export function ProfileMemoryModule({
  state,
  locationStatus,
  locationLabel,
  onRefreshLocation,
  onUpdateProfile,
  onAddMemory,
  onTogglePinMemory,
  onDeleteMemory,
  onImportState,
  onClearChat,
  onResetAll,
  onTestVoice,
}: ProfileMemoryModuleProps) {
  const [profileDraft, setProfileDraft] = useState<UserProfile>(state.profile);
  const [savedNotice, setSavedNotice] = useState(false);

  const [memFilter, setMemFilter] = useState<"All" | MemoryCategory>("All");
  const [memContent, setMemContent] = useState("");
  const [memCategory, setMemCategory] = useState<MemoryCategory>("preference");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const filteredMemories = [...state.memories]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .filter((m) => memFilter === "All" || m.category === memFilter);

  const handleSaveProfile = (ev: React.FormEvent) => {
    ev.preventDefault();
    onUpdateProfile({
      ...profileDraft,
      name: "My Lord",
      preferredAddress: "My Lord",
      location:
        locationStatus === "ready" && locationLabel ? locationLabel : "Location unavailable",
      hologramPhotoDataUrl: state.profile.hologramPhotoDataUrl,
      hologramIntensity: state.profile.hologramIntensity,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleAddMemory = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!memContent.trim()) return;
    onAddMemory({
      id: createId("mem"),
      category: memCategory,
      content: memContent.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      pinned: true,
    });
    setMemContent("");
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kairo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as KairoState;
        if (!parsed.profile || !Array.isArray(parsed.memories)) {
          setImportStatus("Invalid backup file format.");
          return;
        }
        const safePhoto =
          typeof parsed.profile.hologramPhotoDataUrl === "string" &&
          parsed.profile.hologramPhotoDataUrl.startsWith("data:image/")
            ? parsed.profile.hologramPhotoDataUrl
            : null;
        const sanitized: KairoState = {
          ...parsed,
          profile: { ...parsed.profile, hologramPhotoDataUrl: safePhoto },
        };
        onImportState(sanitized);
        setProfileDraft(sanitized.profile);
        setImportStatus("Backup restored successfully.");
      } catch {
        setImportStatus("Could not parse that JSON backup.");
      }
    };
    reader.readAsText(file);
    ev.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
          Profile, Memory &amp; Service Costs
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          KAiro reads your profile and saved memories before every reply. Data is stored locally in this browser.
        </p>
      </div>

      {/* Personal Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Personal Profile
          </h2>
          {savedNotice && <span className="text-xs text-sky-300">Profile saved</span>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="text-xs text-slate-300 space-y-1">
            <span>Form of address (fixed)</span>
            <div className="h-9 px-3 rounded-md bg-[#030814]/80 border border-sky-400/20 flex items-center text-sm text-sky-200 font-medium">
              My Lord
            </div>
          </div>
          <div className="text-xs text-slate-300 space-y-1">
            <span>Detected current location</span>
            <div className="h-9 px-3 rounded-md bg-[#030814]/80 border border-sky-400/20 flex items-center justify-between gap-2 text-sm text-slate-100">
              <span className="truncate">
                {locationStatus === "ready" && locationLabel
                  ? locationLabel
                  : locationStatus === "detecting"
                    ? "Detecting…"
                    : "Location unavailable"}
              </span>
              <button
                type="button"
                onClick={onRefreshLocation}
                disabled={locationStatus === "detecting"}
                className="text-xs text-sky-400 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer disabled:text-slate-500"
              >
                {locationStatus === "unavailable" ? "Retry" : "Refresh"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="text-xs text-slate-300 space-y-1">
            <span>Fitness goal</span>
            <input
              type="text"
              value={profileDraft.fitnessGoal}
              onChange={(e) => setProfileDraft({ ...profileDraft, fitnessGoal: e.target.value })}
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-300 space-y-1">
            <span>Graduate school focus</span>
            <input
              type="text"
              value={profileDraft.gradFocus}
              onChange={(e) => setProfileDraft({ ...profileDraft, gradFocus: e.target.value })}
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
          <label className="text-xs text-slate-300 space-y-1">
            <span>Streaming / creator focus</span>
            <input
              type="text"
              value={profileDraft.creatorChannel}
              onChange={(e) =>
                setProfileDraft({ ...profileDraft, creatorChannel: e.target.value })
              }
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex-1 text-xs text-slate-300 space-y-1">
              <span>KAiro natural female voice</span>
              <select
                value={profileDraft.voiceName}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, voiceName: e.target.value as VoiceName })
                }
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                <option value="Kore">Kore (Poised &amp; clear)</option>
                <option value="Zephyr">Zephyr (Warm &amp; airy)</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => onTestVoice(profileDraft.voiceName)}
              className="h-9 px-3 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Test Voice
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-5 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={profileDraft.autoSpeak}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, autoSpeak: e.target.checked })
                }
                className="accent-sky-400"
              />
              Auto-speak replies
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={profileDraft.useWebSearch}
                onChange={(e) =>
                  setProfileDraft({ ...profileDraft, useWebSearch: e.target.checked })
                }
                className="accent-sky-400"
              />
              Default Google Search grounding
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-md cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Memory Bank */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Conversational Memory Bank ({state.memories.length})
          </h2>
          <div className="flex items-center gap-1 overflow-x-auto">
            {MEMORY_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setMemFilter(c)}
                className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap cursor-pointer ${
                  memFilter === c
                    ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddMemory} className="flex flex-col sm:flex-row gap-2">
          <select
            value={memCategory}
            onChange={(e) => setMemCategory(e.target.value as MemoryCategory)}
            className="h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-xs text-slate-100 sm:w-32"
          >
            {MEMORY_CATEGORIES.filter((c) => c !== "All").map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={memContent}
            onChange={(e) => setMemContent(e.target.value)}
            placeholder="Add a lasting fact or preference KAiro should always remember…"
            className="flex-1 h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={!memContent.trim()}
            className="h-9 px-3.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Remember
          </button>
        </form>

        <ul className="divide-y divide-sky-400/10">
          {filteredMemories.map((mem) => (
            <li key={mem.id} className="py-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-200">{mem.content}</p>
                <p className="mt-0.5 text-[11px] font-mono text-slate-400">
                  {mem.category} · {mem.createdAt}
                  {mem.pinned ? " · Pinned" : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onTogglePinMemory(mem.id)}
                  className={`p-1.5 cursor-pointer ${
                    mem.pinned ? "text-sky-300" : "text-slate-600 hover:text-slate-300"
                  }`}
                  aria-label="Pin memory"
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(mem.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                  aria-label="Delete memory"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Free vs Paid Transparency */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
        <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100 mb-3">
          Free vs. Paid Services Breakdown
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-sky-400/12 font-mono text-slate-400">
                <th className="py-2 pr-4 font-medium">Capability</th>
                <th className="py-2 pr-4 font-medium">Tier</th>
                <th className="py-2 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/8 text-slate-300">
              <tr>
                <td className="py-2.5 pr-4 text-slate-100">Core chat &amp; memory tools</td>
                <td className="py-2.5 pr-4 text-sky-300">Free tier available</td>
                <td className="py-2.5 text-slate-400">Uses Gemini Helium on your server API key; rate limits apply.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-100">Natural female voice (TTS)</td>
                <td className="py-2.5 pr-4 text-sky-300">Free tier / fallback</td>
                <td className="py-2.5 text-slate-400">Uses Gemini Flash Lite TTS with automatic free browser speech fallback.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-100">Voice input &amp; hologram</td>
                <td className="py-2.5 pr-4 text-sky-300">Free (in browser)</td>
                <td className="py-2.5 text-slate-400">Uses Web Speech API and local photo styling; cloud transcription fallback uses your Gemini key.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-100">Google Search web grounding</td>
                <td className="py-2.5 pr-4 text-amber-300">Paid / quota limited</td>
                <td className="py-2.5 text-slate-400">Includes limited free daily quota; sustained live search volume requires a billing-enabled Gemini API key.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-100">Cloud cross-device sync</td>
                <td className="py-2.5 pr-4 text-amber-300">Optional upgrade</td>
                <td className="py-2.5 text-slate-400">Currently saved free in browser storage with JSON backup; syncing across devices requires enabling Firebase/cloud database (free Spark tier available, paid at scale).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Backup & Reset Controls */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Local Backup &amp; Reset
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Download a JSON copy of your profile, memories, runs, apps, streams, games, and tasks.
          </p>
          {importStatus && <p className="text-xs text-sky-300 mt-1">{importStatus}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-sky-200 bg-sky-500/12 hover:bg-sky-500/20 border border-sky-400/25 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-slate-200 bg-slate-800/70 hover:bg-slate-800 border border-sky-400/15 rounded-md cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={onClearChat}
            className="px-3 py-2 text-xs text-slate-300 hover:text-white border border-slate-700 rounded-md cursor-pointer"
          >
            Clear Chat
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="px-3 py-2 text-xs text-rose-300 hover:text-rose-200 border border-rose-400/25 rounded-md cursor-pointer"
          >
            Reset Workspace
          </button>
        </div>
      </section>
    </div>
  );
}

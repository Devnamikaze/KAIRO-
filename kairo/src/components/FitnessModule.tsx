import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { FitnessTargets, RunActivity, RunEntry } from "../types/kairo";
import { createId } from "../lib/storage";

interface FitnessModuleProps {
  runs: RunEntry[];
  targets: FitnessTargets;
  onAddRun: (entry: RunEntry) => void;
  onDeleteRun: (id: string) => void;
  onUpdateTargets: (targets: FitnessTargets) => void;
  onAskKairo: (prompt: string) => void;
}

const ACTIVITIES: Array<"All" | RunActivity> = [
  "All",
  "Run",
  "Track",
  "Long Run",
  "Recovery",
  "Strength",
  "Mobility",
];

function formatPace(distanceKm: number, durationMin: number): string {
  if (!distanceKm || distanceKm <= 0) return "—";
  const secPerKm = (durationMin * 60) / distanceKm;
  const mins = Math.floor(secPerKm / 60);
  const secs = Math.round(secPerKm % 60);
  return `${mins}:${String(secs).padStart(2, "0")} /km`;
}

export function FitnessModule({
  runs,
  targets,
  onAddRun,
  onDeleteRun,
  onUpdateTargets,
  onAskKairo,
}: FitnessModuleProps) {
  const [filter, setFilter] = useState<"All" | RunActivity>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activity, setActivity] = useState<RunActivity>("Run");
  const [distanceKm, setDistanceKm] = useState("6.0");
  const [durationMin, setDurationMin] = useState("32");
  const [avgHr, setAvgHr] = useState("");
  const [notes, setNotes] = useState("");

  const [goalDraft, setGoalDraft] = useState(targets);

  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const weeklyRuns = runs.filter((r) => r.date >= weekAgo);
  const weeklyKm = weeklyRuns.reduce((s, r) => s + r.distanceKm, 0);
  const weeklyMin = weeklyRuns.reduce((s, r) => s + r.durationMin, 0);
  const totalKm = runs.reduce((s, r) => s + r.distanceKm, 0);
  const progressPct = Math.min(100, Math.round((weeklyKm / Math.max(1, targets.weeklyKmGoal)) * 100));

  const daysToRace = Math.ceil(
    (new Date(targets.raceDate + "T00:00:00").getTime() - Date.now()) / 86400000
  );

  const sortedRuns = [...runs]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .filter((r) => filter === "All" || r.activity === filter);

  const chartRuns = [...runs]
    .filter((r) => r.distanceKm > 0)
    .sort((a, b) => (a.date > b.date ? 1 : -1))
    .slice(-8);
  const maxKm = Math.max(5, ...chartRuns.map((r) => r.distanceKm));

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const dist = Math.max(0, Number(distanceKm) || 0);
    const dur = Math.max(1, Number(durationMin) || 30);
    onAddRun({
      id: createId("run"),
      date,
      activity,
      distanceKm: dist,
      durationMin: dur,
      avgHeartRate: avgHr ? Number(avgHr) : undefined,
      notes: notes.trim(),
    });
    setNotes("");
    setAvgHr("");
    setShowAdd(false);
  };

  const handleSaveTargets = (ev: React.FormEvent) => {
    ev.preventDefault();
    onUpdateTargets({
      ...goalDraft,
      weeklyKmGoal: Math.max(1, Number(goalDraft.weeklyKmGoal) || 30),
    });
    setEditingGoal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
            Fitness &amp; Running
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {targets.raceName} · {daysToRace > 0 ? `${daysToRace} days remaining` : "Race day reached"} · Target {targets.targetPaceLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onAskKairo(
                `Review my recent running log (${weeklyKm.toFixed(1)} km this week toward my ${targets.weeklyKmGoal} km goal for ${targets.raceName}) and suggest my next two workouts.`
              )
            }
            className="px-3.5 py-2 text-xs font-medium text-sky-200 bg-sky-500/12 hover:bg-sky-500/20 border border-sky-400/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ask KAiro for Plan
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Session
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
          <p className="text-xs text-slate-400">7-day distance</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-100">
            {weeklyKm.toFixed(1)}
            <span className="ml-1.5 text-xs font-normal text-slate-400">km</span>
          </p>
          <div className="mt-3 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
          <p className="text-xs text-slate-400">Weekly goal</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-100">
            {progressPct}
            <span className="ml-1 text-xs font-normal text-slate-400">%</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setGoalDraft(targets);
              setEditingGoal((v) => !v);
            }}
            className="mt-2 text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            Edit target ({targets.weeklyKmGoal} km)
          </button>
        </div>
        <div className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
          <p className="text-xs text-slate-400">7-day active time</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-100">
            {weeklyMin}
            <span className="ml-1.5 text-xs font-normal text-slate-400">min</span>
          </p>
          <p className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            {weeklyRuns.length} sessions
          </p>
        </div>
        <div className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
          <p className="text-xs text-slate-400">Logged all-time</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-100">
            {totalKm.toFixed(1)}
            <span className="ml-1.5 text-xs font-normal text-slate-400">km</span>
          </p>
          <p className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            {runs.length} total entries
          </p>
        </div>
      </div>

      {/* Edit goal form */}
      {editingGoal && (
        <form
          onSubmit={handleSaveTargets}
          className="rounded-xl border border-sky-400/25 bg-[#071126] p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
        >
          <label className="text-xs text-slate-300 space-y-1.5">
            <span>Race name</span>
            <input
              type="text"
              value={goalDraft.raceName}
              onChange={(e) => setGoalDraft({ ...goalDraft, raceName: e.target.value })}
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-300 space-y-1.5">
            <span>Race date</span>
            <input
              type="date"
              value={goalDraft.raceDate}
              onChange={(e) => setGoalDraft({ ...goalDraft, raceDate: e.target.value })}
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-300 space-y-1.5">
            <span>Weekly km goal</span>
            <input
              type="number"
              min={1}
              max={250}
              value={goalDraft.weeklyKmGoal}
              onChange={(e) =>
                setGoalDraft({ ...goalDraft, weeklyKmGoal: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-md cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingGoal(false)}
              className="px-3 py-2 text-xs text-slate-400 hover:text-white border border-slate-700 rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Log session form */}
      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-sky-400/25 bg-[#071126] p-5 space-y-4"
        >
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Log Run or Workout
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Activity</span>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value as RunActivity)}
                className="w-full h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {ACTIVITIES.filter((a) => a !== "All").map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Distance (km)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Duration (min)</span>
              <input
                type="number"
                min="1"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                required
                className="w-full h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Avg HR (optional)</span>
              <input
                type="number"
                min="40"
                max="220"
                placeholder="152"
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
              />
            </label>
          </div>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Notes</span>
            <input
              type="text"
              placeholder="How did pacing, breathing, or legs feel?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              Save Session
            </button>
          </div>
        </form>
      )}

      {/* Distance Chart */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Recent Distance Progression
          </h2>
          <span className="text-xs text-slate-400 font-mono">km per run</span>
        </div>
        {chartRuns.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            Log a run to visualize your distance progression.
          </p>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 items-end h-36 pt-4">
            {chartRuns.map((run) => {
              const heightPct = Math.max(10, Math.round((run.distanceKm / maxKm) * 100));
              return (
                <div key={run.id} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[11px] font-mono tabular-nums text-sky-300">
                    {run.distanceKm.toFixed(1)}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-sm bg-gradient-to-t from-sky-600/60 to-sky-400/90 border-t border-sky-200/70 transition-all duration-300"
                      style={{ height: `${heightPct}%` }}
                      title={`${run.date}: ${run.activity} · ${run.distanceKm} km`}
                    />
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    {run.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Filter & Activity Log Table */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 overflow-hidden">
        <div className="px-5 py-4 border-b border-sky-400/12 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Session History
          </h2>
          <div className="flex items-center gap-1 overflow-x-auto">
            {ACTIVITIES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setFilter(a)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === a
                    ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sky-400/10 text-[11px] font-mono text-slate-400">
                <th className="py-3 px-5 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Activity</th>
                <th className="py-3 px-4 font-medium text-right">Distance</th>
                <th className="py-3 px-4 font-medium text-right">Time</th>
                <th className="py-3 px-4 font-medium text-right">Pace</th>
                <th className="py-3 px-4 font-medium text-right">HR</th>
                <th className="py-3 px-4 font-medium">Notes</th>
                <th className="py-3 px-4 font-medium w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/8 text-sm">
              {sortedRuns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    No matching sessions found.
                  </td>
                </tr>
              ) : (
                sortedRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-sky-500/5 transition-colors">
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                      {run.date}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-100 whitespace-nowrap">
                      {run.activity}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-100 whitespace-nowrap">
                      {run.distanceKm > 0 ? `${run.distanceKm.toFixed(1)} km` : "—"}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-300 whitespace-nowrap">
                      {run.durationMin} min
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-sky-300 whitespace-nowrap">
                      {formatPace(run.distanceKm, run.durationMin)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-right text-slate-400 whitespace-nowrap">
                      {run.avgHeartRate ? `${run.avgHeartRate} bpm` : "—"}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-400 max-w-xs truncate">
                      {run.notes || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRun(run.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        aria-label={`Delete run from ${run.date}`}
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

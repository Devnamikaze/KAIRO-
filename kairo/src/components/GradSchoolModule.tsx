import { useState } from "react";
import { CheckSquare, ExternalLink, Plus, Search, Square, Trash2 } from "lucide-react";
import type { GradApp, GradDegree, GradStatus, GroundedSource } from "../types/kairo";
import { createId } from "../lib/storage";

interface GradSchoolModuleProps {
  apps: GradApp[];
  onAddApp: (app: GradApp) => void;
  onUpdateApp: (app: GradApp) => void;
  onDeleteApp: (id: string) => void;
}

const STAGES: Array<"All" | GradStatus> = [
  "All",
  "Researching",
  "Drafting",
  "LOR Pending",
  "Submitted",
  "Interview",
  "Admitted",
];

const DEGREES: GradDegree[] = ["MS", "PhD", "MEng", "MFA"];

function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr + "T00:00:00").getTime() - Date.now()) / 86400000);
}

export function GradSchoolModule({
  apps,
  onAddApp,
  onUpdateApp,
  onDeleteApp,
}: GradSchoolModuleProps) {
  const [stageFilter, setStageFilter] = useState<"All" | GradStatus>("All");
  const [showAdd, setShowAdd] = useState(false);

  const [university, setUniversity] = useState("");
  const [program, setProgram] = useState("");
  const [degree, setDegree] = useState<GradDegree>("MS");
  const [deadline, setDeadline] = useState(() => new Date().toISOString().slice(0, 10));
  const [feeUsd, setFeeUsd] = useState("75");
  const [facultyLead, setFacultyLead] = useState("");
  const [notes, setNotes] = useState("");

  const [researchQuery, setResearchQuery] = useState("");
  const [researching, setResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<{
    summary: string;
    sources: GroundedSource[];
  } | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);

  const filtered = [...apps]
    .sort((a, b) => (a.deadline > b.deadline ? 1 : -1))
    .filter((a) => stageFilter === "All" || a.status === stageFilter);

  const nextDeadlineApp = [...apps]
    .filter((a) => a.status !== "Submitted" && a.status !== "Admitted")
    .sort((a, b) => (a.deadline > b.deadline ? 1 : -1))[0];

  const handleAdd = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!university.trim() || !program.trim()) return;
    onAddApp({
      id: createId("grad"),
      university: university.trim(),
      program: program.trim(),
      degree,
      deadline,
      status: "Researching",
      feeUsd: Math.max(0, Number(feeUsd) || 0),
      greRequired: false,
      facultyLead: facultyLead.trim(),
      notes: notes.trim(),
      checklist: [
        { label: "Statement of Purpose", done: false },
        { label: "CV / Resume", done: false },
        { label: "Unofficial Transcripts", done: false },
        { label: "3 Recommendation Letters", done: false },
        { label: "Application Fee & Portal", done: false },
      ],
    });
    setUniversity("");
    setProgram("");
    setFacultyLead("");
    setNotes("");
    setShowAdd(false);
  };

  const handleResearch = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!researchQuery.trim()) return;
    setResearching(true);
    setResearchError(null);
    try {
      const res = await fetch("/api/kairo/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: researchQuery.trim(), focus: "grad" }),
      });
      const data = (await res.json()) as {
        summary?: string;
        sources?: GroundedSource[];
        error?: string;
      };
      if (!res.ok) {
        setResearchError(data.error || "Research request failed.");
      } else {
        setResearchResult({
          summary: data.summary || "No details returned.",
          sources: data.sources || [],
        });
      }
    } catch {
      setResearchError("Could not reach KAiro research service.");
    } finally {
      setResearching(false);
    }
  };

  const toggleChecklist = (app: GradApp, idx: number) => {
    const nextChecklist = app.checklist.map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    onUpdateApp({ ...app, checklist: nextChecklist });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
            Graduate School Applications
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {apps.length} programs tracked
            {nextDeadlineApp ? (
              <>
                <span className="mx-2 text-slate-600">·</span>
                Next deadline: {nextDeadlineApp.university} ({daysUntil(nextDeadlineApp.deadline)} days)
              </>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Program
        </button>
      </div>

      {/* Live Google Search Research Box */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
        <form onSubmit={handleResearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              placeholder="Research deadlines, GRE policies, or labs (e.g. MIT EECS PhD deadline 2027)"
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#030814] border border-sky-400/20 focus:border-sky-400/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={researching || !researchQuery.trim()}
            className="h-10 px-4 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {researching ? "Searching…" : "Search Web"}
          </button>
        </form>
        {researchError && <p className="mt-3 text-xs text-rose-300">{researchError}</p>}
        {researchResult && (
          <div className="mt-4 pt-4 border-t border-sky-400/12">
            <p className="text-sm text-slate-200 leading-relaxed">{researchResult.summary}</p>
            {researchResult.sources.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-3">
                {researchResult.sources.map((src, i) => (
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

      {/* Add Application Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-sky-400/25 bg-[#071126] p-5 space-y-4"
        >
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
            Add Graduate Program
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>University</span>
              <input
                type="text"
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="Stanford University"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Program</span>
              <input
                type="text"
                required
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                placeholder="Computer Science"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Degree</span>
              <select
                value={degree}
                onChange={(e) => setDegree(e.target.value as GradDegree)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              >
                {DEGREES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Deadline</span>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>Lab / Faculty interest</span>
              <input
                type="text"
                value={facultyLead}
                onChange={(e) => setFacultyLead(e.target.value)}
                placeholder="AI Systems Lab"
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Application fee (USD)</span>
              <input
                type="number"
                min="0"
                value={feeUsd}
                onChange={(e) => setFeeUsd(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#030814] border border-sky-400/20 text-sm text-slate-100 font-mono"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Notes</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Fee waiver info or funding notes"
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
              Save Program
            </button>
          </div>
        </form>
      )}

      {/* Stage Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STAGES.map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() => setStageFilter(stage)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stageFilter === stage
                ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            }`}
          >
            {stage}
          </button>
        ))}
      </div>

      {/* Applications Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-sky-400/15 bg-[#071126]/60 p-10 text-center text-sm text-slate-400">
          No applications in this stage yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((app) => {
            const doneCount = app.checklist.filter((c) => c.done).length;
            const dLeft = daysUntil(app.deadline);
            return (
              <article
                key={app.id}
                className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-[var(--font-display)] text-base font-semibold text-slate-100">
                        {app.university}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {app.degree} {app.program}
                        <span className="mx-2 text-slate-600">·</span>
                        Due <span className="font-mono tabular-nums text-slate-300">{app.deadline}</span>
                        <span className="mx-2 text-slate-600">·</span>
                        <span className={dLeft <= 14 ? "text-amber-300 font-mono tabular-nums" : "font-mono tabular-nums"}>
                          {dLeft >= 0 ? `${dLeft}d left` : "Past due"}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={app.status}
                        onChange={(e) =>
                          onUpdateApp({ ...app, status: e.target.value as GradStatus })
                        }
                        aria-label={`Status for ${app.university}`}
                        className="h-8 px-2 text-xs rounded-md bg-[#030814] border border-sky-400/25 text-sky-200 cursor-pointer"
                      >
                        {STAGES.filter((s) => s !== "All").map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteApp(app.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                        aria-label={`Remove ${app.university}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {app.facultyLead && (
                    <p className="mt-2.5 text-xs text-slate-300">
                      Focus: <span className="text-slate-400">{app.facultyLead}</span>
                    </p>
                  )}
                  {app.notes && (
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{app.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-sky-400/10">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                    <span>Application checklist</span>
                    <span className="font-mono tabular-nums text-sky-300">
                      {doneCount}/{app.checklist.length} · ${app.feeUsd} fee
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {app.checklist.map((item, idx) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => toggleChecklist(app, idx)}
                        className="flex items-center gap-2 text-left text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        {item.done ? (
                          <CheckSquare className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span className={item.done ? "line-through text-slate-500" : ""}>
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

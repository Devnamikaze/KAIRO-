import { useState } from "react";
import { Bell, BellOff, CheckSquare, Plus, Square, Trash2 } from "lucide-react";
import type { TaskCategory, TaskItem, TaskPriority } from "../types/kairo";
import { createId } from "../lib/storage";

interface TasksModuleProps {
  tasks: TaskItem[];
  onAddTask: (task: TaskItem) => void;
  onUpdateTask: (task: TaskItem) => void;
  onDeleteTask: (id: string) => void;
}

const CATEGORIES: Array<"All" | TaskCategory> = [
  "All",
  "General",
  "Fitness",
  "Grad School",
  "Content",
  "Gaming",
];
const PRIORITIES: TaskPriority[] = ["High", "Normal", "Low"];

export function TasksModule({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
}: TasksModuleProps) {
  const [catFilter, setCatFilter] = useState<"All" | TaskCategory>("All");
  const [showCompleted, setShowCompleted] = useState(true);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueTime, setDueTime] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Normal");
  const [category, setCategory] = useState<TaskCategory>("General");
  const [reminderEnabled, setReminderEnabled] = useState(false);

  const filtered = [...tasks]
    .filter((t) => catFilter === "All" || t.category === catFilter)
    .filter((t) => showCompleted || !t.completed)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const pOrder = { High: 0, Normal: 1, Low: 2 };
      if (a.dueDate !== b.dueDate) return a.dueDate > b.dueDate ? 1 : -1;
      return pOrder[a.priority] - pOrder[b.priority];
    });

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return;
    if (reminderEnabled && typeof Notification !== "undefined" && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore in sandboxed iframes
      }
    }
    onAddTask({
      id: createId("task"),
      title: title.trim(),
      dueDate,
      dueTime,
      priority,
      category,
      completed: false,
      reminderEnabled,
    });
    setTitle("");
    setDueTime("");
  };

  const openCount = tasks.filter((t) => !t.completed).length;
  const highCount = tasks.filter((t) => !t.completed && t.priority === "High").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-semibold text-slate-100">
            Daily Tasks &amp; Reminders
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            <span className="font-mono tabular-nums">{openCount}</span> open ·{" "}
            <span className="font-mono tabular-nums text-amber-300">{highCount}</span> high priority
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCompleted((v) => !v)}
          className="text-xs text-slate-300 hover:text-sky-300 border border-sky-400/20 rounded-md px-3 py-1.5 cursor-pointer"
        >
          {showCompleted ? "Hide completed" : "Show completed"}
        </button>
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <label className="md:col-span-5 text-xs text-slate-300 space-y-1">
            <span>Task or reminder</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Send draft SOP to mentor for review…"
              className="w-full h-10 px-3 rounded-lg bg-[#030814] border border-sky-400/20 focus:border-sky-400/60 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
            />
          </label>
          <label className="md:col-span-2 text-xs text-slate-300 space-y-1">
            <span>Date</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-10 px-2.5 rounded-lg bg-[#030814] border border-sky-400/20 text-xs text-slate-100"
            />
          </label>
          <label className="md:col-span-1 text-xs text-slate-300 space-y-1">
            <span>Time</span>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full h-10 px-2 rounded-lg bg-[#030814] border border-sky-400/20 text-xs text-slate-100"
            />
          </label>
          <label className="md:col-span-2 text-xs text-slate-300 space-y-1">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full h-10 px-2.5 rounded-lg bg-[#030814] border border-sky-400/20 text-xs text-slate-100"
            >
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-2 text-xs text-slate-300 space-y-1">
            <span>Priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full h-10 px-2.5 rounded-lg bg-[#030814] border border-sky-400/20 text-xs text-slate-100"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="accent-sky-400"
            />
            Notify me in browser at due time (while KAiro is open)
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
        </div>
      </form>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === c
                ? "bg-sky-400/20 text-sky-200 border border-sky-400/35"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Task List */}
      <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 divide-y divide-sky-400/10">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No tasks match this view.
          </p>
        ) : (
          filtered.map((task) => (
            <div
              key={task.id}
              className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-sky-500/5 transition-colors"
            >
              <button
                type="button"
                onClick={() => onUpdateTask({ ...task, completed: !task.completed })}
                className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                {task.completed ? (
                  <CheckSquare className="w-4 h-4 mt-0.5 text-sky-400 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 mt-0.5 text-slate-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm leading-snug ${
                      task.completed ? "line-through text-slate-500" : "text-slate-100"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
                    {task.category}
                    <span className="mx-1.5 text-slate-600">·</span>
                    <span className={task.priority === "High" && !task.completed ? "text-amber-300" : ""}>
                      {task.priority}
                    </span>
                    <span className="mx-1.5 text-slate-600">·</span>
                    {task.dueDate}
                    {task.dueTime ? ` at ${task.dueTime}` : ""}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTask({ ...task, reminderEnabled: !task.reminderEnabled })
                  }
                  className={`p-1.5 rounded-md cursor-pointer ${
                    task.reminderEnabled
                      ? "text-sky-300 hover:text-sky-200"
                      : "text-slate-600 hover:text-slate-300"
                  }`}
                  aria-label="Toggle reminder"
                  title={task.reminderEnabled ? "Reminder active" : "Enable reminder"}
                >
                  {task.reminderEnabled ? (
                    <Bell className="w-3.5 h-3.5" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                  aria-label={`Delete ${task.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

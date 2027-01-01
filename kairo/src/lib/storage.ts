import type { KairoState } from "../types/kairo";

const STORAGE_KEY = "kairo_workspace_v1";

function offsetDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createId(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultState(): KairoState {
  const today = offsetDate(0);
  return {
    profile: {
      name: "My Lord",
      preferredAddress: "My Lord",
      role: "Runner, graduate applicant & creator",
      location: "Location unavailable",
      fitnessGoal: "Build toward a sub-1:40 half marathon",
      gradFocus: "MS / PhD in Computer Science & AI Systems",
      creatorChannel: "Live gaming & engineering build streams",
      voiceName: "Kore",
      autoSpeak: true,
      useWebSearch: false,
      hologramPhotoDataUrl: null,
      hologramIntensity: 82,
    },
    memories: [
      {
        id: "mem_1",
        category: "fitness",
        content: "Prefers morning runs before 8:00 AM and tracks distance in kilometers.",
        createdAt: today,
        pinned: true,
      },
      {
        id: "mem_2",
        category: "academic",
        content: "Targeting Fall graduate applications focused on human-AI interaction and machine learning.",
        createdAt: today,
        pinned: true,
      },
      {
        id: "mem_3",
        category: "creator",
        content: "Streams three evenings a week with highlight clips reposted to YouTube Shorts and TikTok.",
        createdAt: today,
        pinned: false,
      },
      {
        id: "mem_4",
        category: "gaming",
        content: "Enjoys tactical shooters, deep RPGs, and indie roguelikes.",
        createdAt: today,
        pinned: false,
      },
    ],
    chatHistory: [
      {
        id: "msg_welcome",
        role: "assistant",
        text: `${getLocalTimeGreeting()}, My Lord. Detecting your current location now. How may I assist you?`,
        timestamp: new Date().toISOString(),
      },
    ],
    runs: [
      {
        id: "run_1",
        date: offsetDate(-6),
        activity: "Run",
        distanceKm: 6.4,
        durationMin: 34,
        avgHeartRate: 148,
        notes: "Steady aerobic pace along the river trail.",
      },
      {
        id: "run_2",
        date: offsetDate(-4),
        activity: "Track",
        distanceKm: 5.2,
        durationMin: 24,
        avgHeartRate: 168,
        notes: "6 × 400m repeats with 90s jog recovery.",
      },
      {
        id: "run_3",
        date: offsetDate(-2),
        activity: "Recovery",
        distanceKm: 4.5,
        durationMin: 27,
        avgHeartRate: 136,
        notes: "Easy shakeout legs felt fresh.",
      },
      {
        id: "run_4",
        date: offsetDate(-1),
        activity: "Long Run",
        distanceKm: 13.0,
        durationMin: 68,
        avgHeartRate: 154,
        notes: "Negative split on the final 3 km.",
      },
    ],
    fitnessTargets: {
      weeklyKmGoal: 35,
      raceName: "Spring Half Marathon",
      raceDate: offsetDate(74),
      targetPaceLabel: "4:44 /km",
    },
    gradApps: [
      {
        id: "grad_1",
        university: "Carnegie Mellon University",
        program: "Computer Science",
        degree: "MS",
        deadline: offsetDate(42),
        status: "Drafting",
        feeUsd: 80,
        greRequired: false,
        facultyLead: "Human-Computer Interaction Lab",
        notes: "Finalize research experience paragraph in statement of purpose.",
        checklist: [
          { label: "Statement of Purpose", done: false },
          { label: "CV / Resume", done: true },
          { label: "Unofficial Transcripts", done: true },
          { label: "3 Recommendation Letters", done: false },
          { label: "Application Fee & Portal", done: false },
        ],
      },
      {
        id: "grad_2",
        university: "University of Texas at Austin",
        program: "Artificial Intelligence",
        degree: "MS",
        deadline: offsetDate(29),
        status: "LOR Pending",
        feeUsd: 65,
        greRequired: false,
        facultyLead: "Autonomous Systems Group",
        notes: "Dr. Patel confirmed letter upload before deadline week.",
        checklist: [
          { label: "Statement of Purpose", done: true },
          { label: "CV / Resume", done: true },
          { label: "Unofficial Transcripts", done: true },
          { label: "3 Recommendation Letters", done: false },
          { label: "Application Fee & Portal", done: false },
        ],
      },
      {
        id: "grad_3",
        university: "Georgia Tech",
        program: "Machine Learning",
        degree: "PhD",
        deadline: offsetDate(58),
        status: "Researching",
        feeUsd: 95,
        greRequired: false,
        facultyLead: "Interactive Computing",
        notes: "Compare advisor publications from 2025–2026.",
        checklist: [
          { label: "Statement of Purpose", done: false },
          { label: "CV / Resume", done: true },
          { label: "Unofficial Transcripts", done: false },
          { label: "3 Recommendation Letters", done: false },
          { label: "Application Fee & Portal", done: false },
        ],
      },
    ],
    contentItems: [
      {
        id: "cnt_1",
        title: "Building My Personal AI HUD Live",
        platform: "Twitch",
        format: "Livestream",
        status: "Scheduled",
        scheduledFor: offsetDate(1),
        hook: "Voice-controlled workflow automation and real-time running telemetry.",
        notes: "Prep mic levels and clean desktop scene before going live.",
      },
      {
        id: "cnt_2",
        title: "How I Balance Marathon Training & Grad Apps",
        platform: "YouTube",
        format: "Long-form",
        status: "Scripting",
        scheduledFor: offsetDate(6),
        hook: "The weekly calendar system that keeps mileage and essays on track.",
        notes: "Include B-roll from Sunday long run.",
      },
      {
        id: "cnt_3",
        title: "Clutch 1v4 Highlight Clip",
        platform: "TikTok",
        format: "Clip",
        status: "Idea",
        scheduledFor: offsetDate(3),
        hook: "Sub-second peek timing on the final round.",
        notes: "Export vertical 1080×1920 with captions.",
      },
    ],
    games: [
      {
        id: "game_1",
        title: "Elden Ring",
        platform: "PC",
        status: "Playing",
        hoursPlayed: 64,
        rating: 9.5,
        genre: "Action RPG",
        notes: "Exploring late-game optional bosses with dexterity build.",
      },
      {
        id: "game_2",
        title: "Hades II",
        platform: "PC",
        status: "Playing",
        hoursPlayed: 28,
        rating: 9.0,
        genre: "Roguelike",
        notes: "Working on high-heat surface route clears.",
      },
      {
        id: "game_3",
        title: "Baldur's Gate 3",
        platform: "PS5",
        status: "Backlog",
        hoursPlayed: 12,
        rating: 9.4,
        genre: "CRPG",
        notes: "Resume Act 1 co-op campaign next weekend.",
      },
    ],
    tasks: [
      {
        id: "task_1",
        title: "Follow up with Dr. Patel on recommendation letter",
        dueDate: offsetDate(0),
        dueTime: "10:00",
        priority: "High",
        category: "Grad School",
        completed: false,
        reminderEnabled: true,
      },
      {
        id: "task_2",
        title: "Complete 8 km tempo run before evening stream",
        dueDate: offsetDate(0),
        dueTime: "16:30",
        priority: "High",
        category: "Fitness",
        completed: false,
        reminderEnabled: true,
      },
      {
        id: "task_3",
        title: "Outline hook and talking points for YouTube video",
        dueDate: offsetDate(1),
        dueTime: "19:00",
        priority: "Normal",
        category: "Content",
        completed: false,
        reminderEnabled: false,
      },
      {
        id: "task_4",
        title: "Upload your own portrait to personalize the hologram",
        dueDate: offsetDate(0),
        dueTime: "12:00",
        priority: "Low",
        category: "General",
        completed: false,
        reminderEnabled: false,
      },
    ],
  };
}

export function getLocalTimeGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function isLegacyHardcodedName(value: unknown): boolean {
  if (typeof value !== "string") return true;
  const normalized = value.trim().toLowerCase();
  return !normalized || normalized === "alex" || normalized === "alex rivera" || normalized === "devin";
}

export function loadKairoState(): KairoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<KairoState>;
    const defaults = createDefaultState();
    const rawProfile = parsed.profile ?? ({} as Partial<KairoState["profile"]>);
    const safeLocation =
      typeof rawProfile.location === "string" &&
      rawProfile.location.trim() &&
      rawProfile.location.trim().toLowerCase() !== "austin, tx"
        ? rawProfile.location
        : "Location unavailable";

    const migratedKey = "kairo_search_default_v2";
    let safeWebSearch = Boolean(rawProfile.useWebSearch);
    if (!localStorage.getItem(migratedKey)) {
      safeWebSearch = false;
      localStorage.setItem(migratedKey, "1");
    }

    return {
      profile: {
        ...defaults.profile,
        ...rawProfile,
        name: isLegacyHardcodedName(rawProfile.name) ? "My Lord" : rawProfile.name!,
        preferredAddress: "My Lord",
        location: safeLocation,
        useWebSearch: safeWebSearch,
      },
      memories: Array.isArray(parsed.memories) ? parsed.memories : defaults.memories,
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : defaults.chatHistory,
      runs: Array.isArray(parsed.runs) ? parsed.runs : defaults.runs,
      fitnessTargets: { ...defaults.fitnessTargets, ...(parsed.fitnessTargets ?? {}) },
      gradApps: Array.isArray(parsed.gradApps) ? parsed.gradApps : defaults.gradApps,
      contentItems: Array.isArray(parsed.contentItems) ? parsed.contentItems : defaults.contentItems,
      games: Array.isArray(parsed.games) ? parsed.games : defaults.games,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveKairoState(state: KairoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Could not save KAiro workspace to localStorage:", err);
  }
}

export function buildContextSnapshot(
  state: KairoState,
  liveLocationLabel?: string | null
): string {
  const { profile, memories, tasks, runs, fitnessTargets, gradApps, contentItems, games } = state;
  const recentRuns = runs
    .slice(0, 5)
    .map((r) => `${r.date}: ${r.activity} ${r.distanceKm}km in ${r.durationMin}m`)
    .join("; ");
  const weekAgo = offsetDate(-7);
  const weeklyKm = runs
    .filter((r) => r.date >= weekAgo)
    .reduce((sum, r) => sum + (Number(r.distanceKm) || 0), 0);

  const openTasks = tasks
    .filter((t) => !t.completed)
    .slice(0, 8)
    .map((t) => `[${t.priority}] ${t.title} (due ${t.dueDate}${t.dueTime ? " " + t.dueTime : ""})`)
    .join("; ");

  const gradSummary = gradApps
    .map((g) => `${g.university} ${g.degree} ${g.program} (${g.status}, due ${g.deadline})`)
    .join("; ");

  const contentSummary = contentItems
    .slice(0, 6)
    .map((c) => `${c.platform} ${c.format}: "${c.title}" (${c.status}, ${c.scheduledFor})`)
    .join("; ");

  const gameSummary = games
    .slice(0, 6)
    .map((g) => `${g.title} [${g.platform}, ${g.status}, ${g.hoursPlayed}h]`)
    .join("; ");

  const memSummary = memories
    .slice(0, 12)
    .map((m) => `(${m.category}${m.pinned ? ", pinned" : ""}) ${m.content}`)
    .join(" | ");

  const localNow = new Date().toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "local";
  const resolvedLocation = liveLocationLabel && liveLocationLabel.trim() ? liveLocationLabel.trim() : "Location unavailable";

  return [
    `Local user time: ${localNow} (${timeZone}).`,
    `Current detected location: ${resolvedLocation}.`,
    `Address rule: ALWAYS address the user as "My Lord". Never use Alex, Devin, or any personal name.`,
    `Profile: ${profile.role}. Fitness goal: ${profile.fitnessGoal}. Grad focus: ${profile.gradFocus}. Channel: ${profile.creatorChannel}.`,
    `Memories: ${memSummary || "None yet."}`,
    `Fitness: Weekly km = ${weeklyKm.toFixed(1)} / ${fitnessTargets.weeklyKmGoal} km goal. Target race: ${fitnessTargets.raceName} (${fitnessTargets.raceDate}, target pace ${fitnessTargets.targetPaceLabel}). Recent sessions: ${recentRuns || "None."}`,
    `Grad Apps: ${gradSummary || "None."}`,
    `Content Pipeline: ${contentSummary || "None."}`,
    `Games: ${gameSummary || "None."}`,
    `Open Tasks: ${openTasks || "All caught up."}`,
  ].join("\n");
}

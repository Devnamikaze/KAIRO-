import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  CheckSquare,
  Compass,
  Gamepad2,
  GraduationCap,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  User,
  X,
} from "lucide-react";
import type {
  ContentFormat,
  ContentPlatform,
  ContentStatus,
  ExecutedAction,
  GameStatus,
  GradDegree,
  GradStatus,
  GroundedSource,
  KairoState,
  MemoryCategory,
  NavSection,
  RunActivity,
  TaskCategory,
  TaskPriority,
  VoiceName,
} from "./types/kairo";
import {
  buildContextSnapshot,
  createDefaultState,
  createId,
  getLocalTimeGreeting,
  loadKairoState,
  saveKairoState,
} from "./lib/storage";
import { useKairoVoice } from "./hooks/useKairoVoice";
import { useGeolocation } from "./hooks/useGeolocation";
import { CommandHub } from "./components/CommandHub";
import { ChatPanel } from "./components/ChatPanel";
import { FitnessModule } from "./components/FitnessModule";
import { GradSchoolModule } from "./components/GradSchoolModule";
import { CreatorModule } from "./components/CreatorModule";
import { GamingModule } from "./components/GamingModule";
import { TasksModule } from "./components/TasksModule";
import { ProfileMemoryModule } from "./components/ProfileMemoryModule";

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Compass }> = [
  { id: "command", label: "Command Hub", icon: Compass },
  { id: "tasks", label: "Tasks & Reminders", icon: CheckSquare },
  { id: "fitness", label: "Fitness & Running", icon: Activity },
  { id: "grad", label: "Grad Applications", icon: GraduationCap },
  { id: "creator", label: "Streaming & Content", icon: Radio },
  { id: "gaming", label: "Gaming Hub", icon: Gamepad2 },
  { id: "profile", label: "Profile & Memory", icon: User },
];

export default function App() {
  const [state, setState] = useState<KairoState>(() => loadKairoState());
  const [activeNav, setActiveNav] = useState<NavSection>("command");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  const voice = useKairoVoice(state.profile.voiceName);
  const geo = useGeolocation();

  // Keep the initial welcome greeting synchronized with detected local time & real location
  useEffect(() => {
    const greeting = getLocalTimeGreeting();
    const welcomeText =
      geo.status === "ready" && geo.locationLabel
        ? `${greeting}, My Lord. Your current location is ${geo.locationLabel}. How may I assist you?`
        : geo.status === "detecting"
          ? `${greeting}, My Lord. Detecting your current location now. How may I assist you?`
          : `${greeting}, My Lord. Location unavailable. How may I assist you?`;

    setState((prev) => {
      const nextLocation =
        geo.status === "ready" && geo.locationLabel
          ? geo.locationLabel
          : "Location unavailable";
      const nextHistory =
        prev.chatHistory.length > 0 && prev.chatHistory[0].id === "msg_welcome"
          ? [{ ...prev.chatHistory[0], text: welcomeText }, ...prev.chatHistory.slice(1)]
          : prev.chatHistory;
      if (prev.profile.location === nextLocation && nextHistory === prev.chatHistory) {
        return prev;
      }
      return {
        ...prev,
        profile: {
          ...prev.profile,
          preferredAddress: "My Lord",
          location: nextLocation,
        },
        chatHistory: nextHistory,
      };
    });
  }, [geo.status, geo.locationLabel]);

  // Persist workspace to localStorage whenever state updates
  useEffect(() => {
    saveKairoState(state);
  }, [state]);

  // Verify server health and Gemini availability without touching API keys on client
  useEffect(() => {
    fetch("/api/kairo/health")
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setServerReady(Boolean(data.geminiConfigured));
      })
      .catch(() => setServerReady(false));
  }, []);

  // Lightweight browser reminder check every 30s while app is open
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      for (const task of state.tasks) {
        if (
          !task.completed &&
          task.reminderEnabled &&
          task.dueDate === today &&
          task.dueTime === hhmm &&
          !firedRemindersRef.current.has(task.id)
        ) {
          firedRemindersRef.current.add(task.id);
          setReminderBanner(`My Lord, reminder: ${task.title}`);
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            try {
              new Notification("KAIRO — Reminder for My Lord", {
                body: `My Lord, it is time for: ${task.title}`,
              });
            } catch {
              // ignore blocked notifications inside iframes
            }
          }
        }
      }
    };
    const timer = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(timer);
  }, [state.tasks]);

  const applyActions = useCallback((actions: ExecutedAction[]) => {
    if (!actions.length) return;
    setState((prev) => {
      let next = { ...prev };
      for (const action of actions) {
        const p = action.payload;
        switch (action.type) {
          case "save_memory": {
            next = {
              ...next,
              memories: [
                {
                  id: createId("mem"),
                  category: (p.category as MemoryCategory) || "fact",
                  content: String(p.content || ""),
                  createdAt: new Date().toISOString().slice(0, 10),
                  pinned: Boolean(p.pinned),
                },
                ...next.memories,
              ],
            };
            break;
          }
          case "add_task": {
            next = {
              ...next,
              tasks: [
                {
                  id: createId("task"),
                  title: String(p.title || ""),
                  dueDate: String(p.dueDate || new Date().toISOString().slice(0, 10)),
                  dueTime: String(p.dueTime || ""),
                  priority: (p.priority as TaskPriority) || "Normal",
                  category: (p.category as TaskCategory) || "General",
                  completed: false,
                  reminderEnabled: Boolean(p.dueTime),
                },
                ...next.tasks,
              ],
            };
            break;
          }
          case "complete_task": {
            const match = String(p.titleMatch || "").toLowerCase();
            if (match) {
              next = {
                ...next,
                tasks: next.tasks.map((t) =>
                  t.title.toLowerCase().includes(match) ? { ...t, completed: true } : t
                ),
              };
            }
            break;
          }
          case "log_run": {
            next = {
              ...next,
              runs: [
                {
                  id: createId("run"),
                  date: String(p.date || new Date().toISOString().slice(0, 10)),
                  activity: (p.activity as RunActivity) || "Run",
                  distanceKm: Number(p.distanceKm) || 0,
                  durationMin: Number(p.durationMin) || 30,
                  notes: String(p.notes || ""),
                },
                ...next.runs,
              ],
            };
            break;
          }
          case "add_grad_app": {
            next = {
              ...next,
              gradApps: [
                {
                  id: createId("grad"),
                  university: String(p.university || ""),
                  program: String(p.program || ""),
                  degree: (p.degree as GradDegree) || "MS",
                  deadline: String(p.deadline || new Date().toISOString().slice(0, 10)),
                  status: (p.status as GradStatus) || "Researching",
                  feeUsd: 75,
                  greRequired: false,
                  facultyLead: String(p.facultyLead || ""),
                  notes: String(p.notes || ""),
                  checklist: [
                    { label: "Statement of Purpose", done: false },
                    { label: "CV / Resume", done: false },
                    { label: "Unofficial Transcripts", done: false },
                    { label: "3 Recommendation Letters", done: false },
                    { label: "Application Fee & Portal", done: false },
                  ],
                },
                ...next.gradApps,
              ],
            };
            break;
          }
          case "update_grad_app_status": {
            const match = String(p.universityMatch || "").toLowerCase();
            const status = p.status as GradStatus;
            if (match && status) {
              next = {
                ...next,
                gradApps: next.gradApps.map((g) =>
                  g.university.toLowerCase().includes(match) ? { ...g, status } : g
                ),
              };
            }
            break;
          }
          case "add_content_item": {
            next = {
              ...next,
              contentItems: [
                {
                  id: createId("cnt"),
                  title: String(p.title || ""),
                  platform: (p.platform as ContentPlatform) || "YouTube",
                  format: (p.format as ContentFormat) || "Long-form",
                  status: (p.status as ContentStatus) || "Idea",
                  scheduledFor: String(p.scheduledFor || new Date().toISOString().slice(0, 10)),
                  hook: String(p.hook || ""),
                  notes: "",
                },
                ...next.contentItems,
              ],
            };
            break;
          }
          case "add_game": {
            next = {
              ...next,
              games: [
                {
                  id: createId("game"),
                  title: String(p.title || ""),
                  platform: String(p.platform || "PC"),
                  status: (p.status as GameStatus) || "Backlog",
                  hoursPlayed: 0,
                  rating: 0,
                  genre: String(p.genre || "Action"),
                  notes: String(p.notes || ""),
                },
                ...next.games,
              ],
            };
            break;
          }
          case "update_profile": {
            const safePatch = { ...(p as Partial<typeof next.profile>) };
            delete safePatch.preferredAddress;
            delete safePatch.location;
            next = {
              ...next,
              profile: {
                ...next.profile,
                ...safePatch,
                preferredAddress: "My Lord",
              },
            };
            break;
          }
        }
      }
      return next;
    });
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isThinking) return;
      // Prime browser audio inside the Send click/Enter gesture so female TTS plays reliably
      if (state.profile.autoSpeak) {
        voice.unlockAudio();
      }
      setChatError(null);

      const userMsg = {
        id: createId("msg"),
        role: "user" as const,
        text,
        timestamp: new Date().toISOString(),
      };

      const historySnapshot = state.chatHistory.slice(-12).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const contextSnapshot = buildContextSnapshot(
        state,
        geo.status === "ready" ? geo.locationLabel : "Location unavailable"
      );

      setState((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, userMsg],
      }));
      setIsThinking(true);

      try {
        const res = await fetch("/api/kairo/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
            contextSnapshot,
            useSearch: state.profile.useWebSearch,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          sources?: GroundedSource[];
          actions?: ExecutedAction[];
          error?: string;
        };

        if (!res.ok) {
          setChatError(data.error || "KAiro could not respond right now.");
          return;
        }

        if (data.actions && data.actions.length > 0) {
          applyActions(data.actions);
        }

        const replyText = data.reply || "Done.";
        setState((prev) => ({
          ...prev,
          chatHistory: [
            ...prev.chatHistory,
            {
              id: createId("msg"),
              role: "assistant",
              text: replyText,
              timestamp: new Date().toISOString(),
              sources: data.sources,
              actions: data.actions,
            },
          ],
        }));

        if (state.profile.autoSpeak) {
          voice.speak(replyText);
        }
      } catch {
        setChatError("Network error while reaching the KAiro server.");
      } finally {
        setIsThinking(false);
      }
    },
    [applyActions, geo.locationLabel, geo.status, isThinking, state, voice]
  );

  const handleToggleListen = useCallback(() => {
    if (voice.isListening) {
      voice.stopListening();
    } else {
      voice.startListening((transcript) => {
        if (activeNav !== "command") setActiveNav("command");
        sendMessage(transcript);
      });
    }
  }, [activeNav, sendMessage, voice]);

  const handleAskFromModule = (prompt: string) => {
    setActiveNav("command");
    window.setTimeout(() => {
      sendMessage(prompt);
    }, 50);
  };

  const handleTestVoice = (voiceChoice: VoiceName) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, voiceName: voiceChoice },
    }));
    const locPhrase =
      geo.status === "ready" && geo.locationLabel
        ? `Your current location is ${geo.locationLabel}.`
        : "Location unavailable.";
    voice.speak(
      `${getLocalTimeGreeting()}, My Lord. ${locPhrase} This is KAIRO speaking with the ${voiceChoice} voice profile. How may I assist you?`
    );
  };

  const openTasksCount = state.tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen kairo-canvas-grid flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 shrink-0 border-r border-sky-400/12 bg-[#040B1A]/95 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-sky-400/12">
          <button
            type="button"
            onClick={() => setActiveNav("command")}
            className="font-[var(--font-display)] text-xl font-bold tracking-[0.14em] text-sky-300 hover:text-sky-200 transition-colors cursor-pointer"
          >
            KAiro
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-sky-400/14 text-sky-200 font-medium"
                    : "text-slate-400 hover:text-slate-100 hover:bg-sky-500/6"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === "tasks" && openTasksCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-sky-300">
                    {openTasksCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sky-400/12 text-xs text-slate-400">
          <p className="text-slate-200 font-medium truncate">My Lord</p>
          <p className="mt-0.5 text-[11px] truncate">
            {geo.status === "ready" && geo.locationLabel
              ? geo.locationLabel
              : geo.status === "detecting"
                ? "Detecting location…"
                : "Location unavailable"}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#040B1A] border-r border-sky-400/15 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-sky-400/12">
              <span className="font-[var(--font-display)] text-lg font-bold tracking-[0.14em] text-sky-300">
                KAiro
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer ${
                      active
                        ? "bg-sky-400/15 text-sky-200 font-medium"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-sky-400/12 bg-[#030814]/85 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white rounded-md cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-[var(--font-display)] text-lg font-bold tracking-[0.14em] text-sky-300 whitespace-nowrap shrink-0">
              KAiro
            </span>
            <span className="hidden lg:inline text-sm text-slate-300 whitespace-nowrap truncate">
              {NAV_ITEMS.find((n) => n.id === activeNav)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeNav !== "command" && (
              <button
                type="button"
                onClick={() => setChatDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-[#071126] hover:bg-[#0b1834] border border-sky-400/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                Text Chat
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleListen}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                voice.isListening
                  ? "bg-sky-400 text-[#030814]"
                  : "bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200"
              }`}
            >
              {voice.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {voice.isListening ? "Stop Listening" : "Speak to KAIRO"}
            </button>
          </div>
        </header>

        {/* Reminder toast banner */}
        {reminderBanner && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-lg border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-sky-100">
            <span>{reminderBanner}</span>
            <button
              type="button"
              onClick={() => setReminderBanner(null)}
              className="text-sky-300 hover:text-white underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Server configuration notice if missing GEMINI_API_KEY */}
        {serverReady === false && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            Gemini API key is not detected on the server yet. Local tracking works right away; add{" "}
            <span className="font-mono">GEMINI_API_KEY</span> in Settings &gt; Secrets to enable AI replies, web search, and Gemini voice.
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {activeNav === "command" && (
            <CommandHub
              state={state}
              locationStatus={geo.status}
              locationLabel={geo.locationLabel}
              locationError={geo.errorMessage}
              onRefreshLocation={geo.refreshLocation}
              isThinking={isThinking}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isTranscribing={voice.isTranscribing}
              interimTranscript={voice.interimTranscript}
              audioLevel={voice.audioLevel}
              voiceError={voice.voiceError}
              chatError={chatError}
              onSendMessage={sendMessage}
              onToggleListen={handleToggleListen}
              onSpeakMessage={voice.speak}
              onStopSpeaking={voice.stopSpeaking}
              onToggleAutoSpeak={() =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, autoSpeak: !prev.profile.autoSpeak },
                }))
              }
              onToggleWebSearch={() =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, useWebSearch: !prev.profile.useWebSearch },
                }))
              }
              onChangeVoice={(voiceName) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, voiceName },
                }))
              }
              onToggleTask={(id) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === id ? { ...t, completed: !t.completed } : t
                  ),
                }))
              }
              onNavigate={setActiveNav}
              onPhotoChange={(dataUrl) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, hologramPhotoDataUrl: dataUrl },
                }))
              }
              onIntensityChange={(val) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, hologramIntensity: val },
                }))
              }
              onClearVoiceError={voice.clearVoiceError}
            />
          )}

          {activeNav === "tasks" && (
            <TasksModule
              tasks={state.tasks}
              onAddTask={(task) =>
                setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }))
              }
              onUpdateTask={(task) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)),
                }))
              }
              onDeleteTask={(id) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => t.id !== id),
                }))
              }
            />
          )}

          {activeNav === "fitness" && (
            <FitnessModule
              runs={state.runs}
              targets={state.fitnessTargets}
              onAddRun={(run) =>
                setState((prev) => ({ ...prev, runs: [run, ...prev.runs] }))
              }
              onDeleteRun={(id) =>
                setState((prev) => ({
                  ...prev,
                  runs: prev.runs.filter((r) => r.id !== id),
                }))
              }
              onUpdateTargets={(fitnessTargets) =>
                setState((prev) => ({ ...prev, fitnessTargets }))
              }
              onAskKairo={handleAskFromModule}
            />
          )}

          {activeNav === "grad" && (
            <GradSchoolModule
              apps={state.gradApps}
              onAddApp={(app) =>
                setState((prev) => ({ ...prev, gradApps: [app, ...prev.gradApps] }))
              }
              onUpdateApp={(app) =>
                setState((prev) => ({
                  ...prev,
                  gradApps: prev.gradApps.map((g) => (g.id === app.id ? app : g)),
                }))
              }
              onDeleteApp={(id) =>
                setState((prev) => ({
                  ...prev,
                  gradApps: prev.gradApps.filter((g) => g.id !== id),
                }))
              }
            />
          )}

          {activeNav === "creator" && (
            <CreatorModule
              items={state.contentItems}
              onAddItem={(item) =>
                setState((prev) => ({
                  ...prev,
                  contentItems: [item, ...prev.contentItems],
                }))
              }
              onUpdateItem={(item) =>
                setState((prev) => ({
                  ...prev,
                  contentItems: prev.contentItems.map((c) => (c.id === item.id ? item : c)),
                }))
              }
              onDeleteItem={(id) =>
                setState((prev) => ({
                  ...prev,
                  contentItems: prev.contentItems.filter((c) => c.id !== id),
                }))
              }
              onAskKairo={handleAskFromModule}
            />
          )}

          {activeNav === "gaming" && (
            <GamingModule
              games={state.games}
              onAddGame={(game) =>
                setState((prev) => ({ ...prev, games: [game, ...prev.games] }))
              }
              onUpdateGame={(game) =>
                setState((prev) => ({
                  ...prev,
                  games: prev.games.map((g) => (g.id === game.id ? game : g)),
                }))
              }
              onDeleteGame={(id) =>
                setState((prev) => ({
                  ...prev,
                  games: prev.games.filter((g) => g.id !== id),
                }))
              }
            />
          )}

          {activeNav === "profile" && (
            <ProfileMemoryModule
              state={state}
              locationStatus={geo.status}
              locationLabel={geo.locationLabel}
              onRefreshLocation={geo.refreshLocation}
              onUpdateProfile={(profile) =>
                setState((prev) => ({ ...prev, profile }))
              }
              onAddMemory={(mem) =>
                setState((prev) => ({ ...prev, memories: [mem, ...prev.memories] }))
              }
              onTogglePinMemory={(id) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.map((m) =>
                    m.id === id ? { ...m, pinned: !m.pinned } : m
                  ),
                }))
              }
              onDeleteMemory={(id) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.filter((m) => m.id !== id),
                }))
              }
              onImportState={(next) => setState(next)}
              onClearChat={() =>
                setState((prev) => ({
                  ...prev,
                  chatHistory: [
                    {
                      id: "msg_welcome",
                      role: "assistant",
                      text:
                        geo.status === "ready" && geo.locationLabel
                          ? `${getLocalTimeGreeting()}, My Lord. Your current location is ${geo.locationLabel}. Conversation cleared — how may I assist you?`
                          : `${getLocalTimeGreeting()}, My Lord. Location unavailable. Conversation cleared — how may I assist you?`,
                      timestamp: new Date().toISOString(),
                    },
                  ],
                }))
              }
              onResetAll={() => {
                const fresh = createDefaultState();
                setState(fresh);
                saveKairoState(fresh);
              }}
              onTestVoice={handleTestVoice}
            />
          )}
        </main>
      </div>

      {/* Global Slide-Over Text & Voice Chat Drawer for non-Command views */}
      {chatDrawerOpen && activeNav !== "command" && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setChatDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md h-full p-3 sm:p-4 flex">
            <ChatPanel
              messages={state.chatHistory}
              voiceName={state.profile.voiceName}
              autoSpeak={state.profile.autoSpeak}
              useWebSearch={state.profile.useWebSearch}
              isThinking={isThinking}
              isListening={voice.isListening}
              isSpeaking={voice.isSpeaking}
              isTranscribing={voice.isTranscribing}
              interimTranscript={voice.interimTranscript}
              voiceError={voice.voiceError}
              chatError={chatError}
              onSendMessage={sendMessage}
              onToggleListen={handleToggleListen}
              onSpeakMessage={voice.speak}
              onStopSpeaking={voice.stopSpeaking}
              onToggleAutoSpeak={() =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, autoSpeak: !prev.profile.autoSpeak },
                }))
              }
              onToggleWebSearch={() =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, useWebSearch: !prev.profile.useWebSearch },
                }))
              }
              onChangeVoice={(voiceName) =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, voiceName },
                }))
              }
              onClearVoiceError={voice.clearVoiceError}
              onClose={() => setChatDrawerOpen(false)}
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </div>
  );
}

import { CheckSquare, MapPin, Mic, MicOff, RefreshCw, Square } from "lucide-react";
import type { KairoState, NavSection, VoiceName } from "../types/kairo";
import { getLocalTimeGreeting } from "../lib/storage";
import { HologramCore, type AssistantPhase } from "./HologramCore";
import { ChatPanel } from "./ChatPanel";

interface CommandHubProps {
  state: KairoState;
  locationStatus: "detecting" | "ready" | "unavailable";
  locationLabel: string | null;
  locationError: string | null;
  onRefreshLocation: () => void;
  isThinking: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isTranscribing: boolean;
  interimTranscript: string;
  audioLevel: number;
  voiceError: string | null;
  chatError: string | null;
  onSendMessage: (text: string) => void;
  onToggleListen: () => void;
  onSpeakMessage: (text: string) => void;
  onStopSpeaking: () => void;
  onToggleAutoSpeak: () => void;
  onToggleWebSearch: () => void;
  onChangeVoice: (voice: VoiceName) => void;
  onToggleTask: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onPhotoChange: (dataUrl: string | null) => void;
  onIntensityChange: (val: number) => void;
  onClearVoiceError: () => void;
}

export function CommandHub({
  state,
  locationStatus,
  locationLabel,
  locationError,
  onRefreshLocation,
  isThinking,
  isListening,
  isSpeaking,
  isTranscribing,
  interimTranscript,
  audioLevel,
  voiceError,
  chatError,
  onSendMessage,
  onToggleListen,
  onSpeakMessage,
  onStopSpeaking,
  onToggleAutoSpeak,
  onToggleWebSearch,
  onChangeVoice,
  onToggleTask,
  onNavigate,
  onPhotoChange,
  onIntensityChange,
  onClearVoiceError,
}: CommandHubProps) {
  const phase: AssistantPhase = isTranscribing
    ? "Transcribing"
    : isListening
      ? "Listening"
      : isThinking
        ? "Thinking"
        : isSpeaking
          ? "Speaking"
          : "Ready";

  const openTasks = state.tasks.filter((t) => !t.completed).slice(0, 5);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const weeklyKm = state.runs
    .filter((r) => r.date >= weekAgo)
    .reduce((sum, r) => sum + (Number(r.distanceKm) || 0), 0);
  const activeApps = state.gradApps.filter(
    (a) => a.status !== "Submitted" && a.status !== "Admitted"
  ).length;
  const scheduledContent = state.contentItems.filter((c) => c.status !== "Published").length;
  const playingGames = state.games.filter((g) => g.status === "Playing").length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      {/* Left Rail: Daily Snapshot & Priority Tasks */}
      <aside className="xl:col-span-3 flex flex-col gap-6 order-3 xl:order-1">
        <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
              Life Overview
            </h2>
            <span className="text-xs text-slate-400">Live local state</span>
          </div>
          <div className="divide-y divide-sky-400/10">
            <button
              type="button"
              onClick={() => onNavigate("fitness")}
              className="w-full py-3 flex items-baseline justify-between text-left hover:text-sky-300 transition-colors cursor-pointer"
            >
              <span className="text-xs text-slate-400">Weekly distance</span>
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100">
                {weeklyKm.toFixed(1)}
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {state.fitnessTargets.weeklyKmGoal} km
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("grad")}
              className="w-full py-3 flex items-baseline justify-between text-left hover:text-sky-300 transition-colors cursor-pointer"
            >
              <span className="text-xs text-slate-400">Active grad apps</span>
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100">
                {activeApps}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("creator")}
              className="w-full py-3 flex items-baseline justify-between text-left hover:text-sky-300 transition-colors cursor-pointer"
            >
              <span className="text-xs text-slate-400">Content queue</span>
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100">
                {scheduledContent}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("gaming")}
              className="w-full py-3 flex items-baseline justify-between text-left hover:text-sky-300 transition-colors cursor-pointer"
            >
              <span className="text-xs text-slate-400">Currently playing</span>
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100">
                {playingGames}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("profile")}
              className="w-full pt-3 flex items-baseline justify-between text-left hover:text-sky-300 transition-colors cursor-pointer"
            >
              <span className="text-xs text-slate-400">Saved memories</span>
              <span className="font-mono tabular-nums text-base font-semibold text-slate-100">
                {state.memories.length}
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-sky-400/15 bg-[#071126]/85 p-5 flex-1">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100">
              Today&apos;s Priorities
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("tasks")}
              className="text-xs text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
            >
              Manage all
            </button>
          </div>
          {openTasks.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              Every task is cleared, My Lord.
            </p>
          ) : (
            <ul className="divide-y divide-sky-400/10">
              {openTasks.map((task) => (
                <li key={task.id} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-start gap-2.5 w-full text-left group cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4 mt-0.5 text-slate-500 group-hover:text-sky-400 shrink-0 transition-colors" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-200 group-hover:text-white leading-snug">
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400 font-mono tabular-nums">
                        {task.category}
                        <span className="mx-1.5 text-slate-600">·</span>
                        {task.priority}
                        {task.dueTime ? (
                          <>
                            <span className="mx-1.5 text-slate-600">·</span>
                            {task.dueTime}
                          </>
                        ) : null}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {/* Center Stage: Hologram of Me + Direct Voice Control */}
      <section className="xl:col-span-4 rounded-xl border border-sky-400/20 bg-[#050D1E]/90 p-6 flex flex-col justify-between order-1 xl:order-2">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <h1 className="font-[var(--font-display)] text-xl font-semibold text-slate-100 text-balance">
              {getLocalTimeGreeting()}, My Lord.
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              {locationStatus === "ready" && locationLabel
                ? `Your current location is ${locationLabel}. How may I assist you?`
                : locationStatus === "detecting"
                  ? "Detecting your current location…"
                  : "Location unavailable. How may I assist you?"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                {locationStatus === "ready" && locationLabel
                  ? locationLabel
                  : locationStatus === "detecting"
                    ? "Locating…"
                    : "Location unavailable"}
              </span>
              <button
                type="button"
                onClick={onRefreshLocation}
                disabled={locationStatus === "detecting"}
                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-200 disabled:text-slate-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3 h-3 ${locationStatus === "detecting" ? "animate-spin" : ""}`}
                />
                {locationStatus === "unavailable" ? "Retry location" : "Refresh location"}
              </button>
            </div>
            {locationStatus === "unavailable" && locationError && (
              <p className="mt-1 text-[11px] text-amber-300/90">{locationError}</p>
            )}
          </div>
        </div>

        <div className="my-4 flex-1 flex flex-col items-center justify-center">
          <HologramCore
            photoDataUrl={state.profile.hologramPhotoDataUrl}
            intensity={state.profile.hologramIntensity}
            phase={phase}
            audioLevel={audioLevel}
            userName="My Lord"
            onPhotoChange={onPhotoChange}
            onIntensityChange={onIntensityChange}
          />
        </div>

        <div className="pt-4 border-t border-sky-400/12 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeaking : onToggleListen}
            className={`w-full h-11 rounded-lg flex items-center justify-center gap-2 text-xs font-medium border transition-colors cursor-pointer ${
              isSpeaking
                ? "bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30"
                : isListening
                  ? "bg-sky-400 border-sky-300 text-[#030814]"
                  : "bg-sky-500/15 border-sky-400/35 text-sky-200 hover:bg-sky-500/25"
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Speaking
              </>
            ) : isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                Stop Listening
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Speak with Microphone
              </>
            )}
          </button>
          <p className="text-[11px] text-slate-500 text-center">
            Use voice here or type in the chat panel alongside.
          </p>
        </div>
      </section>

      {/* Right Panel: Unified Text & Voice Chat */}
      <ChatPanel
        messages={state.chatHistory}
        voiceName={state.profile.voiceName}
        autoSpeak={state.profile.autoSpeak}
        useWebSearch={state.profile.useWebSearch}
        isThinking={isThinking}
        isListening={isListening}
        isSpeaking={isSpeaking}
        isTranscribing={isTranscribing}
        interimTranscript={interimTranscript}
        voiceError={voiceError}
        chatError={chatError}
        onSendMessage={onSendMessage}
        onToggleListen={onToggleListen}
        onSpeakMessage={onSpeakMessage}
        onStopSpeaking={onStopSpeaking}
        onToggleAutoSpeak={onToggleAutoSpeak}
        onToggleWebSearch={onToggleWebSearch}
        onChangeVoice={onChangeVoice}
        onClearVoiceError={onClearVoiceError}
        className="xl:col-span-5 max-h-[700px] order-2 xl:order-3"
      />
    </div>
  );
}

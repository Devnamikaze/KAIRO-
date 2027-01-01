import { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Globe,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { ChatMessage, VoiceName } from "../types/kairo";

interface ChatPanelProps {
  messages: ChatMessage[];
  voiceName: VoiceName;
  autoSpeak: boolean;
  useWebSearch: boolean;
  isThinking: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isTranscribing: boolean;
  interimTranscript: string;
  voiceError: string | null;
  chatError: string | null;
  onSendMessage: (text: string) => void;
  onToggleListen: () => void;
  onSpeakMessage: (text: string) => void;
  onStopSpeaking: () => void;
  onToggleAutoSpeak: () => void;
  onToggleWebSearch: () => void;
  onChangeVoice: (voice: VoiceName) => void;
  onClearVoiceError: () => void;
  onClose?: () => void;
  className?: string;
}

const QUICK_COMMANDS = [
  "Give me my briefing for today",
  "Log a 5 km run in 25 minutes",
  "Remind me to email Dr. Patel tomorrow at 9am",
  "Search the latest Hades II patch notes",
];

export function ChatPanel({
  messages,
  voiceName,
  autoSpeak,
  useWebSearch,
  isThinking,
  isListening,
  isSpeaking,
  isTranscribing,
  interimTranscript,
  voiceError,
  chatError,
  onSendMessage,
  onToggleListen,
  onSpeakMessage,
  onStopSpeaking,
  onToggleAutoSpeak,
  onToggleWebSearch,
  onChangeVoice,
  onClearVoiceError,
  onClose,
  className = "",
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isThinking]);

  const submitDraft = () => {
    const text = draft.trim();
    if (!text || isThinking) return;
    setDraft("");
    onSendMessage(text);
    window.setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
      }
    }, 0);
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    submitDraft();
  };

  const handleKeyDown = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      submitDraft();
    }
  };

  const handleInputChange = (ev: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(ev.target.value);
    const el = ev.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <section
      className={`rounded-xl border border-sky-400/18 bg-[#071126]/92 flex flex-col overflow-hidden ${className}`}
    >
      {/* Panel Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-sky-400/12 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-slate-100 whitespace-nowrap">
            Text &amp; Voice Chat
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap">
            {messages.length} turns
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={voiceName}
            onChange={(e) => onChangeVoice(e.target.value as VoiceName)}
            aria-label="Select KAIRO female voice"
            className="h-7 px-2 text-[11px] rounded-md bg-[#030814] border border-sky-400/25 text-sky-200 cursor-pointer"
          >
            <option value="Kore">Kore</option>
            <option value="Zephyr">Zephyr</option>
          </select>

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            title={autoSpeak ? "Auto-speak replies enabled" : "Auto-speak replies muted"}
            className={`h-7 inline-flex items-center gap-1 px-2 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpeak
                ? "text-sky-200 bg-sky-500/15 border-sky-400/35"
                : "text-slate-400 bg-slate-900/60 border-slate-700/70 hover:text-slate-200"
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            {autoSpeak ? "Voice On" : "Muted"}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat panel"
              className="p-1 text-slate-400 hover:text-white rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 min-h-[260px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={msg.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-sky-500/18 border border-sky-400/25 text-sky-50"
                  : "bg-[#0B1834] border border-sky-400/14 text-slate-200"
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-1 text-[11px] text-slate-400">
                <span className="font-medium text-slate-300">
                  {msg.role === "user" ? "My Lord" : "KAIRO"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {msg.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => (isSpeaking ? onStopSpeaking() : onSpeakMessage(msg.text))}
                      className="text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                      aria-label={isSpeaking ? "Stop speech" : "Read response aloud"}
                      title={isSpeaking ? "Stop speech" : "Read aloud"}
                    >
                      {isSpeaking ? (
                        <Square className="w-3 h-3 fill-current" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-wrap break-words">{msg.text}</p>

              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-sky-400/12 space-y-1">
                  {msg.actions.map((act, idx) => (
                    <p key={idx} className="text-[11px] text-sky-300 font-mono">
                      Updated · {act.summary}
                    </p>
                  ))}
                </div>
              )}

              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-sky-400/12 flex flex-wrap gap-x-3 gap-y-1">
                  {msg.sources.map((src, idx) => {
                    let host = src.title || "Source";
                    if (!src.title) {
                      try {
                        host = new URL(src.url).hostname.replace(/^www\./, "");
                      } catch {
                        host = "Web link";
                      }
                    }
                    return (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-200 underline underline-offset-2"
                      >
                        {host}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {isThinking && (
          <div className="text-xs text-sky-300 font-mono py-1">
            KAIRO is thinking, My Lord…
          </div>
        )}

        {(isListening || interimTranscript || isTranscribing) && (
          <div className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
            {isTranscribing
              ? "Transcribing your voice…"
              : interimTranscript || "Listening — speak naturally, My Lord…"}
          </div>
        )}

        {voiceError && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <span>{voiceError}</span>
            <button
              type="button"
              onClick={onClearVoiceError}
              className="underline hover:text-white cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {chatError && (
          <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {chatError}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-4 sm:px-5 pt-2.5 pb-1.5 border-t border-sky-400/10 flex flex-wrap gap-x-3 gap-y-1">
        {QUICK_COMMANDS.slice(0, 2).map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => onSendMessage(cmd)}
            disabled={isThinking}
            className="text-[11px] text-slate-400 hover:text-sky-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Unified Text & Voice Message Composer */}
      <form onSubmit={handleSubmit} className="px-4 sm:px-5 pb-4 pt-2 space-y-2">
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeaking : onToggleListen}
            aria-label={isSpeaking ? "Stop speaking" : isListening ? "Stop listening" : "Use microphone"}
            title={isSpeaking ? "Stop speaking" : isListening ? "Stop listening" : "Speak instead of typing"}
            className={`h-10 w-10 rounded-lg flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
              isSpeaking
                ? "bg-amber-500/20 border-amber-400/40 text-amber-200 hover:bg-amber-500/30"
                : isListening
                  ? "bg-sky-400 border-sky-300 text-[#030814]"
                  : "bg-sky-500/15 border-sky-400/35 text-sky-300 hover:bg-sky-500/25"
            }`}
          >
            {isSpeaking ? (
              <Square className="w-4 h-4 fill-current" />
            ) : isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a question or command for KAIRO…"
            className="flex-1 min-h-[40px] max-h-[120px] px-3 py-2.5 rounded-lg bg-[#030814] border border-sky-400/25 focus:border-sky-400/70 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500 resize-none leading-snug"
          />

          <button
            type="submit"
            disabled={!draft.trim() || isThinking}
            className="h-10 px-4 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:bg-slate-800 disabled:text-slate-500 text-[#030814] font-medium text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <button
            type="button"
            onClick={onToggleWebSearch}
            title="Enable live Google Search grounding (uses additional API quota)"
            className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
              useWebSearch ? "text-sky-300" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Globe className="w-3 h-3" />
            Google Search {useWebSearch ? "on" : "off"}
          </button>
          <span className="hidden sm:inline">Enter to send · Shift+Enter for new line</span>
        </div>
      </form>
    </section>
  );
}

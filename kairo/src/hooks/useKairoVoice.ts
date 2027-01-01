import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceName } from "../types/kairo";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickFemaleBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const preferred = [
    "samantha",
    "google uk english female",
    "google us english",
    "karen",
    "moira",
    "victoria",
    "tessa",
    "aria",
    "jenny",
    "zira",
    "allison",
    "ava",
    "serena",
  ];
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  for (const target of preferred) {
    const match = english.find((v) => v.name.toLowerCase().includes(target));
    if (match) return match;
  }
  return english.find((v) => /female/i.test(v.name)) || english[0] || voices[0] || null;
}

export function useKairoVoice(voiceName: VoiceName) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceEngineUsed, setVoiceEngineUsed] = useState<"gemini" | "browser" | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (pulseTimerRef.current !== null) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setIsSpeaking(false);
    setAudioLevel(0);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop race
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop race
      }
    }
    stopMeter();
    setIsListening(false);
  }, [stopMeter]);

  const unlockAudio = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = audioCtxRef.current ?? new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => undefined);
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // ignore if audio context unavailable
    }
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, [stopListening, stopSpeaking]);

  const startMicMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => undefined);
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setAudioLevel(Math.min(1, avg * 2.4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      return stream;
    } catch {
      return null;
    }
  }, []);

  const speakWithBrowserFallback = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      return;
    }
    setVoiceEngineUsed("browser");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = pickFemaleBrowserVoice();
    if (chosen) utterance.voice = chosen;
    utterance.rate = 1.02;
    utterance.pitch = 1.04;
    utterance.onstart = () => {
      setIsSpeaking(true);
      pulseTimerRef.current = window.setInterval(() => {
        setAudioLevel(0.28 + Math.random() * 0.48);
      }, 120);
    };
    utterance.onend = () => {
      if (pulseTimerRef.current !== null) {
        window.clearInterval(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      setIsSpeaking(false);
      setAudioLevel(0);
    };
    utterance.onerror = () => {
      if (pulseTimerRef.current !== null) {
        window.clearInterval(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      setIsSpeaking(false);
      setAudioLevel(0);
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const speak = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      stopSpeaking();
      setVoiceError(null);

      try {
        setIsSpeaking(true);
        const res = await fetch("/api/kairo/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleaned.slice(0, 1100), voice: voiceName }),
        });

        if (!res.ok) {
          speakWithBrowserFallback(cleaned);
          return;
        }

        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!data.audioBase64) {
          speakWithBrowserFallback(cleaned);
          return;
        }

        setVoiceEngineUsed("gemini");
        const mime = data.mimeType || "audio/wav";
        const audio = new Audio(`data:${mime};base64,${data.audioBase64}`);
        audioElRef.current = audio;

        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        try {
          const ctx = audioCtxRef.current ?? new AudioCtx();
          audioCtxRef.current = ctx;
          if (ctx.state === "suspended") {
            await ctx.resume().catch(() => undefined);
          }
          const src = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          src.connect(analyser);
          analyser.connect(ctx.destination);
          const buf = new Uint8Array(analyser.frequencyBinCount);
          const pump = () => {
            if (!audioElRef.current || audioElRef.current.paused) return;
            analyser.getByteFrequencyData(buf);
            let s = 0;
            for (let i = 0; i < buf.length; i++) s += buf[i];
            setAudioLevel(Math.min(1, (s / buf.length / 255) * 2.6));
            rafRef.current = requestAnimationFrame(pump);
          };
          audio.onplay = () => {
            pump();
          };
        } catch {
          pulseTimerRef.current = window.setInterval(() => {
            setAudioLevel(0.25 + Math.random() * 0.45);
          }, 120);
        }

        audio.onended = () => {
          stopSpeaking();
        };
        audio.onerror = () => {
          stopSpeaking();
          speakWithBrowserFallback(cleaned);
        };

        await audio.play();
      } catch {
        speakWithBrowserFallback(cleaned);
      }
    },
    [speakWithBrowserFallback, stopSpeaking, voiceName]
  );

  const startListening = useCallback(
    async (onFinalTranscript: (transcript: string) => void) => {
      stopSpeaking();
      setVoiceError(null);
      setInterimTranscript("");

      const Ctor = getSpeechRecognitionCtor();
      if (Ctor) {
        const recognition = new Ctor();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-US";
        let latestFinal = "";

        recognition.onresult = (ev) => {
          let interim = "";
          let finalText = "";
          for (let i = 0; i < ev.results.length; i++) {
            const res = ev.results[i];
            if (res.isFinal) {
              finalText += res[0].transcript;
            } else {
              interim += res[0].transcript;
            }
          }
          if (finalText.trim()) {
            latestFinal = finalText.trim();
            setInterimTranscript(latestFinal);
          } else {
            setInterimTranscript(interim.trim());
          }
        };

        recognition.onerror = (ev) => {
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setVoiceError("Microphone permission was denied. Allow mic access in your browser to use voice input.");
          } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
            setVoiceError(`Voice recognition stopped: ${ev.error}`);
          }
          stopListening();
        };

        recognition.onend = () => {
          stopMeter();
          setIsListening(false);
          recognitionRef.current = null;
          if (latestFinal) {
            setInterimTranscript("");
            onFinalTranscript(latestFinal);
          }
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        await startMicMeter();
        try {
          recognition.start();
        } catch {
          stopListening();
        }
        return;
      }

      // Fallback to MediaRecorder + Gemini transcription when SpeechRecognition is unavailable
      const stream = await startMicMeter();
      if (!stream || typeof MediaRecorder === "undefined") {
        setVoiceError("Voice input isn't supported in this browser or microphone access was blocked.");
        return;
      }

      mediaChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      setIsListening(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) mediaChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopMeter();
        setIsListening(false);
        const blob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 400) return;

        setIsTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result || "");
              resolve(result.split(",")[1] || "");
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/kairo/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: recorder.mimeType || "audio/webm",
            }),
          });
          const data = (await res.json()) as { text?: string; error?: string };
          if (!res.ok) {
            setVoiceError(data.error || "Could not transcribe audio.");
          } else if (data.text?.trim()) {
            onFinalTranscript(data.text.trim());
          }
        } catch {
          setVoiceError("Audio transcription failed.");
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
    },
    [startMicMeter, stopListening, stopMeter, stopSpeaking]
  );

  return {
    isListening,
    isSpeaking,
    isTranscribing,
    interimTranscript,
    audioLevel,
    voiceError,
    voiceEngineUsed,
    unlockAudio,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    clearVoiceError: () => setVoiceError(null),
  };
}

import "dotenv/config";
import express, { type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.GEMINI_API_KEY || "";

// Shared Gemini client for text, grounding, and function calling
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for TTS and audio transcription models
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface GroundedSource {
  url: string;
  title?: string;
}

interface ExecutedAction {
  type:
    | "save_memory"
    | "add_task"
    | "complete_task"
    | "log_run"
    | "add_grad_app"
    | "update_grad_app_status"
    | "add_content_item"
    | "add_game"
    | "update_profile";
  summary: string;
  payload: Record<string, unknown>;
}

const VALID_MEMORY_CATEGORIES = new Set([
  "preference",
  "goal",
  "fact",
  "academic",
  "fitness",
  "creator",
  "gaming",
]);

const VALID_TASK_PRIORITIES = new Set(["High", "Normal", "Low"]);
const VALID_TASK_CATEGORIES = new Set([
  "General",
  "Fitness",
  "Grad School",
  "Content",
  "Gaming",
]);

const VALID_RUN_ACTIVITIES = new Set([
  "Run",
  "Track",
  "Long Run",
  "Recovery",
  "Strength",
  "Mobility",
]);

const VALID_GRAD_STATUSES = new Set([
  "Researching",
  "Drafting",
  "LOR Pending",
  "Submitted",
  "Interview",
  "Admitted",
]);

const VALID_GRAD_DEGREES = new Set(["MS", "PhD", "MEng", "MFA"]);

const VALID_PLATFORMS = new Set(["Twitch", "YouTube", "TikTok", "X", "Newsletter"]);
const VALID_FORMATS = new Set(["Livestream", "Long-form", "Short", "Clip", "Post"]);
const VALID_CONTENT_STATUSES = new Set([
  "Idea",
  "Scripting",
  "Scheduled",
  "Live",
  "Published",
]);

const VALID_GAME_STATUSES = new Set(["Playing", "Backlog", "Completed", "Wishlist"]);
const VALID_VOICES = new Set(["Kore", "Zephyr"]);
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
]);

function str(value: unknown, maxLen = 300, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function num(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractSources(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): GroundedSource[] {
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === "model_output") {
      for (const block of step.content ?? []) {
        if (block.type === "text") {
          for (const ann of block.annotations ?? []) {
            if (ann.type === "url_citation" && ann.url) {
              const valid = safeUrl(ann.url);
              if (valid && !seen.has(valid)) {
                seen.add(valid);
                sources.push({
                  url: valid,
                  title: ann.title ? str(ann.title, 120) : undefined,
                });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

const WORKSPACE_TOOLS = [
  {
    type: "function" as const,
    name: "save_memory",
    description:
      "Save an important lasting fact, preference, goal, or note about the user to KAiro's persistent memory bank.",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["preference", "goal", "fact", "academic", "fitness", "creator", "gaming"],
        },
        content: {
          type: "string",
          description: "Concise memory statement to remember across conversations.",
        },
        pinned: { type: "boolean" },
      },
      required: ["category", "content"],
    },
  },
  {
    type: "function" as const,
    name: "add_task",
    description: "Create a daily task or reminder for the user.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        dueDate: { type: "string", description: "YYYY-MM-DD date string." },
        dueTime: { type: "string", description: "HH:MM 24h time string if specified." },
        priority: { type: "string", enum: ["High", "Normal", "Low"] },
        category: {
          type: "string",
          enum: ["General", "Fitness", "Grad School", "Content", "Gaming"],
        },
      },
      required: ["title"],
    },
  },
  {
    type: "function" as const,
    name: "complete_task",
    description: "Mark an existing task completed by matching part of its title.",
    parameters: {
      type: "object",
      properties: {
        titleMatch: { type: "string" },
      },
      required: ["titleMatch"],
    },
  },
  {
    type: "function" as const,
    name: "log_run",
    description: "Log a run or fitness workout session.",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "YYYY-MM-DD" },
        activity: {
          type: "string",
          enum: ["Run", "Track", "Long Run", "Recovery", "Strength", "Mobility"],
        },
        distanceKm: { type: "number", description: "Distance in kilometers (0 for strength)." },
        durationMin: { type: "number", description: "Duration in minutes." },
        notes: { type: "string" },
      },
      required: ["activity", "durationMin"],
    },
  },
  {
    type: "function" as const,
    name: "add_grad_app",
    description: "Add a graduate school program to the user's application tracker.",
    parameters: {
      type: "object",
      properties: {
        university: { type: "string" },
        program: { type: "string" },
        degree: { type: "string", enum: ["MS", "PhD", "MEng", "MFA"] },
        deadline: { type: "string", description: "YYYY-MM-DD" },
        status: {
          type: "string",
          enum: ["Researching", "Drafting", "LOR Pending", "Submitted", "Interview", "Admitted"],
        },
        facultyLead: { type: "string" },
        notes: { type: "string" },
      },
      required: ["university", "program"],
    },
  },
  {
    type: "function" as const,
    name: "update_grad_app_status",
    description: "Update the status of an existing graduate school application by university name.",
    parameters: {
      type: "object",
      properties: {
        universityMatch: { type: "string" },
        status: {
          type: "string",
          enum: ["Researching", "Drafting", "LOR Pending", "Submitted", "Interview", "Admitted"],
        },
      },
      required: ["universityMatch", "status"],
    },
  },
  {
    type: "function" as const,
    name: "add_content_item",
    description: "Add a livestream, video, short, or post to the content creation pipeline.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        platform: { type: "string", enum: ["Twitch", "YouTube", "TikTok", "X", "Newsletter"] },
        format: { type: "string", enum: ["Livestream", "Long-form", "Short", "Clip", "Post"] },
        status: { type: "string", enum: ["Idea", "Scripting", "Scheduled", "Live", "Published"] },
        scheduledFor: { type: "string", description: "YYYY-MM-DD" },
        hook: { type: "string" },
      },
      required: ["title", "platform"],
    },
  },
  {
    type: "function" as const,
    name: "add_game",
    description: "Add a video game to the user's gaming tracker.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        platform: { type: "string" },
        status: { type: "string", enum: ["Playing", "Backlog", "Completed", "Wishlist"] },
        genre: { type: "string" },
        notes: { type: "string" },
      },
      required: ["title"],
    },
  },
  {
    type: "function" as const,
    name: "update_profile",
    description: "Update a field on My Lord's personal profile (never change preferredAddress or location).",
    parameters: {
      type: "object",
      properties: {
        role: { type: "string" },
        fitnessGoal: { type: "string" },
        gradFocus: { type: "string" },
        creatorChannel: { type: "string" },
      },
    },
  },
];

function validateAndRecordAction(
  name: string,
  args: Record<string, unknown> | undefined
): ExecutedAction | null {
  const raw = args ?? {};
  switch (name) {
    case "save_memory": {
      const content = str(raw.content, 280);
      if (!content) return null;
      const category = VALID_MEMORY_CATEGORIES.has(String(raw.category))
        ? String(raw.category)
        : "fact";
      const pinned = Boolean(raw.pinned);
      return {
        type: "save_memory",
        summary: `Saved to memory (${category}): ${content.slice(0, 72)}`,
        payload: { category, content, pinned },
      };
    }
    case "add_task": {
      const title = str(raw.title, 180);
      if (!title) return null;
      const dueDate = str(raw.dueDate, 10) || todayIso();
      const dueTime = str(raw.dueTime, 10);
      const priority = VALID_TASK_PRIORITIES.has(String(raw.priority))
        ? String(raw.priority)
        : "Normal";
      const category = VALID_TASK_CATEGORIES.has(String(raw.category))
        ? String(raw.category)
        : "General";
      return {
        type: "add_task",
        summary: `Added task: ${title}`,
        payload: { title, dueDate, dueTime, priority, category },
      };
    }
    case "complete_task": {
      const titleMatch = str(raw.titleMatch, 120);
      if (!titleMatch) return null;
      return {
        type: "complete_task",
        summary: `Completed task matching "${titleMatch}"`,
        payload: { titleMatch },
      };
    }
    case "log_run": {
      const activity = VALID_RUN_ACTIVITIES.has(String(raw.activity))
        ? String(raw.activity)
        : "Run";
      const distanceKm = num(raw.distanceKm, 0, 250, 0);
      const durationMin = num(raw.durationMin, 1, 720, 30);
      const date = str(raw.date, 10) || todayIso();
      const notes = str(raw.notes, 240);
      return {
        type: "log_run",
        summary:
          distanceKm > 0
            ? `Logged ${activity}: ${distanceKm.toFixed(1)} km in ${durationMin} min`
            : `Logged ${activity}: ${durationMin} min`,
        payload: { date, activity, distanceKm, durationMin, notes },
      };
    }
    case "add_grad_app": {
      const university = str(raw.university, 140);
      const program = str(raw.program, 140);
      if (!university || !program) return null;
      const degree = VALID_GRAD_DEGREES.has(String(raw.degree)) ? String(raw.degree) : "MS";
      const status = VALID_GRAD_STATUSES.has(String(raw.status))
        ? String(raw.status)
        : "Researching";
      const deadline = str(raw.deadline, 10) || todayIso();
      const facultyLead = str(raw.facultyLead, 120);
      const notes = str(raw.notes, 300);
      return {
        type: "add_grad_app",
        summary: `Added grad application: ${university} — ${degree} ${program}`,
        payload: { university, program, degree, deadline, status, facultyLead, notes },
      };
    }
    case "update_grad_app_status": {
      const universityMatch = str(raw.universityMatch, 120);
      const status = String(raw.status);
      if (!universityMatch || !VALID_GRAD_STATUSES.has(status)) return null;
      return {
        type: "update_grad_app_status",
        summary: `Updated ${universityMatch} status to ${status}`,
        payload: { universityMatch, status },
      };
    }
    case "add_content_item": {
      const title = str(raw.title, 180);
      if (!title) return null;
      const platform = VALID_PLATFORMS.has(String(raw.platform))
        ? String(raw.platform)
        : "YouTube";
      const format = VALID_FORMATS.has(String(raw.format))
        ? String(raw.format)
        : platform === "Twitch"
          ? "Livestream"
          : "Long-form";
      const status = VALID_CONTENT_STATUSES.has(String(raw.status))
        ? String(raw.status)
        : "Idea";
      const scheduledFor = str(raw.scheduledFor, 10) || todayIso();
      const hook = str(raw.hook, 240);
      return {
        type: "add_content_item",
        summary: `Added ${platform} ${format.toLowerCase()}: ${title}`,
        payload: { title, platform, format, status, scheduledFor, hook },
      };
    }
    case "add_game": {
      const title = str(raw.title, 140);
      if (!title) return null;
      const platform = str(raw.platform, 60) || "PC";
      const status = VALID_GAME_STATUSES.has(String(raw.status))
        ? String(raw.status)
        : "Backlog";
      const genre = str(raw.genre, 60) || "Action";
      const notes = str(raw.notes, 240);
      return {
        type: "add_game",
        summary: `Added game: ${title} (${status})`,
        payload: { title, platform, status, genre, notes },
      };
    }
    case "update_profile": {
      const clean: Record<string, string> = {};
      for (const key of [
        "name",
        "role",
        "fitnessGoal",
        "gradFocus",
        "creatorChannel",
      ]) {
        if (typeof raw[key] === "string" && raw[key].trim()) {
          clean[key] = str(raw[key], 160);
        }
      }
      if (Object.keys(clean).length === 0) return null;
      return {
        type: "update_profile",
        summary: `Updated profile (${Object.keys(clean).join(", ")})`,
        payload: clean,
      };
    }
    default:
      return null;
  }
}

function formatGeminiError(err: unknown, usedSearch = false): { status: number; message: string; code: string } {
  const e = err as { status?: number; message?: string; code?: string };
  const msg = e?.message || "Unexpected server error while contacting Gemini.";
  const lower = msg.toLowerCase();
  if (!apiKey) {
    return {
      status: 503,
      code: "MISSING_API_KEY",
      message: "GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || e?.status === 429 || lower.includes("quota")) {
    return {
      status: 429,
      code: usedSearch ? "SEARCH_QUOTA_EXCEEDED" : "QUOTA_EXCEEDED",
      message: usedSearch
        ? "My Lord, Google Search grounding has reached its quota limit on this API key. Turn Google Search off to chat normally with Gemini, or attach a billing-enabled key in Settings > Secrets."
        : "My Lord, Gemini rate limit or quota was reached. Please wait a moment and try again, or attach a billing-enabled API key in Settings > Secrets.",
    };
  }
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || e?.status === 403) {
    return {
      status: 403,
      code: "INVALID_API_KEY",
      message: "Gemini API key was rejected. Check your key in Settings > Secrets.",
    };
  }
  return {
    status: typeof e?.status === "number" && e.status >= 400 && e.status < 600 ? e.status : 500,
    code: e?.code || "GEMINI_ERROR",
    message: msg,
  };
}

function buildSystemInstruction(contextSnapshot: string): string {
  const now = new Date().toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return [
    'You are KAIRO, a respectful, intelligent, confident, professional female personal AI assistant modeled after JARVIS.',
    'ALWAYS address the user as "My Lord" in every greeting, spoken response, and written response. Never call the user Alex, Devin, or any other personal name.',
    "Speak naturally, crisply, and with poised authority — responses are often read aloud, so avoid bloated bullet lists, markdown tables, or robotic disclaimers.",
    `Server reference timestamp: ${now}. When referring to the user's current local time or location, rely strictly on the live client snapshot below.`,
    'NEVER guess, assume, or fabricate the user\'s location (and never mention Austin, TX as their home unless they explicitly ask about Austin). If the snapshot says "Location unavailable", clearly state that their location is currently unavailable.',
    "You have access to tools that modify the user's local workspace (memory, tasks, runs, grad school apps, content pipeline, gaming list, and profile). Whenever My Lord asks to log, add, track, remember, update, or complete something, call the matching tool right away and confirm cleanly in natural language.",
    "When answering factual questions about recent events, release dates, patch notes, deadlines, or current news, use Google Search when enabled and mention key findings concisely.",
    "Never invent fake data about the user's files or metrics — rely strictly on the live workspace snapshot below:",
    contextSnapshot,
  ].join("\n\n");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  // Lightweight health endpoint (never returns secrets)
  app.get("/api/kairo/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(apiKey),
      voiceModel: "gemini-3.8-flash-lite-tts",
      chatModel: "gemini-helium",
      searchGroundingAvailable: true,
    });
  });

  // Reverse-geocode validated browser coordinates into city and state via fixed allowlisted providers
  app.post("/api/kairo/reverse-geocode", async (req: Request, res: Response) => {
    const lat = Number(req.body?.latitude);
    const lon = Number(req.body?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ error: "Invalid geographic coordinates." });
      return;
    }

    const latFixed = encodeURIComponent(lat.toFixed(5));
    const lonFixed = encodeURIComponent(lon.toFixed(5));

    try {
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latFixed}&longitude=${lonFixed}&localityLanguage=en`,
        {
          headers: { Accept: "application/json", "User-Agent": "KAIRO-Assistant/1.0" },
          signal: AbortSignal.timeout(7000),
        }
      );

      if (bdcRes.ok) {
        const data = (await bdcRes.json()) as {
          city?: string;
          locality?: string;
          principalSubdivision?: string;
          countryName?: string;
        };
        const city = str(data.city || data.locality, 80) || null;
        const region = str(data.principalSubdivision || data.countryName, 80) || null;
        if (city || region) {
          res.json({
            city,
            region,
            locationLabel: city && region ? `${city}, ${region}` : city || region,
          });
          return;
        }
      }
    } catch {
      // Fall through to secondary provider
    }

    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latFixed}&lon=${lonFixed}&zoom=10&addressdetails=1`,
        {
          headers: { Accept: "application/json", "User-Agent": "KAIRO-Assistant/1.0" },
          signal: AbortSignal.timeout(7000),
        }
      );
      if (nomRes.ok) {
        const data = (await nomRes.json()) as {
          address?: {
            city?: string;
            town?: string;
            village?: string;
            hamlet?: string;
            county?: string;
            state?: string;
            region?: string;
            country?: string;
          };
        };
        const addr = data.address ?? {};
        const city = str(addr.city || addr.town || addr.village || addr.hamlet || addr.county, 80) || null;
        const region = str(addr.state || addr.region || addr.country, 80) || null;
        if (city || region) {
          res.json({
            city,
            region,
            locationLabel: city && region ? `${city}, ${region}` : city || region,
          });
          return;
        }
      }
    } catch {
      // Handled below
    }

    res.status(502).json({ error: "Location unavailable" });
  });

  // Main conversational brain with memory context, Google Search grounding, and workspace tools
  app.post("/api/kairo/chat", async (req: Request, res: Response) => {
    try {
      if (!apiKey) {
        res.status(503).json({
          code: "MISSING_API_KEY",
          error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets.",
        });
        return;
      }

      const body = req.body ?? {};
      const message = str(body.message, 3000);
      if (!message) {
        res.status(400).json({ error: "Please enter or speak a message." });
        return;
      }

      const useSearch = Boolean(body.useSearch);
      const contextSnapshot = str(body.contextSnapshot, 8000, "No workspace snapshot provided.");
      const rawHistory = Array.isArray(body.history) ? body.history.slice(-14) : [];

      const historySteps: Array<{
        type: "user_input" | "model_output";
        content: Array<{ type: "text"; text: string }>;
      }> = [];

      for (const item of rawHistory) {
        if (!item || typeof item !== "object") continue;
        const text = str((item as { text?: unknown }).text, 1800);
        if (!text) continue;
        const role = (item as { role?: unknown }).role === "assistant" ? "model_output" : "user_input";
        historySteps.push({
          type: role,
          content: [{ type: "text", text }],
        });
      }

      const currentUserStep = {
        type: "user_input" as const,
        content: [{ type: "text" as const, text: message }],
      };

      const systemInstruction = buildSystemInstruction(contextSnapshot);
      const tools: Array<Record<string, unknown>> = [
        ...(useSearch ? [{ type: "google_search" }] : []),
        ...WORKSPACE_TOOLS,
      ];

      const turn1 = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: [...historySteps, currentUserStep] as never,
        tools: tools as never,
        generation_config: { thinking_level: "low" },
        store: false,
      });

      const functionCalls = (turn1.steps ?? []).filter(
        (step): step is Extract<typeof step, { type: "function_call" }> =>
          step.type === "function_call"
      );

      const executedActions: ExecutedAction[] = [];
      let finalInteraction = turn1;

      if (functionCalls.length > 0) {
        const resultSteps = functionCalls.map((call) => {
          const action = validateAndRecordAction(call.name, call.arguments);
          if (action) {
            executedActions.push(action);
          }
          return {
            type: "function_result" as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify(
              action
                ? { status: "applied", summary: action.summary }
                : { status: "ignored", reason: "Invalid or incomplete arguments" }
            ),
          };
        });

        finalInteraction = await ai.interactions.create({
          model: "gemini-helium",
          system_instruction: systemInstruction,
          input: [
            ...historySteps,
            currentUserStep,
            ...(turn1.steps ?? []),
            ...resultSteps,
          ] as never,
          tools: tools as never,
          generation_config: { thinking_level: "low" },
          store: false,
        });
      }

      const reply =
        finalInteraction.output_text?.trim() ||
        turn1.output_text?.trim() ||
        (executedActions.length > 0
          ? executedActions.map((a) => a.summary).join(". ")
          : "I processed that, My Lord, though I did not receive a text reply. Could you please rephrase?");

      const sources = [
        ...extractSources(turn1 as never),
        ...extractSources(finalInteraction as never),
      ].filter((src, idx, arr) => arr.findIndex((s) => s.url === src.url) === idx);

      res.json({
        reply,
        sources: sources.slice(0, 6),
        actions: executedActions,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, Boolean(req.body?.useSearch));
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Natural female TTS synthesis using gemini-3.8-flash-lite-tts on v1beta
  app.post("/api/kairo/tts", async (req: Request, res: Response) => {
    try {
      if (!apiKey) {
        res.status(503).json({
          code: "MISSING_API_KEY",
          error: "GEMINI_API_KEY is not configured.",
        });
        return;
      }

      const text = str(req.body?.text, 1200);
      if (!text) {
        res.status(400).json({ error: "No text provided for speech synthesis." });
        return;
      }

      const voice = VALID_VOICES.has(String(req.body?.voice)) ? String(req.body?.voice) : "Kore";

      // Clean markdown characters so voice delivery sounds natural
      const spokenText = text
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\*([^*]+)\*/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[#>_]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: spokenText,
            annotations: [
              {
                type: "speech_metadata",
                style: "Calm, warm, articulate female AI assistant with poised pacing",
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "en-US",
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Speech synthesis returned no audio data." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        voice,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Audio transcription fallback using gemini-3.5-transcribe on v1beta
  app.post("/api/kairo/transcribe", async (req: Request, res: Response) => {
    try {
      if (!apiKey) {
        res.status(503).json({
          code: "MISSING_API_KEY",
          error: "GEMINI_API_KEY is not configured.",
        });
        return;
      }

      const data = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
      const rawMime = str(req.body?.mimeType, 40).split(";")[0].toLowerCase();
      if (!data || data.length > 5_500_000) {
        res.status(400).json({ error: "Invalid or oversized audio clip." });
        return;
      }

      const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : "audio/webm";

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.5-transcribe",
        input: [
          {
            type: "audio",
            data,
            mime_type: mimeType,
          },
          {
            type: "text",
            text: "Transcribe this spoken audio accurately. Output only the words spoken.",
          },
        ],
        store: false,
      });

      res.json({ text: interaction.output_text?.trim() || "" });
    } catch (err) {
      const formatted = formatGeminiError(err, false);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Dedicated live web lookup route for Gaming Intel / Grad Deadlines / Quick Research
  app.post("/api/kairo/research", async (req: Request, res: Response) => {
    try {
      if (!apiKey) {
        res.status(503).json({
          code: "MISSING_API_KEY",
          error: "GEMINI_API_KEY is not configured.",
        });
        return;
      }

      const query = str(req.body?.query, 600);
      const focus = str(req.body?.focus, 40, "general");
      if (!query) {
        res.status(400).json({ error: "Please enter a research query." });
        return;
      }

      const prefix =
        focus === "gaming"
          ? "Provide a crisp, current gaming briefing (release dates, latest patch notes, meta updates, or tips) in 3-5 short sentences."
          : focus === "grad"
            ? "Provide accurate graduate school application facts (deadlines, requirements, fee info, or research faculty notes) in 3-5 short sentences."
            : "Provide a crisp, factual current summary in 3-5 short sentences.";

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: `${prefix} Cite current facts accurately using Google Search.`,
        input: query,
        tools: [{ type: "google_search" }],
        generation_config: { thinking_level: "low" },
        store: false,
      });

      res.json({
        summary: interaction.output_text?.trim() || "No summary returned.",
        sources: extractSources(interaction as never),
      });
    } catch (err) {
      const formatted = formatGeminiError(err, true);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Vite middleware in development; static serving in production
  const isProd = process.env.NODE_ENV === "production" || !fs.existsSync(path.resolve(process.cwd(), "src"));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KAiro server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start KAiro server:", err);
  process.exit(1);
});

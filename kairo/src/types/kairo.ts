export type NavSection =
  | "command"
  | "tasks"
  | "fitness"
  | "grad"
  | "creator"
  | "gaming"
  | "profile";

export type VoiceName = "Kore" | "Zephyr";

export type MemoryCategory =
  | "preference"
  | "goal"
  | "fact"
  | "academic"
  | "fitness"
  | "creator"
  | "gaming";

export type RunActivity = "Run" | "Track" | "Long Run" | "Recovery" | "Strength" | "Mobility";

export type GradDegree = "MS" | "PhD" | "MEng" | "MFA";

export type GradStatus =
  | "Researching"
  | "Drafting"
  | "LOR Pending"
  | "Submitted"
  | "Interview"
  | "Admitted";

export type ContentPlatform = "Twitch" | "YouTube" | "TikTok" | "X" | "Newsletter";
export type ContentFormat = "Livestream" | "Long-form" | "Short" | "Clip" | "Post";
export type ContentStatus = "Idea" | "Scripting" | "Scheduled" | "Live" | "Published";

export type GameStatus = "Playing" | "Backlog" | "Completed" | "Wishlist";

export type TaskPriority = "High" | "Normal" | "Low";
export type TaskCategory = "General" | "Fitness" | "Grad School" | "Content" | "Gaming";

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface ExecutedAction {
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

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  sources?: GroundedSource[];
  actions?: ExecutedAction[];
}

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  content: string;
  createdAt: string;
  pinned: boolean;
}

export interface RunEntry {
  id: string;
  date: string;
  activity: RunActivity;
  distanceKm: number;
  durationMin: number;
  avgHeartRate?: number;
  notes: string;
}

export interface FitnessTargets {
  weeklyKmGoal: number;
  raceName: string;
  raceDate: string;
  targetPaceLabel: string;
}

export interface GradChecklistItem {
  label: string;
  done: boolean;
}

export interface GradApp {
  id: string;
  university: string;
  program: string;
  degree: GradDegree;
  deadline: string;
  status: GradStatus;
  feeUsd: number;
  greRequired: boolean;
  facultyLead: string;
  notes: string;
  checklist: GradChecklistItem[];
}

export interface ContentItem {
  id: string;
  title: string;
  platform: ContentPlatform;
  format: ContentFormat;
  status: ContentStatus;
  scheduledFor: string;
  hook: string;
  notes: string;
}

export interface GameEntry {
  id: string;
  title: string;
  platform: string;
  status: GameStatus;
  hoursPlayed: number;
  rating: number;
  genre: string;
  notes: string;
  lastIntel?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  category: TaskCategory;
  completed: boolean;
  reminderEnabled: boolean;
}

export interface UserProfile {
  name: string;
  preferredAddress: string;
  role: string;
  location: string;
  fitnessGoal: string;
  gradFocus: string;
  creatorChannel: string;
  voiceName: VoiceName;
  autoSpeak: boolean;
  useWebSearch: boolean;
  hologramPhotoDataUrl: string | null;
  hologramIntensity: number;
}

export interface KairoState {
  profile: UserProfile;
  memories: MemoryItem[];
  chatHistory: ChatMessage[];
  runs: RunEntry[];
  fitnessTargets: FitnessTargets;
  gradApps: GradApp[];
  contentItems: ContentItem[];
  games: GameEntry[];
  tasks: TaskItem[];
}

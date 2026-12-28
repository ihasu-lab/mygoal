export interface SelectedTags {
  genres: string[];
  approaches: string[];
  constraints: string[];
}

export type GoalVibe = "ゆるめ" | "ほどほど" | "ガチ";

export interface GoalCandidate {
  id: string;
  title: string;
  subtitle: string;
  tags: string[];
  vibe: GoalVibe;
}

export interface GenerateResponse {
  goals: GoalCandidate[];
  source: "gemini" | "fallback";
  isOmakase: boolean;
  notice?: string;
}

export interface GoalLogEntry {
  id: string;
  title: string;
  subtitle: string;
  tags: string[];
  nickname: string;
  createdAt: string;
}

export interface CreateGoalLogInput {
  title: string;
  subtitle?: string;
  tags?: string[];
  nickname?: string;
}

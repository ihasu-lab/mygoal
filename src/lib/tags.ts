import type { SelectedTags } from "@/types/goal";

export const GENRE_TAGS = [
  "仕事",
  "勉強",
  "私生活",
  "恋愛",
  "スポーツ",
  "お金",
  "趣味",
  "健康",
  "人間関係",
  "デジタル",
] as const;

export const APPROACH_TAGS = [
  "新しいことを始める",
  "既存の何かを高める",
  "何かをやめる",
] as const;

export const CONSTRAINT_TAGS = [
  "お金をかける",
  "お金をかけない",
  "インドア",
  "アウトドア",
  "精神的",
  "肉体的",
  "ゆるめ",
  "ガチ",
  "ひとり",
  "誰かと",
] as const;

export type GenreTag = (typeof GENRE_TAGS)[number];
export type ApproachTag = (typeof APPROACH_TAGS)[number];
export type ConstraintTag = (typeof CONSTRAINT_TAGS)[number];

export interface TagGroupConfig {
  key: keyof SelectedTags;
  label: string;
  description: string;
  tags: readonly string[];
}

export const TAG_GROUPS: readonly TagGroupConfig[] = [
  {
    key: "genres",
    label: "ジャンル",
    description: "どの領域の目標にする？（複数OK）",
    tags: GENRE_TAGS,
  },
  {
    key: "approaches",
    label: "アプローチ",
    description: "攻め方・変え方を選ぶ（複数OK）",
    tags: APPROACH_TAGS,
  },
  {
    key: "constraints",
    label: "条件・制約",
    description: "テンションや縛りを追加（複数OK）",
    tags: CONSTRAINT_TAGS,
  },
];

const GENRE_SET = new Set<string>(GENRE_TAGS);
const APPROACH_SET = new Set<string>(APPROACH_TAGS);
const CONSTRAINT_SET = new Set<string>(CONSTRAINT_TAGS);

export function sanitizeSelectedTags(input: unknown): SelectedTags {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;

  const filterList = (value: unknown, allowed: Set<string>): string[] => {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of value) {
      if (typeof item === "string" && allowed.has(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  };

  return {
    genres: filterList(raw.genres, GENRE_SET),
    approaches: filterList(raw.approaches, APPROACH_SET),
    constraints: filterList(raw.constraints, CONSTRAINT_SET),
  };
}

export function countSelectedTags(tags: SelectedTags): number {
  return tags.genres.length + tags.approaches.length + tags.constraints.length;
}

export function flattenSelectedTags(tags: SelectedTags): string[] {
  return [...tags.genres, ...tags.approaches, ...tags.constraints];
}

export function pickRandomItems<T>(items: readonly T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

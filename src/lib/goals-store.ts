import type { CreateGoalLogInput, GoalLogEntry } from "@/types/goal";

/**
 * 「みんなの目標ログ」データアクセス層。
 * 後から Supabase / Upstash Redis 等に差し替えやすいように
 * 取得・保存ロジックをこのモジュールに閉じ込めています。
 */
export interface GoalsStore {
  list(limit?: number): Promise<GoalLogEntry[]>;
  create(input: CreateGoalLogInput): Promise<GoalLogEntry>;
}

const MAX_STORE_ITEMS = 60;

const SEED_GOALS: GoalLogEntry[] = [
  {
    id: "seed-1",
    title: "近所の行ったことない道を月2回だけ迷子になる",
    subtitle: "Googleマップを閉じて15分歩くと、謎のうまいパン屋に出会える説を検証。",
    tags: ["私生活", "新しいことを始める", "お金をかけない", "アウトドア", "ゆるめ"],
    nickname: "さんぽ好き",
    createdAt: "2026-01-03T09:15:00.000Z",
  },
  {
    id: "seed-2",
    title: "寝る前のスマホを「充電ステーション」に隔離して8時間寝る",
    subtitle: "夜更かしSNS巡回を強制終了し、翌朝の自分に感謝される生活へ。",
    tags: ["デジタル", "健康", "何かをやめる", "インドア", "ひとり"],
    nickname: "夜ふかし卒業生",
    createdAt: "2026-01-03T06:40:00.000Z",
  },
  {
    id: "seed-3",
    title: "1回3分のプランクを「推し曲を聴く間だけ」毎日つづける",
    subtitle: "サビで震えながら腹筋を育てる。お金ゼロで体幹だけガチになる計画。",
    tags: ["スポーツ", "新しいことを始める", "お金をかけない", "肉体的", "ひとり"],
    nickname: "ゆる筋トレ民",
    createdAt: "2026-01-02T14:20:00.000Z",
  },
  {
    id: "seed-4",
    title: "毎月1回、名前も知らない食材をスーパーで買って調理する",
    subtitle: "ビーツやフェンネルに挑む食卓ガチャ。失敗してもネタになるので実質勝ち。",
    tags: ["趣味", "私生活", "新しいことを始める", "インドア", "ゆるめ"],
    nickname: "台所の冒険家",
    createdAt: "2026-01-02T11:05:00.000Z",
  },
  {
    id: "seed-5",
    title: "積読本を3冊読み切るまで新しい本を買わない（ただし図書館はセーフ）",
    subtitle: "本棚の圧を減らしつつ知的好奇心は満たす、絶妙な抜け道つきルール。",
    tags: ["勉強", "お金", "何かをやめる", "お金をかけない", "精神的"],
    nickname: "本棚パンパン",
    createdAt: "2026-01-02T03:30:00.000Z",
  },
  {
    id: "seed-6",
    title: "仕事で「それいいですね！」を1日3回、本気で言う",
    subtitle: "まずは褒め筋を鍛えて職場の空気を勝手に良くする作戦。",
    tags: ["仕事", "人間関係", "既存の何かを高める", "誰かと", "精神的"],
    nickname: "ほめ達見習い",
    createdAt: "2026-01-01T15:50:00.000Z",
  },
  {
    id: "seed-7",
    title: "年内に1回だけ「ちょっと良いホテルの朝食」をひとり占めする",
    subtitle: "ご褒美のために毎月2,000円ずつ別口座へ。優雅な朝を課金で手に入れる。",
    tags: ["お金", "私生活", "お金をかける", "ひとり", "ゆるめ"],
    nickname: "朝活あこがれ",
    createdAt: "2026-01-01T10:12:00.000Z",
  },
  {
    id: "seed-8",
    title: "気になる人を「美味しいコーヒー屋見つけた」で軽く誘える人になる",
    subtitle: "重い告白よりまずは30分のお茶。フットワークの軽さをカンストさせる。",
    tags: ["恋愛", "既存の何かを高める", "誰かと", "アウトドア"],
    nickname: "カフェ偵察隊",
    createdAt: "2026-01-01T02:00:00.000Z",
  },
];

const globalForGoals = globalThis as unknown as {
  __mygoalLogEntries?: GoalLogEntry[];
};

function getMemoryEntries(): GoalLogEntry[] {
  if (!globalForGoals.__mygoalLogEntries) {
    globalForGoals.__mygoalLogEntries = [...SEED_GOALS];
  }
  return globalForGoals.__mygoalLogEntries;
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

const inMemoryGoalsStore: GoalsStore = {
  async list(limit = 24): Promise<GoalLogEntry[]> {
    const safeLimit = Math.max(1, Math.min(limit, MAX_STORE_ITEMS));
    return getMemoryEntries().slice(0, safeLimit);
  },

  async create(input: CreateGoalLogInput): Promise<GoalLogEntry> {
    const title = cleanText(input.title, 60);
    if (!title) {
      throw new Error("目標タイトルが空です。");
    }

    const subtitle = cleanText(input.subtitle, 100);
    const nickname = cleanText(input.nickname, 20) || "名無しのチャレンジャー";
    const tags = Array.isArray(input.tags)
      ? input.tags
          .map((t) => cleanText(t, 20))
          .filter(Boolean)
          .slice(0, 6)
      : [];

    const entry: GoalLogEntry = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      subtitle,
      tags,
      nickname,
      createdAt: new Date().toISOString(),
    };

    const entries = getMemoryEntries();
    entries.unshift(entry);
    if (entries.length > MAX_STORE_ITEMS) {
      entries.length = MAX_STORE_ITEMS;
    }

    return entry;
  },
};

export const goalsStore: GoalsStore = inMemoryGoalsStore;

export async function listGoalLogs(limit?: number): Promise<GoalLogEntry[]> {
  return goalsStore.list(limit);
}

export async function addGoalLog(
  input: CreateGoalLogInput
): Promise<GoalLogEntry> {
  return goalsStore.create(input);
}

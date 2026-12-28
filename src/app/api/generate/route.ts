import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  countSelectedTags,
  flattenSelectedTags,
  sanitizeSelectedTags,
} from "@/lib/tags";
import { generateFallbackGoals } from "@/lib/fallback-goals";
import type {
  GenerateResponse,
  GoalCandidate,
  GoalVibe,
  SelectedTags,
} from "@/types/goal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const ALLOWED_VIBES: readonly GoalVibe[] = ["ゆるめ", "ほどほど", "ガチ"];

function normalizeVibe(value: unknown): GoalVibe {
  if (typeof value === "string" && ALLOWED_VIBES.includes(value as GoalVibe)) {
    return value as GoalVibe;
  }
  return "ほどほど";
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function buildPrompt(selected: SelectedTags, isOmakase: boolean): string {
  const tagLines = isOmakase
    ? "指定タグなし（おまかせモード）：ジャンル・アプローチ・条件をランダムかつ意外性のある組み合わせで自由に発想してください。"
    : [
        selected.genres.length > 0
          ? `- ジャンル: ${selected.genres.join("、")}`
          : "- ジャンル: 指定なし（自由に決めてOK）",
        selected.approaches.length > 0
          ? `- アプローチ: ${selected.approaches.join("、")}`
          : "- アプローチ: 指定なし（自由に決めてOK）",
        selected.constraints.length > 0
          ? `- 条件・制約: ${selected.constraints.join("、")}`
          : "- 条件・制約: 指定なし（自由に決めてOK）",
      ].join("\n");

  return [
    "あなたは「今年の目標、勝手に決めちゃうメーカー」のコピーライターです。",
    "ユーザーが思わずニヤッとして「これならやってみたい！」と選びたくなる「今年の目標」をちょうど4案、日本語で提案してください。",
    "",
    "【選択された要素】",
    tagLines,
    "",
    "【作成ルール】",
    "1. 実用性とユーモア・意外性が同居するキャッチーな目標にする。",
    "2. 4案はそれぞれ切り口やテンションが被らないようにバリエーションをつける（例: ゆるく続けられる案、ちょっと意外な切り口、ユニークな制約つき、少しだけ背伸びする案など）。",
    "3. 危険・違法・差別的・不快・過度な下ネタ・他者を傷つける内容は絶対に含めない。",
    "4. title はシェア画像に大きく載るため、15〜36文字程度でリズムよく簡潔に。",
    "5. subtitle はその目標のツッコミどころや最初の一歩を添える一言（20〜58文字程度）。",
    "6. tags はその案を象徴する短いタグを2〜4個（なるべく指定タグを含める）。",
    "7. vibe は「ゆるめ」「ほどほど」「ガチ」のいずれか。",
  ].join("\n");
}

function parseGeminiGoals(
  rawText: string,
  selected: SelectedTags
): GoalCandidate[] {
  const parsed = JSON.parse(rawText) as { goals?: unknown };
  if (!parsed || !Array.isArray(parsed.goals)) {
    return [];
  }

  const fallbackTagSeed = flattenSelectedTags(selected).slice(0, 3);
  const results: GoalCandidate[] = [];
  const seenTitles = new Set<string>();

  for (let i = 0; i < parsed.goals.length; i++) {
    const item = parsed.goals[i] as Record<string, unknown>;
    const title = cleanString(item?.title, 48);
    const subtitle = cleanString(item?.subtitle, 90);
    if (!title || seenTitles.has(title)) continue;
    seenTitles.add(title);

    const rawTags = Array.isArray(item?.tags)
      ? item.tags
          .map((t) => cleanString(t, 16))
          .filter(Boolean)
          .slice(0, 4)
      : [];

    results.push({
      id: `ai-${Date.now()}-${i}`,
      title,
      subtitle:
        subtitle || "まずは今日できる最小の一歩から、気楽にスタート。",
      tags: rawTags.length > 0 ? rawTags : fallbackTagSeed,
      vibe: normalizeVibe(item?.vibe),
    });

    if (results.length === 4) break;
  }

  return results;
}

export async function POST(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // 空ボディや不正JSONでも「おまかせ」として安全に処理する
    body = {};
  }

  const selected = sanitizeSelectedTags(body);
  const isOmakase = countSelectedTags(selected) === 0;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const response: GenerateResponse = {
      goals: generateFallbackGoals(selected),
      source: "fallback",
      isOmakase,
      notice:
        "現在はデモモード（APIキー未設定）でローカル候補から生成しています。",
    };
    return NextResponse.json(response);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

    const result = await ai.models.generateContent({
      model,
      contents: buildPrompt(selected, isOmakase),
      config: {
        temperature: 1.0,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            goals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  tags: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  vibe: {
                    type: Type.STRING,
                    enum: ["ゆるめ", "ほどほど", "ガチ"],
                  },
                },
                required: ["title", "subtitle", "tags", "vibe"],
              },
            },
          },
          required: ["goals"],
        },
      },
    });

    const text = result.text ?? "";
    const parsedGoals = parseGeminiGoals(text, selected);

    if (parsedGoals.length === 4) {
      const response: GenerateResponse = {
        goals: parsedGoals,
        source: "gemini",
        isOmakase,
      };
      return NextResponse.json(response);
    }

    // 4案に満たない場合はフォールバックで補完
    const backup = generateFallbackGoals(selected);
    const seen = new Set(parsedGoals.map((g) => g.title));
    const merged = [...parsedGoals];
    for (const candidate of backup) {
      if (merged.length >= 4) break;
      if (!seen.has(candidate.title)) {
        seen.add(candidate.title);
        merged.push(candidate);
      }
    }

    const response: GenerateResponse = {
      goals: merged.slice(0, 4),
      source: parsedGoals.length > 0 ? "gemini" : "fallback",
      isOmakase,
      notice:
        parsedGoals.length === 0
          ? "AIの応答形式が不安定だったため、おまかせ候補を表示しました。"
          : undefined,
    };
    return NextResponse.json(response);
  } catch (error) {
    console.error("[/api/generate] Gemini API error:", error);
    const response: GenerateResponse = {
      goals: generateFallbackGoals(selected),
      source: "fallback",
      isOmakase,
      notice:
        "AI生成が一時的に混み合っているため、おまかせ候補からお届けしています。",
    };
    return NextResponse.json(response);
  }
}

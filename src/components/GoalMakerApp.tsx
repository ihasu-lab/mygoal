"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  APPROACH_TAGS,
  CONSTRAINT_TAGS,
  GENRE_TAGS,
  TAG_GROUPS,
  countSelectedTags,
  pickRandomItems,
} from "@/lib/tags";
import type {
  GenerateResponse,
  GoalCandidate,
  GoalLogEntry,
  GoalVibe,
  SelectedTags,
} from "@/types/goal";

type Step = "input" | "results" | "confirmed";

interface GoalMakerAppProps {
  initialGoals: GoalLogEntry[];
}

const EMPTY_TAGS: SelectedTags = {
  genres: [],
  approaches: [],
  constraints: [],
};

const LOADING_MESSAGES = [
  "選んだタグと今年の運勢をかき混ぜ中…",
  "ちょうどいい無茶ぶりと実用性を調合中…",
  "思わずニヤッとする目標を4案ひねり出し中…",
  "三日坊主になりにくい絶妙なラインを探し中…",
];

function vibeBadgeStyle(vibe: GoalVibe): string {
  switch (vibe) {
    case "ゆるめ":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ガチ":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

function formatLogDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${month}/${day} ${hours}:${minutes}`;
}

export default function GoalMakerApp({ initialGoals }: GoalMakerAppProps) {
  const [step, setStep] = useState<Step>("input");
  const [selectedTags, setSelectedTags] = useState<SelectedTags>(EMPTY_TAGS);
  const [candidates, setCandidates] = useState<GoalCandidate[]>([]);
  const [generateSource, setGenerateSource] = useState<
    "gemini" | "fallback" | null
  >(null);
  const [generateNotice, setGenerateNotice] = useState<string | null>(null);
  const [isOmakaseResult, setIsOmakaseResult] = useState<boolean>(false);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [nickname, setNickname] = useState<string>("");
  const [confirmedGoal, setConfirmedGoal] = useState<GoalCandidate | null>(
    null
  );
  const [confirmedNickname, setConfirmedNickname] = useState<string>("");
  const [isSavingGoal, setIsSavingGoal] = useState<boolean>(false);
  const [latestCreatedLogId, setLatestCreatedLogId] = useState<string | null>(
    null
  );

  const [isImageLoading, setIsImageLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  const [goalLogs, setGoalLogs] = useState<GoalLogEntry[]>(initialGoals);
  const [isRefreshingLogs, setIsRefreshingLogs] = useState<boolean>(false);

  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const totalSelectedCount = useMemo(
    () => countSelectedTags(selectedTags),
    [selectedTags]
  );

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const ogImageUrl = useMemo(() => {
    if (!confirmedGoal) return "";
    const params = new URLSearchParams();
    params.set("goal", confirmedGoal.title);
    if (confirmedGoal.subtitle) params.set("sub", confirmedGoal.subtitle);
    if (confirmedGoal.tags.length > 0) {
      params.set("tags", confirmedGoal.tags.slice(0, 4).join(","));
    }
    if (confirmedNickname.trim()) {
      params.set("name", confirmedNickname.trim());
    }
    return `/api/og?${params.toString()}`;
  }, [confirmedGoal, confirmedNickname]);

  const scrollToTop = () => {
    topAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleTag = (category: keyof SelectedTags, tag: string) => {
    setSelectedTags((prev) => {
      const current = prev[category];
      const next = current.includes(tag)
        ? current.filter((t) => t !== tag)
        : [...current, tag];
      return { ...prev, [category]: next };
    });
  };

  const handleRandomPickTags = () => {
    setSelectedTags({
      genres: pickRandomItems(GENRE_TAGS, 2),
      approaches: pickRandomItems(APPROACH_TAGS, 1),
      constraints: pickRandomItems(CONSTRAINT_TAGS, 2),
    });
  };

  const handleClearTags = () => {
    setSelectedTags(EMPTY_TAGS);
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    setGenerateSource(null);
    setGenerateNotice(null);
    setIsGenerating(true);
    setLoadingMsgIdx(0);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedTags),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as GenerateResponse;
      if (!Array.isArray(data.goals) || data.goals.length === 0) {
        throw new Error("Empty goals response");
      }

      setCandidates(data.goals);
      setGenerateSource(data.source === "gemini" ? "gemini" : "fallback");
      setIsOmakaseResult(Boolean(data.isOmakase));
      setGenerateNotice(data.source === "fallback" ? (data.notice ?? null) : null);
      setStep("results");
      scrollToTop();
    } catch {
      setErrorMessage(
        "目標の生成中に通信エラーが発生しました。時間をおいてもう一度お試しください。"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmGoal = async (candidate: GoalCandidate) => {
    if (isSavingGoal) return;
    setErrorMessage(null);
    setIsSavingGoal(true);

    const trimmedName = nickname.trim().slice(0, 20);
    setConfirmedGoal(candidate);
    setConfirmedNickname(trimmedName);
    setIsImageLoading(true);
    setCopiedText(false);

    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: candidate.title,
          subtitle: candidate.subtitle,
          tags: candidate.tags,
          nickname: trimmedName || undefined,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { goal: GoalLogEntry };
        if (data.goal) {
          setLatestCreatedLogId(data.goal.id);
          setGoalLogs((prev) => [
            data.goal,
            ...prev.filter((item) => item.id !== data.goal.id),
          ]);
        }
      } else {
        // サーバー保存に失敗してもクライアント側Stateへフォールバック反映
        const localEntry: GoalLogEntry = {
          id: `local-${Date.now()}`,
          title: candidate.title,
          subtitle: candidate.subtitle,
          tags: candidate.tags,
          nickname: trimmedName || "名無しのチャレンジャー",
          createdAt: new Date().toISOString(),
        };
        setLatestCreatedLogId(localEntry.id);
        setGoalLogs((prev) => [localEntry, ...prev]);
      }
    } catch {
      const localEntry: GoalLogEntry = {
        id: `local-${Date.now()}`,
        title: candidate.title,
        subtitle: candidate.subtitle,
        tags: candidate.tags,
        nickname: trimmedName || "名無しのチャレンジャー",
        createdAt: new Date().toISOString(),
      };
      setLatestCreatedLogId(localEntry.id);
      setGoalLogs((prev) => [localEntry, ...prev]);
    } finally {
      setIsSavingGoal(false);
      setStep("confirmed");
      scrollToTop();
    }
  };

  const handleDownloadImage = async () => {
    if (!ogImageUrl || isDownloading) return;
    setIsDownloading(true);
    try {
      const res = await fetch(ogImageUrl);
      if (!res.ok) throw new Error("download failed");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "my-goal.png";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(ogImageUrl, "_blank", "noopener,noreferrer");
    } finally {
      setIsDownloading(false);
    }
  };

  const buildShareUrl = (): string => {
    if (!confirmedGoal) return "";
    const shareUrl = new URL(window.location.origin);
    shareUrl.searchParams.set("goal", confirmedGoal.title);
    if (confirmedGoal.subtitle) {
      shareUrl.searchParams.set("sub", confirmedGoal.subtitle);
    }
    if (confirmedGoal.tags.length > 0) {
      shareUrl.searchParams.set(
        "tags",
        confirmedGoal.tags.slice(0, 4).join(",")
      );
    }
    if (confirmedNickname.trim()) {
      shareUrl.searchParams.set("name", confirmedNickname.trim());
    }
    return shareUrl.toString();
  };

  const buildShareText = (includeUrl: boolean): string => {
    if (!confirmedGoal) return "";
    const trimmedName = confirmedNickname.trim();
    const headerLine = trimmedName
      ? `${trimmedName}の今年の目標、勝手に決まりました🎯`
      : "今年の目標、勝手に決まりました🎯";

    const lines = [headerLine, `「${confirmedGoal.title}」`];
    if (confirmedGoal.subtitle) {
      lines.push("", confirmedGoal.subtitle);
    }
    lines.push("", "#今年の目標メーカー #今年の目標");
    if (includeUrl) {
      lines.push(buildShareUrl());
    }
    return lines.join("\n");
  };

  const handleShareToX = () => {
    if (!confirmedGoal) return;
    const shareText = buildShareText(false);
    const shareUrl = buildShareUrl();

    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      shareText
    )}&url=${encodeURIComponent(shareUrl)}`;

    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const handleShareToThreads = () => {
    if (!confirmedGoal) return;
    const threadsText = buildShareText(true);
    const intentUrl = `https://www.threads.net/intent/post?text=${encodeURIComponent(
      threadsText
    )}`;

    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyText = async () => {
    if (!confirmedGoal) return;
    const text = buildShareText(true);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2200);
    } catch {
      setErrorMessage("クリップボードへのコピーに失敗しました。");
    }
  };

  const handleRefreshLogs = async () => {
    setIsRefreshingLogs(true);
    try {
      const res = await fetch("/api/goals", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { goals: GoalLogEntry[] };
        if (Array.isArray(data.goals)) {
          setGoalLogs(data.goals);
        }
      }
    } catch {
      // ネットワーク失敗時は既存表示を維持
    } finally {
      setIsRefreshingLogs(false);
    }
  };

  const stepItems: { id: Step; num: string; label: string }[] = [
    { id: "input", num: "1", label: "要素を選ぶ" },
    { id: "results", num: "2", label: "4案から選ぶ" },
    { id: "confirmed", num: "3", label: "決定＆シェア" },
  ];

  const currentStepIndex = stepItems.findIndex((s) => s.id === step);

  return (
    <div ref={topAnchorRef} className="min-h-screen pb-16">
      {/* Decorative top stripe */}
      <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500" />

      <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-10">
        {/* Header */}
        <header className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
            <span>🎯</span>
            <span>目標ジェネレーター</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
            今年の目標、
            <span className="text-orange-600">勝手に決めちゃう</span>
            メーカー
            <span className="ml-1 text-base font-bold text-stone-400">
              （仮）
            </span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            考えるのが面倒な今年の目標を、タグの組み合わせと偶然のノリで4案まとめて提案します。
          </p>
        </header>

        {/* Stepper */}
        <nav
          aria-label="ステップ進行"
          className="mt-6 flex items-center justify-between rounded-2xl border border-stone-200/80 bg-white px-3 py-2.5 shadow-xs sm:px-5"
        >
          {stepItems.map((item, index) => {
            const isActive = item.id === step;
            const isCompleted = index < currentStepIndex;
            return (
              <div
                key={item.id}
                className="flex flex-1 items-center justify-center gap-1.5"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isActive
                      ? "bg-orange-600 text-white"
                      : isCompleted
                        ? "bg-orange-100 text-orange-700"
                        : "bg-stone-100 text-stone-400"
                  }`}
                >
                  {isCompleted ? "✓" : item.num}
                </span>
                <span
                  className={`text-xs font-bold sm:text-sm ${
                    isActive
                      ? "text-stone-900"
                      : isCompleted
                        ? "text-orange-700"
                        : "text-stone-400"
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </nav>

        {/* Error banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {errorMessage}
          </div>
        )}

        {/* Main Card */}
        <main className="mt-5 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-sm sm:p-6">
          {/* STEP 1: INPUT */}
          {step === "input" && (
            <div className="animate-pop-in space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-orange-50/70 px-4 py-3">
                <p className="text-xs font-medium leading-relaxed text-orange-950 sm:text-sm">
                  {totalSelectedCount === 0 ? (
                    <>
                      タグはすべて任意です。未選択のまま押すと
                      <strong className="font-bold text-orange-700">
                        「おまかせ（全ランダム）」
                      </strong>
                      で生成します！
                    </>
                  ) : (
                    <>
                      現在{" "}
                      <strong className="font-extrabold text-orange-700">
                        {totalSelectedCount}個
                      </strong>{" "}
                      のタグを選択中です。
                    </>
                  )}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRandomPickTags}
                    disabled={isGenerating}
                    className="min-h-[36px] rounded-full border border-orange-300 bg-white px-3 py-1 text-xs font-bold text-orange-700 transition hover:bg-orange-100 active:scale-95 disabled:opacity-50"
                  >
                    🎲 ランダム選択
                  </button>
                  {totalSelectedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearTags}
                      disabled={isGenerating}
                      className="min-h-[36px] rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-bold text-stone-600 transition hover:bg-stone-100 active:scale-95 disabled:opacity-50"
                    >
                      クリア
                    </button>
                  )}
                </div>
              </div>

              {TAG_GROUPS.map((group) => {
                const chosen = selectedTags[group.key];
                return (
                  <section key={group.key} className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-sm font-extrabold text-stone-900 sm:text-base">
                        {group.label}
                        {chosen.length > 0 && (
                          <span className="ml-2 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-700">
                            {chosen.length}
                          </span>
                        )}
                      </h2>
                      <span className="text-xs text-stone-500">
                        {group.description}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {group.tags.map((tag) => {
                        const isSelected = chosen.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleTag(group.key, tag)}
                            aria-pressed={isSelected}
                            disabled={isGenerating}
                            className={`min-h-[42px] cursor-pointer rounded-full border px-3.5 py-2 text-sm font-bold transition-all active:scale-95 disabled:opacity-60 ${
                              isSelected
                                ? "border-orange-500 bg-orange-600 text-white shadow-xs"
                                : "border-stone-200 bg-stone-50 text-stone-700 hover:border-orange-300 hover:bg-orange-50/60"
                            }`}
                          >
                            {isSelected ? `✓ ${tag}` : tag}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              {/* Generate CTA */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 px-6 py-3.5 text-base font-extrabold text-white shadow-md shadow-orange-200 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80"
                >
                  {isGenerating ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>目標を4案つくっています…</span>
                    </>
                  ) : totalSelectedCount === 0 ? (
                    <span>✨ おまかせで目標を4案生成する</span>
                  ) : (
                    <span>✨ この条件で目標を4案生成する</span>
                  )}
                </button>

                {isGenerating && (
                  <p className="mt-3 text-center text-xs font-bold text-orange-700">
                    {LOADING_MESSAGES[loadingMsgIdx]}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: RESULTS (4 CANDIDATES) */}
          {step === "results" && (
            <div className="animate-pop-in space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-stone-900">
                    今年の目標、4案できました！
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {isOmakaseResult
                      ? "おまかせランダム生成モードで提案しています。"
                      : "選んだタグをベースに4つの切り口で提案しています。"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("input")}
                  disabled={isGenerating || isSavingGoal}
                  className="min-h-[38px] cursor-pointer rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-600 transition hover:bg-stone-50"
                >
                  ← タグを選び直す
                </button>
              </div>

              {generateSource === "fallback" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  ℹ️{" "}
                  {generateNotice ||
                    "現在はデモモードでローカル候補から生成しています。"}
                </div>
              )}

              {/* Optional Nickname before finalizing */}
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <label
                  htmlFor="nickname-input"
                  className="block text-xs font-bold text-stone-700"
                >
                  ニックネーム（任意・シェア画像とみんなのログに表示）
                </label>
                <input
                  id="nickname-input"
                  type="text"
                  maxLength={20}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="未入力なら「名無しのチャレンジャー」になります"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* 4 Goal Cards */}
              <div className="grid grid-cols-1 gap-3.5">
                {candidates.map((item, idx) => (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between rounded-2xl border-2 border-stone-100 bg-white p-4 shadow-xs transition hover:border-orange-300 hover:bg-orange-50/20"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                          案 {idx + 1}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${vibeBadgeStyle(
                            item.vibe
                          )}`}
                        >
                          {item.vibe}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-base font-extrabold leading-snug text-stone-900 sm:text-lg">
                        {item.title}
                      </h3>

                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600 sm:text-sm">
                        {item.subtitle}
                      </p>

                      {item.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-orange-700"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => handleConfirmGoal(item)}
                        disabled={isSavingGoal || isGenerating}
                        className="min-h-[44px] w-full cursor-pointer rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60"
                      >
                        {isSavingGoal
                          ? "決定＆ログへ登録中…"
                          : "🎯 この目標に決定する！"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Regenerate */}
              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating || isSavingGoal}
                  className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-extrabold text-orange-800 transition hover:bg-orange-100 active:scale-[0.99] disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-600 border-t-transparent" />
                      <span>別の4案を考え中…</span>
                    </>
                  ) : (
                    <span>🔄 同じ条件でもう一度ガチャを回す</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CONFIRMED & SHARE */}
          {step === "confirmed" && confirmedGoal && (
            <div className="animate-pop-in space-y-5">
              <div className="text-center">
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                  <span>🎉</span>
                  <span>みんなの目標ログにも登録されました！</span>
                </div>
                <h2 className="mt-2.5 text-xl font-extrabold text-stone-900 sm:text-2xl">
                  今年の目標、決定！
                </h2>
              </div>

              {/* Confirmed goal summary box */}
              <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/50 p-4 text-center">
                <p className="text-lg font-extrabold leading-snug text-stone-900 sm:text-xl">
                  「{confirmedGoal.title}」
                </p>
                {confirmedGoal.subtitle && (
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600 sm:text-sm">
                    {confirmedGoal.subtitle}
                  </p>
                )}
                {confirmedGoal.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {confirmedGoal.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-orange-700 shadow-2xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* OGP Share Image Preview (1200x630) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-stone-700">
                    シェア画像プレビュー（1200×630px）
                  </span>
                  <a
                    href={ogImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-orange-600 underline decoration-orange-300 underline-offset-2 hover:text-orange-700"
                  >
                    別タブで開く
                  </a>
                </div>

                <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-2xl border border-stone-200 bg-orange-50/40 shadow-sm">
                  {isImageLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-orange-50/90 text-xs font-bold text-orange-700">
                      <span className="h-6 w-6 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                      <span>シェア画像を生成中…</span>
                    </div>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ogImageUrl}
                    alt={`今年の目標：${confirmedGoal.title}`}
                    onLoad={() => setIsImageLoading(false)}
                    onError={() => setIsImageLoading(false)}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Share & Save Action Buttons */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleShareToX}
                  className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stone-900 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-stone-800 active:scale-[0.99]"
                >
                  <span>𝕏</span>
                  <span>Xでシェア</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareToThreads}
                  className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-stone-900 bg-white px-4 py-3 text-sm font-extrabold text-stone-900 transition hover:bg-stone-100 active:scale-[0.99]"
                >
                  <span>@</span>
                  <span>Threadsで投稿</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDownloadImage}
                  disabled={isDownloading}
                  className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-orange-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60"
                >
                  <span>🖼️</span>
                  <span>
                    {isDownloading ? "保存準備中…" : "シェア画像を保存（PNG）"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyText}
                  className="flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100"
                >
                  <span>
                    {copiedText
                      ? "✓ 投稿文をコピーしました！"
                      : "📋 投稿文＋URLをコピー"}
                  </span>
                </button>
              </div>

              {/* Step Back / Restart */}
              <div className="flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row">
                {candidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStep("results");
                      scrollToTop();
                    }}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
                  >
                    ← 他の4案を見直す
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStep("input");
                    setConfirmedGoal(null);
                    scrollToTop();
                  }}
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-800 transition hover:bg-orange-100"
                >
                  ✨ 最初からもう1回つくる
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Public Goals Log Section */}
        <section aria-labelledby="public-logs-heading" className="mt-10">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="public-logs-heading"
                className="text-lg font-extrabold text-stone-900"
              >
                みんなの目標ログ
              </h2>
              <p className="text-xs text-stone-500">
                みんなが勝手に決めちゃった今年の目標（最新 {goalLogs.length} 件）
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshLogs}
              disabled={isRefreshingLogs}
              className="min-h-[36px] cursor-pointer rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-bold text-stone-600 transition hover:bg-stone-50 disabled:opacity-50"
            >
              {isRefreshingLogs ? "更新中…" : "↻ 更新"}
            </button>
          </div>

          <div className="mt-3.5 space-y-3">
            {goalLogs.map((entry) => {
              const isJustCreated = entry.id === latestCreatedLogId;
              return (
                <article
                  key={entry.id}
                  className={`rounded-2xl border bg-white p-4 shadow-2xs transition ${
                    isJustCreated
                      ? "border-orange-400 ring-2 ring-orange-100"
                      : "border-stone-200/80"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isJustCreated && (
                        <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                          あなたの目標
                        </span>
                      )}
                      <span className="text-xs font-bold text-stone-600">
                        {entry.nickname}
                      </span>
                    </div>
                    <time
                      dateTime={entry.createdAt}
                      className="text-[11px] font-medium text-stone-400"
                    >
                      {formatLogDate(entry.createdAt)}
                    </time>
                  </div>

                  <h3 className="mt-1.5 text-sm font-extrabold leading-snug text-stone-900 sm:text-base">
                    {entry.title}
                  </h3>

                  {entry.subtitle && (
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">
                      {entry.subtitle}
                    </p>
                  )}

                  {entry.tags.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {entry.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-12 border-t border-stone-200/70 pt-6 text-center text-xs text-stone-400">
          今年の目標、勝手に決めちゃうメーカー（仮）
        </footer>
      </div>
    </div>
  );
}

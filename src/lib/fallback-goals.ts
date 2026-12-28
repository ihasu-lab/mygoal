import type { GoalCandidate, GoalVibe, SelectedTags } from "@/types/goal";
import {
  APPROACH_TAGS,
  CONSTRAINT_TAGS,
  GENRE_TAGS,
  flattenSelectedTags,
  pickRandomItems,
} from "@/lib/tags";

interface FallbackTemplate {
  title: string;
  subtitle: string;
  tags: string[];
  vibe: GoalVibe;
}

const FALLBACK_POOL: readonly FallbackTemplate[] = [
  {
    title: "週に1回、スマホを持たずに近所を30分だけ徘徊する",
    subtitle: "デジタルデトックス兼ご近所探検。見たことない自販機を見つけたら勝ち。",
    tags: ["デジタル", "健康", "何かをやめる", "お金をかけない", "アウトドア", "ゆるめ", "ひとり"],
    vibe: "ゆるめ",
  },
  {
    title: "毎朝コップ1杯の水を飲んだら自分を大げさに褒める",
    subtitle: "ハードルを地面の下まで下げることで、365日連続達成の快感を味わう作戦。",
    tags: ["健康", "私生活", "新しいことを始める", "お金をかけない", "精神的", "ゆるめ", "ひとり"],
    vibe: "ゆるめ",
  },
  {
    title: "「いつかやる」フォルダを全部消して、今日15分だけ手を動かす",
    subtitle: "先延ばしグセを断捨離。15分タイマーが鳴ったら堂々とやめてOKルール。",
    tags: ["仕事", "デジタル", "何かをやめる", "インドア", "精神的", "ひとり"],
    vibe: "ほどほど",
  },
  {
    title: "今年中に「得意料理」を1品だけプロ並みに仕上げる",
    subtitle: "オムライスでも麻婆豆腐でもOK。レシピを研究しまくって誰かに振る舞う。",
    tags: ["趣味", "私生活", "既存の何かを高める", "インドア", "ガチ", "誰かと"],
    vibe: "ガチ",
  },
  {
    title: "コンビニの「なんとなく買い」を月3回だけ我慢して貯金箱へ",
    subtitle: "年末に開けたらちょっと良い焼肉くらい行けるはずの、ゆる節約チャレンジ。",
    tags: ["お金", "私生活", "何かをやめる", "お金をかけない", "ゆるめ", "ひとり"],
    vibe: "ゆるめ",
  },
  {
    title: "月1回、普段は絶対に読まないジャンルの本を1冊だけつまみ食い",
    subtitle: "図鑑でも古典でもOK。会話の引き出しが急に謎の方向へ広がる。",
    tags: ["勉強", "趣味", "新しいことを始める", "インドア", "精神的", "ひとり"],
    vibe: "ほどほど",
  },
  {
    title: "エレベーターを1日1回だけ階段にして「名もなき登山」をする",
    subtitle: "ジム代ゼロで脚力をじわじわ底上げ。3階くらいから始めると続く。",
    tags: ["スポーツ", "健康", "新しいことを始める", "お金をかけない", "肉体的", "ゆるめ", "ひとり"],
    vibe: "ゆるめ",
  },
  {
    title: "年内に1回、気になってたアクティビティに課金して体験してみる",
    subtitle: "ボルダリング、陶芸、乗馬など「いつかやりたい」を今年回収する。",
    tags: ["スポーツ", "趣味", "新しいことを始める", "お金をかける", "アウトドア", "肉体的"],
    vibe: "ほどほど",
  },
  {
    title: "昔の友人に「元気？」とスタンプ1個だけ送る月間を年3回つくる",
    subtitle: "疎遠になりかけた縁をゆるく再接続。返事が来たらそのままランチへ。",
    tags: ["人間関係", "恋愛", "既存の何かを高める", "お金をかけない", "誰かと", "ゆるめ"],
    vibe: "ゆるめ",
  },
  {
    title: "仕事の定時後15分だけ「自分のための実験タイム」を死守する",
    subtitle: "業務効率化ツールを作るもよし、資格の1問を解くもよし。年末に差がつく。",
    tags: ["仕事", "勉強", "既存の何かを高める", "インドア", "ガチ", "ひとり"],
    vibe: "ガチ",
  },
  {
    title: "通知バッジが赤いアプリを全部オフにして心の静けさを取り戻す",
    subtitle: "スマホに呼ばれて生きるのはもう卒業。自分から見に行くスタイルへ。",
    tags: ["デジタル", "私生活", "何かをやめる", "お金をかけない", "精神的", "インドア", "ひとり"],
    vibe: "ゆるめ",
  },
  {
    title: "初対面の人に「ひとつだけ質問する」を今年の密かなミッションにする",
    subtitle: "聞き上手ポジションを勝手に獲得。恋愛でも仕事でも好感度が上がる。",
    tags: ["人間関係", "恋愛", "仕事", "新しいことを始める", "誰かと", "精神的"],
    vibe: "ほどほど",
  },
  {
    title: "1年間で「合計100km」歩く・走る（月8.4kmなら意外と余裕）",
    subtitle: "一気に頑張らず累計で攻める。達成した日は盛大にビールかスイーツを解禁。",
    tags: ["スポーツ", "健康", "既存の何かを高める", "お金をかけない", "アウトドア", "肉体的", "ガチ"],
    vibe: "ガチ",
  },
  {
    title: "毎月1つだけ「生活の小さなストレス」をお金で解決してみる",
    subtitle: "切れ味のいいハサミ、絡まないケーブルなど、QOL爆上がり投資リストを作る。",
    tags: ["お金", "私生活", "新しいことを始める", "お金をかける", "インドア", "ゆるめ"],
    vibe: "ゆるめ",
  },
  {
    title: "週末のどちらか午前中だけ「カフェで1時間ひとり会議」を開く",
    subtitle: "今週よかったことを3つ書くだけ。意外とメンタルが整って仕事も進む。",
    tags: ["仕事", "勉強", "私生活", "新しいことを始める", "お金をかける", "精神的", "ひとり"],
    vibe: "ほどほど",
  },
  {
    title: "気になっていた人と「季節のイベント」を1回だけ一緒に攻略する",
    subtitle: "花見、花火、イルミネーション。理由があると誘いやすさが3倍になる。",
    tags: ["恋愛", "人間関係", "新しいことを始める", "アウトドア", "誰かと", "ゆるめ"],
    vibe: "ほどほど",
  },
  {
    title: "SNSの愚痴や比較タイムをやめて、代わりに「今日の3点褒め」をメモ",
    subtitle: "自分のご機嫌を自分で取る技術をガチで磨く1年にする。",
    tags: ["デジタル", "健康", "何かをやめる", "精神的", "インドア", "ひとり"],
    vibe: "ほどほど",
  },
  {
    title: "誰かと一緒に「10分ストレッチ部」をLINEでゆるく結成する",
    subtitle: "やったらスタンプを押すだけ。サボり防止と体の柔らかさを同時にゲット。",
    tags: ["スポーツ", "健康", "人間関係", "新しいことを始める", "お金をかけない", "肉体的", "誰かと", "ゆるめ"],
    vibe: "ゆるめ",
  },
  {
    title: "サブスクを全部棚卸しして、浮いたお金で「推し活・趣味枠」を作る",
    subtitle: "惰性の出費をワクワクする出費に付け替える、痛みのない家計改革。",
    tags: ["お金", "趣味", "デジタル", "何かをやめる", "インドア", "ひとり"],
    vibe: "ほどほど",
  },
  {
    title: "年内に1回、知らない街の銭湯か温泉まで日帰り遠征する",
    subtitle: "非日常をサクッと摂取。湯上がりのフルーツ牛乳までが目標です。",
    tags: ["趣味", "健康", "私生活", "新しいことを始める", "お金をかける", "アウトドア", "肉体的", "ゆるめ"],
    vibe: "ゆるめ",
  },
  {
    title: "英語でもプログラミングでも「毎日5分だけ」触って連続記録を伸ばす",
    subtitle: "1時間やろうとすると3日で終わる。5分なら歯磨きレベルで続く。",
    tags: ["勉強", "デジタル", "既存の何かを高める", "お金をかけない", "インドア", "ひとり", "ガチ"],
    vibe: "ガチ",
  },
  {
    title: "「まあいっか」と声に出す回数を増やし、完璧主義をちょっと卒業する",
    subtitle: "60点で提出する勇気を身につけると、なぜか人生の回転率が上がる。",
    tags: ["仕事", "私生活", "何かをやめる", "精神的", "ゆるめ", "ひとり"],
    vibe: "ゆるめ",
  },
];

function buildTagLabelList(
  templateTags: string[],
  selectedFlat: string[]
): string[] {
  const merged: string[] = [];
  const seen = new Set<string>();

  for (const tag of selectedFlat) {
    if (templateTags.includes(tag) && !seen.has(tag)) {
      seen.add(tag);
      merged.push(tag);
    }
  }
  for (const tag of templateTags) {
    if (!seen.has(tag)) {
      seen.add(tag);
      merged.push(tag);
    }
    if (merged.length >= 4) break;
  }
  return merged.slice(0, 4);
}

export function generateFallbackGoals(selected: SelectedTags): GoalCandidate[] {
  const flatSelected = flattenSelectedTags(selected);
  const isOmakase = flatSelected.length === 0;

  // おまかせ時はランダムにタグの傾向を少しだけ混ぜて多様性を出す
  const targetTags = isOmakase
    ? [
        ...pickRandomItems(GENRE_TAGS, 2),
        ...pickRandomItems(APPROACH_TAGS, 1),
        ...pickRandomItems(CONSTRAINT_TAGS, 2),
      ]
    : flatSelected;

  const scored = FALLBACK_POOL.map((item) => {
    const matchCount = targetTags.reduce(
      (acc, tag) => acc + (item.tags.includes(tag) ? 1 : 0),
      0
    );
    // ランダムゆらぎを加えて毎回違う4案が出やすくする
    const jitter = Math.random() * 1.4;
    return { item, score: matchCount * 2 + jitter };
  }).sort((a, b) => b.score - a.score);

  // 上位候補から雰囲気（vibe）が偏りすぎないように4件選ぶ
  const picked: FallbackTemplate[] = [];
  const usedTitles = new Set<string>();

  for (const { item } of scored) {
    if (picked.length >= 4) break;
    if (usedTitles.has(item.title)) continue;
    usedTitles.add(item.title);
    picked.push(item);
  }

  return picked.map((item, idx) => ({
    id: `fallback-${Date.now()}-${idx}`,
    title: item.title,
    subtitle: item.subtitle,
    tags: buildTagLabelList(item.tags, flatSelected),
    vibe: item.vibe,
  }));
}

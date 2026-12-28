---

### `AGENTS.md`

```markdown
# AGENTS.md — 開発エージェント向け指示書

このリポジトリは **Next.js (App Router) + TypeScript + Tailwind CSS + Gemini API + next/og** で構築する Web アプリ「今年の目標、勝手に決めちゃうメーカー（仮）」です。
実装時は必ず `SPEC.md` を参照し、以下のルールを守ってください。

## 1. 基本方針
- **シンプル・軽量・1ページ完結**: 過剰な抽象化や不要な外部ライブラリの追加を避け、数日で作って触れるMVPを優先する。
- **スマホファースト**: `375px` 幅の画面（iPhone）を基準に、タグのタップ領域・余白・文字サイズを最適化する。
- **日本語UI**: 画面上のラベル、プレースホルダー、エラーメッセージ、ローディング演出はすべて自然な日本語にする。

## 2. 実装ルール
- **Gemini API 連携 (`/api/generate`)**:
  - APIキーは `process.env.GEMINI_API_KEY` をサーバーサイド（Route Handler）でのみ参照し、クライアントには絶対に露出させない。
  - Structured Outputs または JSON 出力を強制し、パース失敗時や APIキー未設定時でもアプリがクラッシュせず、丁寧なエラー表示またはローカルフォールバックが動作するようにする。
- **OGP / シェア画像生成 (`/api/og`)**:
  - `next/og` の `ImageResponse` を使用する。
  - 日本語テキストを確実に描画できるよう、必要に応じて `Noto Sans JP` フォントを fetch して `fonts` オプションに渡すか、文字化けしない構成にする。
  - クエリパラメータが長すぎる場合や未指定の場合でも落ちないようデフォルト値と文字数トリムを入れる。
- **データアクセス層の分離**:
  - 「みんなの目標ログ」の取得・保存は `src/lib/goals-store.ts` に閉じ込め、後から Supabase や Upstash Redis に差し替えやすくする。
  - 初期状態ではモックシードデータ（6〜8件）を返し、確定時に新規追加されるようにする。

## 3. ディレクトリ構成の目安
- `src/app/page.tsx` — メインページ（入力／結果／確定の3ステップ切り替え）
- `src/app/api/generate/route.ts` — Gemini API で目標4案を生成するエンドポイント
- `src/app/api/goals/route.ts` — みんなの目標ログ取得 (`GET`) / 保存 (`POST`) エンドポイント
- `src/app/api/og/route.ts` — 1200×630px シェア画像を生成するエンドポイント
- `src/lib/tags.ts` — タグ定義定数
- `src/lib/goals-store.ts` — ログ保存・シードデータ管理
- `src/types/goal.ts` — 型定義

## 4. 品質チェック
実装完了後は以下を必ず実行し、エラーゼロを確認すること。
1. `npm run build`（型チェック・Next.jsビルド通過）
2. 主要フローの自己確認（タグ未選択での生成 → 結果表示 → 確定 → シェア画像URL生成 → ログ反映）
import { NextResponse } from "next/server";
import { addGoalLog, listGoalLogs } from "@/lib/goals-store";
import type { CreateGoalLogInput } from "@/types/goal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = Number(searchParams.get("limit") ?? "24");
    const limit = Number.isFinite(limitParam) ? limitParam : 24;
    const goals = await listGoalLogs(limit);

    return NextResponse.json(
      { goals },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/goals] error:", error);
    return NextResponse.json(
      { error: "みんなの目標ログの読み込みに失敗しました。" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: CreateGoalLogInput;
  try {
    body = (await request.json()) as CreateGoalLogInput;
  } catch {
    return NextResponse.json(
      { error: "リクエスト形式が正しくありません。" },
      { status: 400 }
    );
  }

  if (!body || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "目標のテキストを入力してください。" },
      { status: 400 }
    );
  }

  try {
    const created = await addGoalLog({
      title: body.title,
      subtitle: body.subtitle,
      tags: body.tags,
      nickname: body.nickname,
    });

    return NextResponse.json({ goal: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/goals] error:", error);
    return NextResponse.json(
      { error: "目標ログの保存に失敗しました。" },
      { status: 500 }
    );
  }
}

import type { Metadata } from "next";
import { listGoalLogs } from "@/lib/goals-store";
import GoalMakerApp from "@/components/GoalMakerApp";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const goal = getSingleParam(params.goal)?.trim();

  if (!goal) {
    return {};
  }

  const sub = getSingleParam(params.sub)?.trim() ?? "";
  const tags = getSingleParam(params.tags)?.trim() ?? "";
  const name = getSingleParam(params.name)?.trim() ?? "";

  const ogParams = new URLSearchParams();
  ogParams.set("goal", goal.slice(0, 60));
  if (sub) ogParams.set("sub", sub.slice(0, 85));
  if (tags) ogParams.set("tags", tags.slice(0, 80));
  if (name) ogParams.set("name", name.slice(0, 18));

  const ogUrl = `/api/og?${ogParams.toString()}`;
  const title = `「${goal.slice(0, 40)}」｜今年の目標、勝手に決めちゃうメーカー（仮）`;
  const description =
    sub || "今年の目標、勝手に決めちゃうメーカー（仮）で決定した目標です！";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: goal,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function HomePage() {
  const initialGoals = await listGoalLogs(24);

  return <GoalMakerApp initialGoals={initialGoals} />;
}

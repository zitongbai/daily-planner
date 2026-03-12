import type { DatabaseSync } from "node:sqlite";

import { listItems } from "../storage/repos/items.js";
import type { PlannerItem } from "../storage/schema.js";

function scoreDailyCandidate(item: PlannerItem, nowTs: number): number {
  let score = item.priority * 10;

  if (item.dueAt) {
    const dueTs = Date.parse(item.dueAt);
    if (!Number.isNaN(dueTs) && dueTs <= nowTs + 24 * 60 * 60 * 1000) {
      score += 50;
    }
  }

  if (!item.lastProgressAt) {
    score += 20;
  } else {
    const staleDays = (nowTs - Date.parse(item.lastProgressAt)) / (24 * 60 * 60 * 1000);
    if (staleDays >= 7) {
      score += 15;
    }
  }

  if (item.type === "goal" || item.type === "project") {
    score += 5;
  }

  return score;
}

export async function buildDailyPlanningContext(args: {
  db: DatabaseSync;
  now: string;
}): Promise<{
  maxSuggestedItems: number;
  suggestedItems: PlannerItem[];
}> {
  const nowTs = Date.parse(args.now);
  const items = (await listItems(args.db)).filter((item) => item.status === "active");

  const suggestedItems = items
    .slice()
    .sort((left, right) => scoreDailyCandidate(right, nowTs) - scoreDailyCandidate(left, nowTs))
    .slice(0, 4);

  return {
    maxSuggestedItems: 4,
    suggestedItems
  };
}

export const plannerGetDailyContextTool = {
  id: "planner_get_daily_context",
  description: "Build a concise list of the most relevant planner items for today."
};

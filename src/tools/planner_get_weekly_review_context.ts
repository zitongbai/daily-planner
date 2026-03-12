import type { DatabaseSync } from "node:sqlite";

import { listCheckins } from "../storage/repos/checkins.js";
import { listItems } from "../storage/repos/items.js";

export async function buildWeeklyReviewContext(args: {
  db: DatabaseSync;
}): Promise<{
  activeItems: number;
  completedItems: number;
  recentCheckins: number;
}> {
  const [items, checkins] = await Promise.all([
    listItems(args.db),
    listCheckins(args.db)
  ]);

  return {
    activeItems: items.filter((item) => item.status === "active").length,
    completedItems: items.filter((item) => item.status === "completed").length,
    recentCheckins: checkins.slice(-7).length
  };
}

export const plannerGetWeeklyReviewContextTool = {
  id: "planner_get_weekly_review_context",
  description: "Summarize recent planner activity for the weekly review."
};

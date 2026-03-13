import type { DatabaseSync } from "node:sqlite";

import type { OpenClawPluginApi } from "../core/plugin-runtime.js";
import { withPlannerRuntime } from "../core/planner-context.js";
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

export function registerPlannerGetWeeklyReviewContextTool(api: OpenClawPluginApi) {
  api.registerTool({
    name: plannerGetWeeklyReviewContextTool.id,
    label: "Planner Weekly Context",
    description: plannerGetWeeklyReviewContextTool.description,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {}
    },
    async execute() {
      return withPlannerRuntime(api, async (runtime) =>
        buildWeeklyReviewContext({
          db: runtime.db
        })
      );
    }
  } as any);
}

import type { DatabaseSync } from "node:sqlite";

import type { OpenClawPluginApi } from "../core/plugin-runtime.js";
import { withPlannerRuntime } from "../core/planner-context.js";
import { listItems } from "../storage/repos/items.js";
import type { ItemType, PlannerItem } from "../storage/schema.js";

export async function queryPlannerItems(args: {
  db: DatabaseSync;
  type?: ItemType;
  status?: PlannerItem["status"];
}): Promise<PlannerItem[]> {
  const items = await listItems(args.db);

  return items.filter((item) => {
    if (args.type && item.type !== args.type) {
      return false;
    }

    if (args.status && item.status !== args.status) {
      return false;
    }

    return true;
  });
}

export const plannerQueryItemsTool = {
  id: "planner_query_items",
  description: "Query planner items by type and status."
};

export function registerPlannerQueryItemsTool(api: OpenClawPluginApi) {
  api.registerTool({
    name: plannerQueryItemsTool.id,
    label: "Planner Query Items",
    description: plannerQueryItemsTool.description,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        type: { type: "string" },
        status: { type: "string" }
      }
    },
    async execute(_toolCallId: string, params: Record<string, unknown>) {
      return withPlannerRuntime(api, async (runtime) =>
        queryPlannerItems({
          db: runtime.db,
          type: typeof params.type === "string" ? (params.type as never) : undefined,
          status: typeof params.status === "string" ? (params.status as never) : undefined
        })
      );
    }
  } as any);
}

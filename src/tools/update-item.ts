import type { DatabaseSync } from "node:sqlite";

import type { OpenClawPluginApi } from "../core/plugin-runtime.js";
import { withPlannerRuntime } from "../core/planner-context.js";
import { listItems, saveItem } from "../storage/repos/items.js";
import type { PlannerItem } from "../storage/schema.js";

export async function updatePlannerItem(args: {
  db: DatabaseSync;
  id: string;
  status?: PlannerItem["status"];
  details?: string | null;
  lastProgressAt?: string | null;
}): Promise<PlannerItem> {
  const items = await listItems(args.db);
  const existing = items.find((item) => item.id === args.id);

  if (!existing) {
    throw new Error(`Planner item not found: ${args.id}`);
  }

  const updated: PlannerItem = {
    ...existing,
    status: args.status ?? existing.status,
    details: args.details ?? existing.details,
    lastProgressAt: args.lastProgressAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  return saveItem(args.db, updated);
}

export const plannerUpdateItemTool = {
  id: "planner_update_item",
  description: "Update planner item status or progress metadata."
};

export function registerPlannerUpdateItemTool(api: OpenClawPluginApi) {
  api.registerTool({
    name: plannerUpdateItemTool.id,
    label: "Planner Update Item",
    description: plannerUpdateItemTool.description,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: { type: "string" },
        status: { type: "string" },
        details: { type: "string" },
        lastProgressAt: { type: "string" }
      },
      required: ["id"]
    },
    async execute(_toolCallId: string, params: Record<string, unknown>) {
      return withPlannerRuntime(api, async (runtime) =>
        updatePlannerItem({
          db: runtime.db,
          id: String(params.id ?? ""),
          status: typeof params.status === "string" ? (params.status as never) : undefined,
          details: typeof params.details === "string" ? params.details : null,
          lastProgressAt:
            typeof params.lastProgressAt === "string" ? params.lastProgressAt : null
        })
      );
    }
  } as any);
}

import type { DatabaseSync } from "node:sqlite";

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

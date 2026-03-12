import type { DatabaseSync } from "node:sqlite";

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

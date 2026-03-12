import type { DatabaseSync } from "node:sqlite";

import { classifyCapturedText } from "../domain/classify.js";
import { saveItem } from "../storage/repos/items.js";
import type { PlannerItem } from "../storage/schema.js";

function createItemId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function capturePlannerItem(args: {
  db: DatabaseSync;
  input: string;
}): Promise<PlannerItem> {
  const classified = classifyCapturedText(args.input);
  const now = new Date().toISOString();

  const item: PlannerItem = {
    id: createItemId(),
    type: classified.type,
    title: classified.title,
    details: null,
    status: "active",
    priority: classified.type === "task" ? 2 : 1,
    sourceText: classified.rawText,
    dueAt: null,
    deferUntil: null,
    lastProgressAt: null,
    createdAt: now,
    updatedAt: now
  };

  return saveItem(args.db, item);
}

export const plannerCaptureItemTool = {
  id: "planner_capture_item",
  description: "Capture a natural-language task, project, habit, or goal into planner storage."
};

import type { DatabaseSync } from "node:sqlite";

import { saveCheckin } from "../storage/repos/checkins.js";

export async function recordPlannerCheckin(args: {
  db: DatabaseSync;
  kind: "evening" | "weekly";
  content: string;
  summary?: string | null;
  hurdles?: string | null;
}) {
  return saveCheckin(args.db, {
    id: `checkin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: args.kind,
    content: args.content,
    summary: args.summary ?? null,
    hurdles: args.hurdles ?? null,
    createdAt: new Date().toISOString()
  });
}

export const plannerRecordCheckinTool = {
  id: "planner_record_checkin",
  description: "Persist an evening or weekly review check-in."
};

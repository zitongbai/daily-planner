import type { DatabaseSync } from "node:sqlite";

import type { OpenClawPluginApi } from "../core/plugin-runtime.js";
import { withPlannerRuntime } from "../core/planner-context.js";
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

export function registerPlannerRecordCheckinTool(api: OpenClawPluginApi) {
  api.registerTool({
    name: plannerRecordCheckinTool.id,
    label: "Planner Record Checkin",
    description: plannerRecordCheckinTool.description,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        kind: { type: "string" },
        content: { type: "string" },
        summary: { type: "string" },
        hurdles: { type: "string" }
      },
      required: ["kind", "content"]
    },
    async execute(_toolCallId: string, params: Record<string, unknown>) {
      return withPlannerRuntime(api, async (runtime) =>
        recordPlannerCheckin({
          db: runtime.db,
          kind: params.kind === "weekly" ? "weekly" : "evening",
          content: String(params.content ?? ""),
          summary: typeof params.summary === "string" ? params.summary : null,
          hurdles: typeof params.hurdles === "string" ? params.hurdles : null
        })
      );
    }
  } as any);
}

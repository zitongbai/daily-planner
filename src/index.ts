import { plannerExport } from "./commands/planner-export.js";
import { plannerPurge } from "./commands/planner-purge.js";
import { plannerReconfigure } from "./commands/planner-reconfigure.js";
import { plannerSetup } from "./commands/planner-setup.js";
import { buildPlannerStatus } from "./commands/planner-status.js";
import { createSessionStartHook } from "./hooks/session-start.js";
import { createPlannerBootstrapService } from "./services/planner-bootstrap.service.js";
import {
  plannerCaptureItemTool
} from "./tools/planner_capture_item.js";
import { plannerGetDailyContextTool } from "./tools/planner_get_daily_context.js";
import { plannerGetWeeklyReviewContextTool } from "./tools/planner_get_weekly_review_context.js";
import { plannerQueryItemsTool } from "./tools/planner_query_items.js";
import { plannerRecordCheckinTool } from "./tools/planner_record_checkin.js";
import { plannerUpdateItemTool } from "./tools/planner_update_item.js";

export type PlannerRegistration = {
  commands: Array<{ id: string; handler: unknown }>;
  tools: Array<{ id: string; description: string }>;
  services: Array<{ id: string; factory: unknown }>;
  hooks: Array<{ id: string; factory: unknown }>;
};

const plugin: PlannerRegistration = {
  commands: [
    { id: "planner.setup", handler: plannerSetup },
    { id: "planner.status", handler: buildPlannerStatus },
    { id: "planner.reconfigure", handler: plannerReconfigure },
    { id: "planner.export", handler: plannerExport },
    { id: "planner.purge", handler: plannerPurge }
  ],
  tools: [
    plannerCaptureItemTool,
    plannerQueryItemsTool,
    plannerGetDailyContextTool,
    plannerRecordCheckinTool,
    plannerUpdateItemTool,
    plannerGetWeeklyReviewContextTool
  ],
  services: [
    { id: "planner.bootstrap", factory: createPlannerBootstrapService }
  ],
  hooks: [
    { id: "planner.session-start", factory: createSessionStartHook }
  ]
};

export default plugin;

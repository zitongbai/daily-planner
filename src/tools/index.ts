import { registerPlannerCaptureItemTool } from "./capture-item.js";
import { registerPlannerGetDailyContextTool } from "./daily-context.js";
import { registerPlannerGetWeeklyReviewContextTool } from "./weekly-review-context.js";
import { registerPlannerQueryItemsTool } from "./query-items.js";
import { registerPlannerRecordCheckinTool } from "./record-checkin.js";
import { registerPlannerUpdateItemTool } from "./update-item.js";
import type { OpenClawPluginApi } from "../core/plugin-runtime.js";

export function registerPlannerTools(api: OpenClawPluginApi) {
  registerPlannerCaptureItemTool(api);
  registerPlannerQueryItemsTool(api);
  registerPlannerGetDailyContextTool(api);
  registerPlannerRecordCheckinTool(api);
  registerPlannerUpdateItemTool(api);
  registerPlannerGetWeeklyReviewContextTool(api);
}

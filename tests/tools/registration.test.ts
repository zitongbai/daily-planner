import { describe, expect, it } from "vitest";

import { registerPlannerCaptureItemTool } from "../../src/tools/capture-item";
import { registerPlannerGetDailyContextTool } from "../../src/tools/daily-context";
import { registerPlannerGetWeeklyReviewContextTool } from "../../src/tools/weekly-review-context";
import { registerPlannerQueryItemsTool } from "../../src/tools/query-items";
import { registerPlannerRecordCheckinTool } from "../../src/tools/record-checkin";
import { registerPlannerUpdateItemTool } from "../../src/tools/update-item";

describe("planner tool registrars", () => {
  it("exports dedicated registration functions for each planner tool", () => {
    expect(typeof registerPlannerCaptureItemTool).toBe("function");
    expect(typeof registerPlannerQueryItemsTool).toBe("function");
    expect(typeof registerPlannerGetDailyContextTool).toBe("function");
    expect(typeof registerPlannerRecordCheckinTool).toBe("function");
    expect(typeof registerPlannerUpdateItemTool).toBe("function");
    expect(typeof registerPlannerGetWeeklyReviewContextTool).toBe("function");
  });
});

import { describe, expect, it } from "vitest";

import { capturePlannerItem, registerPlannerCaptureItemTool } from "../../src/tools/capture-item";
import { buildDailyPlanningContext, registerPlannerGetDailyContextTool } from "../../src/tools/daily-context";
import { buildWeeklyReviewContext, registerPlannerGetWeeklyReviewContextTool } from "../../src/tools/weekly-review-context";
import { queryPlannerItems, registerPlannerQueryItemsTool } from "../../src/tools/query-items";
import { recordPlannerCheckin, registerPlannerRecordCheckinTool } from "../../src/tools/record-checkin";
import { registerPlannerUpdateItemTool, updatePlannerItem } from "../../src/tools/update-item";

describe("planner tool module paths", () => {
  it("exposes planner tools from hyphenated module paths", () => {
    expect(typeof capturePlannerItem).toBe("function");
    expect(typeof registerPlannerCaptureItemTool).toBe("function");
    expect(typeof queryPlannerItems).toBe("function");
    expect(typeof registerPlannerQueryItemsTool).toBe("function");
    expect(typeof buildDailyPlanningContext).toBe("function");
    expect(typeof registerPlannerGetDailyContextTool).toBe("function");
    expect(typeof recordPlannerCheckin).toBe("function");
    expect(typeof registerPlannerRecordCheckinTool).toBe("function");
    expect(typeof updatePlannerItem).toBe("function");
    expect(typeof registerPlannerUpdateItemTool).toBe("function");
    expect(typeof buildWeeklyReviewContext).toBe("function");
    expect(typeof registerPlannerGetWeeklyReviewContextTool).toBe("function");
  });
});

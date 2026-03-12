import { describe, expect, it } from "vitest";

import { getDefaultPlannerJobNames } from "../../src/cron/names";

describe("getDefaultPlannerJobNames", () => {
  it("returns morning, evening, and weekly names", () => {
    expect(getDefaultPlannerJobNames()).toEqual([
      "personal-planner:morning",
      "personal-planner:evening",
      "personal-planner:weekly"
    ]);
  });
});

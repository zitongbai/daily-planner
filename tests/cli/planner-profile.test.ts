import { describe, expect, it } from "vitest";

import { resolvePlannerCliProfile } from "../../src/cli/planner-profile";

describe("resolvePlannerCliProfile", () => {
  it("merges CLI overrides with stored config", () => {
    const profile = resolvePlannerCliProfile({
      config: {
        enabled: true,
        timezone: "Asia/Shanghai",
        morningTime: "08:30",
        eveningTime: "21:30",
        weeklyReviewDay: "SU",
        weeklyReviewTime: "20:00",
        proactiveMessaging: true,
        setupCompleted: false
      },
      options: {
        eveningTime: "22:00",
        proactiveMessaging: false
      }
    });

    expect(profile).toEqual({
      timezone: "Asia/Shanghai",
      morningTime: "08:30",
      eveningTime: "22:00",
      weeklyReviewDay: "SU",
      weeklyReviewTime: "20:00",
      proactiveMessaging: false
    });
  });

  it("rejects invalid planner times", () => {
    expect(() =>
      resolvePlannerCliProfile({
        config: {
          enabled: true,
          proactiveMessaging: true,
          setupCompleted: false
        },
        options: {
          morningTime: "25:00"
        }
      })
    ).toThrow("Invalid morning time");
  });
});

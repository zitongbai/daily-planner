import { describe, expect, it } from "vitest";

import { createOpenClawConfigStore } from "../../src/config/plugin-config";

describe("createOpenClawConfigStore", () => {
  it("reads and updates plugin config through the runtime config adapter", async () => {
    const state = {
      enabled: true,
      proactiveMessaging: true,
      setupCompleted: false
    };
    const store = createOpenClawConfigStore({
      pluginId: "personal-planner",
      runtimeConfig: {
        async getConfig(pluginId) {
          expect(pluginId).toBe("personal-planner");
          return { ...state };
        },
        async updateConfig(pluginId, next) {
          expect(pluginId).toBe("personal-planner");
          Object.assign(state, next);
          return { ...state };
        }
      }
    });

    expect(await store.getConfig()).toEqual({
      ...state,
      weeklyReviewDay: "SU"
    });

    await store.updateConfig({
      timezone: "Asia/Shanghai",
      setupCompleted: true
    });

    expect(await store.getConfig()).toEqual({
      enabled: true,
      weeklyReviewDay: "SU",
      proactiveMessaging: true,
      setupCompleted: true,
      timezone: "Asia/Shanghai"
    });
  });
});

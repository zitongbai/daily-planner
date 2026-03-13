import { describe, expect, it } from "vitest";

import { createOpenClawConfigStore } from "../../src/config/plugin-config";

describe("createOpenClawConfigStore", () => {
  it("reads and updates plugin config through the runtime config adapter", async () => {
    const state = {
      plugins: {
        entries: {
          "personal-planner": {
            config: {
              enabled: true,
              proactiveMessaging: true,
              setupCompleted: false
            }
          }
        }
      }
    };
    const store = createOpenClawConfigStore({
      pluginId: "personal-planner",
      runtimeConfig: {
        async loadConfig() {
          return { ...state };
        },
        async writeConfigFile(next) {
          Object.assign(state, next);
        }
      }
    });

    expect(await store.getConfig()).toEqual({
      enabled: true,
      proactiveMessaging: true,
      setupCompleted: false,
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

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryPlannerConfigStore
} from "../../src/config/plugin-config";
import {
  createMemoryCronClient,
  createPlannerCronDefinition,
  ensureDefaultJobs
} from "../../src/app/cron/ensure-default-jobs";
import { buildPlannerStatus } from "../../src/commands/planner-status";
import { plannerPurge } from "../../src/commands/planner-purge";
import { plannerSetup } from "../../src/commands/planner-setup";
import { createPlannerDatabase } from "../../src/storage/db";
import { getCronBinding } from "../../src/storage/repos/cron-bindings";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("buildPlannerStatus", () => {
  it("reports setup and cron health", async () => {
    const result = await buildPlannerStatus({
      setupCompleted: true,
      cronHealth: "healthy"
    });

    expect(result.summary).toContain("healthy");
  });
});

describe("planner lifecycle commands", () => {
  it("setup persists profile and creates cron bindings", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-setup-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);
    const cronClient = createMemoryCronClient();
    const configStore = createMemoryPlannerConfigStore();

    await plannerSetup({
      db,
      cronClient,
      configStore,
      openClawHome: baseDir,
      profile: {
        timezone: "Asia/Shanghai",
        morningTime: "08:30",
        eveningTime: "21:30",
        weeklyReviewDay: "SU",
        weeklyReviewTime: "20:00",
        proactiveMessaging: true
      }
    });

    const binding = await getCronBinding(db, "morning");
    expect(binding?.jobId).toBe("personal-planner:morning");
    const config = await configStore.getConfig();
    expect(config.setupCompleted).toBe(true);
    db.close();
  });

  it("purge deletes planner jobs and local data", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-purge-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);
    const cronClient = createMemoryCronClient();
    const configStore = createMemoryPlannerConfigStore({
      setupCompleted: true
    });

    await ensureDefaultJobs({
      db,
      cronClient,
      definitions: createPlannerCronDefinition({
        timezone: "Asia/Shanghai",
        morningTime: "08:30",
        eveningTime: "21:30",
        weeklyReviewDay: "SU",
        weeklyReviewTime: "20:00"
      }),
      proactiveMessaging: true
    });

    const result = await plannerPurge({
      db,
      cronClient,
      configStore,
      openClawHome: baseDir
    });

    expect(result.deletedJobs).toBe(3);
    expect(cronClient.listJobs()).toEqual([]);
    const config = await configStore.getConfig();
    expect(config.setupCompleted).toBe(false);
    expect(() => db.prepare("SELECT COUNT(*) AS count FROM cron_bindings").get()).not.toThrow();
    db.close();
  });

  it("reconfigure disables proactive jobs when reminders are turned off", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-reconfigure-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);
    const cronClient = createMemoryCronClient();
    const configStore = createMemoryPlannerConfigStore({
      setupCompleted: true,
      proactiveMessaging: true
    });

    await ensureDefaultJobs({
      db,
      cronClient,
      definitions: createPlannerCronDefinition({
        timezone: "Asia/Shanghai",
        morningTime: "08:30",
        eveningTime: "21:30",
        weeklyReviewDay: "SU",
        weeklyReviewTime: "20:00"
      }),
      proactiveMessaging: true
    });

    const result = await import("../../src/commands/planner-reconfigure").then(({ plannerReconfigure }) =>
      plannerReconfigure({
        db,
        cronClient,
        configStore,
        profile: {
          timezone: "Asia/Shanghai",
          morningTime: "08:30",
          eveningTime: "21:30",
          weeklyReviewDay: "SU",
          weeklyReviewTime: "20:00",
          proactiveMessaging: false
        }
      })
    );

    expect(result.syncedJobs).toBe(0);
    expect(cronClient.listJobs()).toEqual([]);
    db.close();
  });
});

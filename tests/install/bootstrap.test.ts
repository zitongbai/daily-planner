import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createMemoryCronClient } from "../../src/app/cron/ensure-default-jobs";
import { evaluateBootstrapState } from "../../src/app/bootstrap/first-run-check";
import { runPlannerBootstrap } from "../../src/app/bootstrap/bootstrap";
import { createPlannerDatabase } from "../../src/storage/db";
import { listCronBindings } from "../../src/storage/repos/cron-bindings";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("evaluateBootstrapState", () => {
  it("requires setup when setupCompleted is false", async () => {
    const result = await evaluateBootstrapState({
      setupCompleted: false
    });

    expect(result.status).toBe("setup_required");
  });
});

describe("runPlannerBootstrap", () => {
  it("repairs default cron jobs when setup is already complete", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-bootstrap-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);
    const cronClient = createMemoryCronClient();

    const result = await runPlannerBootstrap({
      db,
      cronClient,
      messenger: {
        async sendOnboardingMessage() {
          throw new Error("should not send onboarding message when setup is complete");
        }
      },
      config: {
        setupCompleted: true,
        timezone: "Asia/Shanghai",
        morningTime: "08:30",
        eveningTime: "21:30",
        weeklyReviewDay: "SU",
        weeklyReviewTime: "20:00",
        proactiveMessaging: true
      }
    });

    expect(result).toEqual({
      status: "configured",
      notified: false,
      repairedJobs: 3,
      reason: undefined
    });
    expect(cronClient.listJobs()).toHaveLength(3);
    expect(await listCronBindings(db)).toHaveLength(3);
    db.close();
  });
});

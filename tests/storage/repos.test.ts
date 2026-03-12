import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createPlannerDatabase } from "../../src/storage/db";
import { getCronBinding, saveCronBinding } from "../../src/storage/repos/cron-bindings";
import { saveUserProfile } from "../../src/storage/repos/user-profile";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("planner repositories", () => {
  it("persists user profile and cron bindings", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-repos-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);

    const profile = await saveUserProfile(db, {
      timezone: "Asia/Shanghai",
      morningTime: "08:30",
      eveningTime: "21:30",
      weeklyReviewDay: "SU",
      weeklyReviewTime: "20:00"
    });

    expect(profile.timezone).toBe("Asia/Shanghai");

    await saveCronBinding(db, "morning", "job-1", "hash-a");
    const binding = await getCronBinding(db, "morning");
    expect(binding?.jobId).toBe("job-1");

    db.close();
  });
});

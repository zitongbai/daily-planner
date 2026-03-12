import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { buildDailyPlanningContext } from "../../src/tools/planner_get_daily_context";
import { capturePlannerItem } from "../../src/tools/planner_capture_item";
import { createPlannerDatabase } from "../../src/storage/db";
import { saveItem } from "../../src/storage/repos/items";
import type { PlannerItem } from "../../src/storage/schema";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("planner tools", () => {
  it("captures and classifies a planner item", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-tools-capture-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);

    const item = await capturePlannerItem({
      db,
      input: "提醒我下周提交 ICRA 视频"
    });

    expect(item.type).toBe("task");
    expect(item.sourceText).toBe("提醒我下周提交 ICRA 视频");
    db.close();
  });

  it("returns a short planning shortlist from due and stale items", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-tools-daily-"));
    tempDirs.push(baseDir);
    const db = createPlannerDatabase(baseDir);
    const now = "2026-03-13T08:30:00+08:00";

    const items: PlannerItem[] = [
      {
        id: "1",
        type: "task",
        title: "Submit ICRA video",
        details: null,
        status: "active",
        priority: 3,
        sourceText: "提醒我提交 ICRA 视频",
        dueAt: "2026-03-13T12:00:00+08:00",
        deferUntil: null,
        lastProgressAt: "2026-03-10T08:00:00+08:00",
        createdAt: "2026-03-10T08:00:00+08:00",
        updatedAt: "2026-03-10T08:00:00+08:00"
      },
      {
        id: "2",
        type: "project",
        title: "Literature management system",
        details: null,
        status: "active",
        priority: 2,
        sourceText: "我想做一个文献管理系统",
        dueAt: null,
        deferUntil: null,
        lastProgressAt: "2026-02-20T08:00:00+08:00",
        createdAt: "2026-02-18T08:00:00+08:00",
        updatedAt: "2026-02-20T08:00:00+08:00"
      },
      {
        id: "3",
        type: "goal",
        title: "Read more papers",
        details: null,
        status: "active",
        priority: 1,
        sourceText: "最近需要多读论文",
        dueAt: null,
        deferUntil: null,
        lastProgressAt: null,
        createdAt: "2026-02-01T08:00:00+08:00",
        updatedAt: "2026-02-01T08:00:00+08:00"
      }
    ];

    for (const item of items) {
      await saveItem(db, item);
    }

    const context = await buildDailyPlanningContext({
      db,
      now
    });

    expect(context.maxSuggestedItems).toBeLessThanOrEqual(4);
    expect(context.suggestedItems.length).toBeLessThanOrEqual(4);
    expect(context.suggestedItems[0]?.id).toBe("1");
    db.close();
  });
});

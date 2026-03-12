import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { createPlannerDatabase } from "../../src/storage/db";
import { getPlannerDbPaths } from "../../src/storage/paths";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("getPlannerDbPaths", () => {
  it("returns deterministic db and migration paths", () => {
    const paths = getPlannerDbPaths("/tmp/openclaw-home");
    expect(paths.dbFile.endsWith("personal-planner/planner.sqlite")).toBe(true);
    expect(paths.migrationsDir.endsWith(path.join("src", "storage", "migrations"))).toBe(true);
  });
});

describe("createPlannerDatabase", () => {
  it("creates the database and applies migrations", () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-db-"));
    tempDirs.push(baseDir);

    const db = createPlannerDatabase(baseDir);
    const tableRows = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .all("plugin_state") as Array<{ name: string }>;

    expect(tableRows).toEqual([{ name: "plugin_state" }]);
    db.close();
  });
});

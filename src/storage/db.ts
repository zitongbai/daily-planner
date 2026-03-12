import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

import { getPlannerDbPaths } from "./paths.js";

function applyMigrations(db: DatabaseSync, migrationsDir: string): void {
  const files = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  db.exec(
    "CREATE TABLE IF NOT EXISTS _planner_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)"
  );

  for (const file of files) {
    const alreadyApplied = db
      .prepare("SELECT 1 FROM _planner_migrations WHERE name = ?")
      .get(file);

    if (alreadyApplied) {
      continue;
    }

    const sql = readFileSync(path.join(migrationsDir, file), "utf8");

    db.exec(sql);
    db.prepare(
      "INSERT INTO _planner_migrations (name, applied_at) VALUES (?, datetime('now'))"
    ).run(file);
  }
}

export function createPlannerDatabase(openClawHome: string): DatabaseSync {
  const paths = getPlannerDbPaths(openClawHome);

  mkdirSync(paths.plannerDir, { recursive: true });

  const db = new DatabaseSync(paths.dbFile);
  applyMigrations(db, paths.migrationsDir);

  return db;
}

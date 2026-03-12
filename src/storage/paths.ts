import path from "node:path";
import { fileURLToPath } from "node:url";

export type PlannerDbPaths = {
  plannerDir: string;
  dbFile: string;
  migrationsDir: string;
};

export function getPlannerDbPaths(openClawHome: string): PlannerDbPaths {
  const plannerDir = path.join(openClawHome, "personal-planner");
  const dbFile = path.join(plannerDir, "planner.sqlite");
  const migrationsDir = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "migrations"
  );

  return {
    plannerDir,
    dbFile,
    migrationsDir
  };
}

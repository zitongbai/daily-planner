import { existsSync, rmSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";

import type { PlannerConfigStore } from "../config/plugin-config.js";
import { deletePlannerJobs } from "../cron/delete-jobs.js";
import type { CronClient } from "../cron/sync-job.js";

export async function plannerPurge(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  configStore: PlannerConfigStore;
  openClawHome: string;
}): Promise<{ deletedJobs: number }> {
  const deletedJobs = await deletePlannerJobs({
    db: args.db,
    cronClient: args.cronClient
  });

  args.db.exec("DELETE FROM plugin_state");
  args.db.exec("DELETE FROM user_profile");
  args.db.exec("DELETE FROM items");
  args.db.exec("DELETE FROM item_relations");
  args.db.exec("DELETE FROM checkins");
  args.db.exec("DELETE FROM item_history");
  args.db.exec("DELETE FROM cron_bindings");
  args.db.close();

  const plannerDir = `${args.openClawHome}/personal-planner`;

  if (existsSync(plannerDir)) {
    rmSync(plannerDir, { recursive: true, force: true });
  }

  await args.configStore.updateConfig({
    timezone: undefined,
    morningTime: undefined,
    eveningTime: undefined,
    weeklyReviewDay: undefined,
    weeklyReviewTime: undefined,
    proactiveMessaging: true,
    setupCompleted: false
  });

  return { deletedJobs };
}

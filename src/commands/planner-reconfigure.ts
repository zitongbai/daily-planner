import type { DatabaseSync } from "node:sqlite";

import type { PlannerConfigStore } from "../config/plugin-config.js";
import { createPlannerCronDefinition, ensureDefaultJobs } from "../app/cron/ensure-default-jobs.js";
import type { CronClient } from "../app/cron/sync-job.js";
import { saveUserProfile } from "../storage/repos/user-profile.js";
import type { PlannerSettings } from "../storage/schema.js";

export async function plannerReconfigure(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  configStore: PlannerConfigStore;
  profile: PlannerSettings;
}): Promise<{ syncedJobs: number }> {
  await saveUserProfile(args.db, args.profile);
  await args.configStore.updateConfig({
    timezone: args.profile.timezone,
    morningTime: args.profile.morningTime,
    eveningTime: args.profile.eveningTime,
    weeklyReviewDay: args.profile.weeklyReviewDay,
    weeklyReviewTime: args.profile.weeklyReviewTime,
    proactiveMessaging: args.profile.proactiveMessaging,
    setupCompleted: true
  });

  const syncedJobs = await ensureDefaultJobs({
    db: args.db,
    cronClient: args.cronClient,
    definitions: createPlannerCronDefinition(args.profile),
    proactiveMessaging: args.profile.proactiveMessaging
  });

  return { syncedJobs };
}

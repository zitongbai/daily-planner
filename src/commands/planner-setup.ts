import type { DatabaseSync } from "node:sqlite";

import type { PlannerConfigStore } from "../config/plugin-config.js";
import { ensureDefaultJobs, createPlannerCronDefinition } from "../app/cron/ensure-default-jobs.js";
import type { CronClient } from "../app/cron/sync-job.js";
import { setPluginState } from "../storage/repos/plugin-state.js";
import { saveUserProfile } from "../storage/repos/user-profile.js";
import type { PlannerSettings } from "../storage/schema.js";

export async function plannerSetup(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  configStore: PlannerConfigStore;
  openClawHome: string;
  profile: PlannerSettings;
}): Promise<{ createdJobs: number }> {
  await saveUserProfile(args.db, args.profile);
  await setPluginState(args.db, "setup_completed", "true");
  await args.configStore.updateConfig({
    enabled: true,
    timezone: args.profile.timezone,
    morningTime: args.profile.morningTime,
    eveningTime: args.profile.eveningTime,
    weeklyReviewDay: args.profile.weeklyReviewDay,
    weeklyReviewTime: args.profile.weeklyReviewTime,
    proactiveMessaging: args.profile.proactiveMessaging,
    setupCompleted: true
  });

  const createdJobs = await ensureDefaultJobs({
    db: args.db,
    cronClient: args.cronClient,
    definitions: createPlannerCronDefinition(args.profile),
    proactiveMessaging: args.profile.proactiveMessaging
  });

  return { createdJobs };
}

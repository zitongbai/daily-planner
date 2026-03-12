import type { DatabaseSync } from "node:sqlite";

import { createPlannerCronDefinition, ensureDefaultJobs } from "../cron/ensure-default-jobs.js";
import type { CronClient } from "../cron/sync-job.js";
import { saveUserProfile } from "../storage/repos/user-profile.js";
import type { PlannerProfile } from "../storage/schema.js";

export async function plannerReconfigure(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  profile: PlannerProfile;
}): Promise<{ syncedJobs: number }> {
  await saveUserProfile(args.db, args.profile);

  const syncedJobs = await ensureDefaultJobs({
    db: args.db,
    cronClient: args.cronClient,
    definitions: createPlannerCronDefinition(args.profile)
  });

  return { syncedJobs };
}

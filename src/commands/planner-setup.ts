import type { DatabaseSync } from "node:sqlite";

import { ensureDefaultJobs, createPlannerCronDefinition } from "../cron/ensure-default-jobs.js";
import type { CronClient } from "../cron/sync-job.js";
import { setPluginState } from "../storage/repos/plugin-state.js";
import { saveUserProfile } from "../storage/repos/user-profile.js";
import type { PlannerProfile } from "../storage/schema.js";

export async function plannerSetup(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  openClawHome: string;
  profile: PlannerProfile;
}): Promise<{ createdJobs: number }> {
  await saveUserProfile(args.db, args.profile);
  await setPluginState(args.db, "setup_completed", "true");

  const createdJobs = await ensureDefaultJobs({
    db: args.db,
    cronClient: args.cronClient,
    definitions: createPlannerCronDefinition(args.profile)
  });

  return { createdJobs };
}

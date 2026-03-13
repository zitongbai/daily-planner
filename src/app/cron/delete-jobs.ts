import type { DatabaseSync } from "node:sqlite";

import { deleteCronBinding, listCronBindings } from "../../storage/repos/cron-bindings.js";
import type { CronClient } from "./sync-job.js";

export async function deletePlannerJobs(args: {
  db: DatabaseSync;
  cronClient: CronClient;
}): Promise<number> {
  const bindings = await listCronBindings(args.db);

  for (const binding of bindings) {
    await args.cronClient.deleteJob(binding.jobId);
    await deleteCronBinding(args.db, binding.key);
  }

  return bindings.length;
}

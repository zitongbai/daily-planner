export type PlannerCronDefinition = {
  key: "morning" | "evening" | "weekly";
  jobName: string;
  schedule: string;
  prompt: string;
};

export type PlannerCronJob = PlannerCronDefinition & {
  scheduleHash: string;
};

export type CronClient = {
  upsertJob(job: PlannerCronJob): Promise<{ jobId: string }>;
  deleteJob(jobId: string): Promise<void>;
  listJobs(): PlannerCronJob[];
};

export function computeScheduleHash(definition: PlannerCronDefinition): string {
  return Buffer.from(
    JSON.stringify({
      key: definition.key,
      schedule: definition.schedule,
      prompt: definition.prompt
    })
  ).toString("base64");
}

export async function syncCronJob(
  client: CronClient,
  definition: PlannerCronDefinition
): Promise<{ jobId: string; scheduleHash: string }> {
  const scheduleHash = computeScheduleHash(definition);
  const result = await client.upsertJob({
    ...definition,
    scheduleHash
  });

  return {
    jobId: result.jobId,
    scheduleHash
  };
}

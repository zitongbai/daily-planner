import type { DatabaseSync } from "node:sqlite";

import { saveCronBinding } from "../../storage/repos/cron-bindings.js";
import { deletePlannerJobs } from "./delete-jobs.js";
import { getDefaultPlannerJobNames } from "./names.js";
import { buildEveningPrompt, buildMorningPrompt, buildWeeklyPrompt } from "./prompts.js";
import {
  syncCronJob,
  type CronClient,
  type PlannerCronDefinition,
  type PlannerCronJob
} from "./sync-job.js";

export function createPlannerCronDefinition(config: {
  timezone: string;
  morningTime: string;
  eveningTime: string;
  weeklyReviewDay: string;
  weeklyReviewTime: string;
}): PlannerCronDefinition[] {
  const [morningHour, morningMinute] = config.morningTime.split(":");
  const [eveningHour, eveningMinute] = config.eveningTime.split(":");
  const [weeklyHour, weeklyMinute] = config.weeklyReviewTime.split(":");
  const [morning, evening, weekly] = getDefaultPlannerJobNames();

  return [
    {
      key: "morning",
      jobName: morning,
      schedule: `FREQ=DAILY;BYHOUR=${morningHour};BYMINUTE=${morningMinute};TZID=${config.timezone}`,
      prompt: buildMorningPrompt()
    },
    {
      key: "evening",
      jobName: evening,
      schedule: `FREQ=DAILY;BYHOUR=${eveningHour};BYMINUTE=${eveningMinute};TZID=${config.timezone}`,
      prompt: buildEveningPrompt()
    },
    {
      key: "weekly",
      jobName: weekly,
      schedule: `FREQ=WEEKLY;BYDAY=${config.weeklyReviewDay};BYHOUR=${weeklyHour};BYMINUTE=${weeklyMinute};TZID=${config.timezone}`,
      prompt: buildWeeklyPrompt()
    }
  ];
}

export async function ensureDefaultJobs(args: {
  db: DatabaseSync;
  cronClient: CronClient;
  definitions: PlannerCronDefinition[];
  proactiveMessaging: boolean;
}): Promise<number> {
  if (!args.proactiveMessaging) {
    await deletePlannerJobs({
      db: args.db,
      cronClient: args.cronClient
    });

    return 0;
  }

  for (const definition of args.definitions) {
    const synced = await syncCronJob(args.cronClient, definition);
    await saveCronBinding(args.db, definition.key, synced.jobId, synced.scheduleHash);
  }

  return args.definitions.length;
}

export function createMemoryCronClient(): CronClient {
  const jobs = new Map<string, PlannerCronJob>();

  return {
    async upsertJob(job) {
      jobs.set(job.jobName, job);
      return { jobId: job.jobName };
    },
    async deleteJob(jobId) {
      jobs.delete(jobId);
    },
    listJobs() {
      return Array.from(jobs.values());
    }
  };
}

import type { OpenClawRuntimeConfig } from "../config/plugin-config.js";
import type { CronClient, PlannerCronJob } from "../cron/sync-job.js";

export type OpenClawCronRuntime = {
  upsertJob(job: {
    jobName: string;
    schedule: string;
    prompt: string;
    scheduleHash: string;
  }): Promise<{ jobId: string }>;
  deleteJob(jobId: string): Promise<void>;
};

export type OpenClawMessengerRuntime = {
  sendMessage(message: string): Promise<void>;
};

export type OpenClawPluginRuntime = {
  pluginId: string;
  openClawHome: string;
  config: OpenClawRuntimeConfig;
  cron: OpenClawCronRuntime;
  messenger: OpenClawMessengerRuntime;
};

export type OpenClawToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (toolCallId: string, params: Record<string, unknown>) => Promise<unknown>;
};

export type OpenClawCliRegistration = {
  commands: string[];
  description: string;
};

export type OpenClawServiceDefinition = {
  id: string;
  start: () => Promise<void>;
  stop?: () => Promise<void>;
};

export type OpenClawPluginApi = {
  runtime: OpenClawPluginRuntime;
  registerTool(definition: OpenClawToolDefinition): void;
  registerCli(
    setup: unknown,
    meta: OpenClawCliRegistration
  ): void;
  registerService(definition: OpenClawServiceDefinition): void;
};

export function createOpenClawCronClient(
  runtime: OpenClawCronRuntime
): CronClient {
  const jobs = new Map<string, PlannerCronJob>();

  return {
    async upsertJob(job) {
      jobs.set(job.jobName, job);
      return runtime.upsertJob(job);
    },
    async deleteJob(jobId) {
      jobs.delete(jobId);
      await runtime.deleteJob(jobId);
    },
    listJobs() {
      return Array.from(jobs.values());
    }
  };
}

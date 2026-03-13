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
  version?: string;
  config: OpenClawRuntimeConfig;
  state: {
    resolveStateDir(): string;
  };
  cron?: OpenClawCronRuntime;
};

export type OpenClawToolDefinition = {
  name: string;
  label?: string;
  description: string;
  parameters: Record<string, unknown>;
  execute: (toolCallId: string, params: Record<string, unknown>) => Promise<unknown>;
};

export type OpenClawCliRegistration = {
  commands: string[];
};

export type OpenClawServiceDefinition = {
  id: string;
  start(ctx: {
    config: Record<string, unknown>;
    workspaceDir?: string;
    stateDir: string;
    logger: {
      info(message: string, meta?: Record<string, unknown>): void;
      warn(message: string, meta?: Record<string, unknown>): void;
      error(message: string, meta?: Record<string, unknown>): void;
    };
  }): Promise<void> | void;
  stop?(ctx: {
    config: Record<string, unknown>;
    workspaceDir?: string;
    stateDir: string;
    logger: {
      info(message: string, meta?: Record<string, unknown>): void;
      warn(message: string, meta?: Record<string, unknown>): void;
      error(message: string, meta?: Record<string, unknown>): void;
    };
  }): Promise<void> | void;
};

export type OpenClawPluginApi = {
  id: string;
  name: string;
  config: Record<string, unknown>;
  pluginConfig?: Record<string, unknown>;
  runtime: OpenClawPluginRuntime;
  logger: {
    info(message: string, meta?: Record<string, unknown>): void;
    warn(message: string, meta?: Record<string, unknown>): void;
    error(message: string, meta?: Record<string, unknown>): void;
  };
  registerTool(definition: OpenClawToolDefinition): void;
  registerCli(
    setup: (ctx: { program: unknown; config: Record<string, unknown>; workspaceDir?: string; logger: OpenClawPluginApi["logger"] }) => void | Promise<void>,
    meta: OpenClawCliRegistration
  ): void;
  registerService(definition: OpenClawServiceDefinition): void;
  registerCommand?(definition: {
    name: string;
    description: string;
    acceptsArgs?: boolean;
    handler(ctx: { args?: string; channel: string }): Promise<{ text: string }> | { text: string };
  }): void;
};

export function createOpenClawCronClient(
  runtime?: OpenClawCronRuntime
): CronClient | undefined {
  if (!runtime) {
    return undefined;
  }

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

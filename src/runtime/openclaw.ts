import os from "node:os";
import path from "node:path";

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
  system?: {
    runCommandWithTimeout(
      argv: string[],
      options: {
        timeoutMs: number;
        env?: NodeJS.ProcessEnv;
      }
    ): Promise<{
      stdout: string;
      stderr: string;
      code: number | null;
      signal: NodeJS.Signals | null;
      killed: boolean;
      termination: "exit" | "timeout" | "no-output-timeout" | "signal";
      noOutputTimedOut?: boolean;
    }>;
  };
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

type OpenClawCliRunner = NonNullable<OpenClawPluginRuntime["system"]>["runCommandWithTimeout"];

type OpenClawListedCronJob = {
  id: string;
  name: string;
};

function inferOpenClawProfileArgs(stateDir: string, homeDir = os.homedir()): string[] {
  const normalized = path.resolve(stateDir);

  if (normalized === path.join(homeDir, ".openclaw-dev")) {
    return ["--dev"];
  }

  const profileRoot = path.join(homeDir, ".openclaw-");
  if (normalized.startsWith(profileRoot)) {
    const profileName = normalized.slice(profileRoot.length);
    if (profileName.length > 0 && !profileName.includes(path.sep)) {
      return ["--profile", profileName];
    }
  }

  return [];
}

function parsePlannerSchedule(schedule: string): { expr: string; tz?: string } {
  const parts = new Map<string, string>();

  for (const segment of schedule.split(";")) {
    const [key, value] = segment.split("=", 2);
    if (key && value) {
      parts.set(key, value);
    }
  }

  const frequency = parts.get("FREQ");
  const hour = parts.get("BYHOUR");
  const minute = parts.get("BYMINUTE");
  const tz = parts.get("TZID");

  if (!frequency || !hour || !minute) {
    throw new Error(`Unsupported planner schedule: ${schedule}`);
  }

  if (frequency === "DAILY") {
    return {
      expr: `${minute} ${hour} * * *`,
      tz
    };
  }

  if (frequency === "WEEKLY") {
    const cronDay = {
      SU: "0",
      MO: "1",
      TU: "2",
      WE: "3",
      TH: "4",
      FR: "5",
      SA: "6"
    }[parts.get("BYDAY") ?? ""];

    if (!cronDay) {
      throw new Error(`Unsupported weekly planner schedule: ${schedule}`);
    }

    return {
      expr: `${minute} ${hour} * * ${cronDay}`,
      tz
    };
  }

  throw new Error(`Unsupported planner schedule frequency: ${schedule}`);
}

async function runOpenClawCli(
  runner: OpenClawCliRunner,
  stateDir: string,
  args: string[]
): Promise<string> {
  const result = await runner(
    ["openclaw", ...inferOpenClawProfileArgs(stateDir), ...args],
    { timeoutMs: 30_000 }
  );

  if (result.code !== 0) {
    throw new Error(result.stderr || result.stdout || `openclaw command failed: ${args.join(" ")}`);
  }

  return result.stdout.trim();
}

async function listOpenClawCronJobs(
  runner: OpenClawCliRunner,
  stateDir: string
): Promise<OpenClawListedCronJob[]> {
  const stdout = await runOpenClawCli(runner, stateDir, ["cron", "list", "--all", "--json"]);
  const parsed = stdout ? JSON.parse(stdout) as { jobs?: OpenClawListedCronJob[] } : {};
  return parsed.jobs ?? [];
}

function createShellBackedCronClient(args: {
  runner: OpenClawCliRunner;
  stateDir: string;
}): CronClient {
  return {
    async upsertJob(job) {
      const existingJobs = await listOpenClawCronJobs(args.runner, args.stateDir);
      const existingJob = existingJobs.find((entry) => entry.name === job.jobName);
      const schedule = parsePlannerSchedule(job.schedule);
      const commandArgs = [
        "cron",
        existingJob ? "edit" : "add",
        ...(existingJob ? [existingJob.id] : []),
        ...(existingJob ? [] : ["--name", job.jobName]),
        "--cron",
        schedule.expr,
        ...(schedule.tz ? ["--tz", schedule.tz] : []),
        "--session",
        "isolated",
        "--message",
        job.prompt
      ];

      const stdout = await runOpenClawCli(
        args.runner,
        args.stateDir,
        existingJob ? commandArgs : [...commandArgs, "--json"]
      );

      if (existingJob) {
        return { jobId: existingJob.id };
      }

      const created = stdout ? JSON.parse(stdout) as { id?: string } : {};
      return { jobId: created.id ?? job.jobName };
    },
    async deleteJob(jobId) {
      await runOpenClawCli(args.runner, args.stateDir, [
        "cron",
        "remove",
        jobId,
        "--json"
      ]);
    },
    listJobs() {
      return [];
    }
  };
}

export function createOpenClawCronClient(args: {
  runtime?: OpenClawCronRuntime;
  systemRunner?: OpenClawCliRunner;
  stateDir: string;
}): CronClient | undefined {
  if (args.runtime) {
    const jobs = new Map<string, PlannerCronJob>();

    return {
      async upsertJob(job) {
        jobs.set(job.jobName, job);
        return args.runtime!.upsertJob(job);
      },
      async deleteJob(jobId) {
        jobs.delete(jobId);
        await args.runtime!.deleteJob(jobId);
      },
      listJobs() {
        return Array.from(jobs.values());
      }
    };
  }

  if (args.systemRunner) {
    return createShellBackedCronClient({
      runner: args.systemRunner,
      stateDir: args.stateDir
    });
  }

  return undefined;
}

export {
  inferOpenClawProfileArgs,
  parsePlannerSchedule
};

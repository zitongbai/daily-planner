import { createOpenClawConfigStore } from "../config/plugin-config.js";
import { resolvePlannerCliProfile, type PlannerCliProfileOptions } from "../cli/planner-profile.js";
import { plannerExport } from "../commands/planner-export.js";
import { plannerPurge } from "../commands/planner-purge.js";
import { plannerReconfigure } from "../commands/planner-reconfigure.js";
import { plannerSetup } from "../commands/planner-setup.js";
import { buildPlannerStatus } from "../commands/planner-status.js";
import { createPlannerDatabase } from "../storage/db.js";
import { listCronBindings } from "../storage/repos/cron-bindings.js";
import {
  createOpenClawCronClient,
  type OpenClawPluginApi
} from "./plugin-runtime.js";

export type PlannerRuntime = {
  db: ReturnType<typeof createPlannerDatabase>;
  configStore: ReturnType<typeof createOpenClawConfigStore>;
  cronClient?: ReturnType<typeof createOpenClawCronClient>;
  stateDir: string;
};

export type PlannerCliCommand = "setup" | "status" | "reconfigure" | "export" | "purge";

export type PlannerCliResult =
  | string
  | { deletedJobs: number }
  | { syncedJobs: number }
  | { createdJobs: number }
  | Awaited<ReturnType<typeof buildPlannerStatus>>;

export type CliCommandBuilder = {
  description(text: string): CliCommandBuilder;
  argument(signature: string, description: string): CliCommandBuilder;
  option(flag: string, description: string): CliCommandBuilder;
  action(handler: (...args: any[]) => unknown): CliCommandBuilder;
  command(name: string): CliCommandBuilder;
};

export function resolvePlannerStateDir(api: OpenClawPluginApi, stateDir?: string): string {
  return stateDir ?? api.runtime.state.resolveStateDir();
}

export function createPlannerRuntime(
  api: OpenClawPluginApi,
  stateDir?: string
): PlannerRuntime {
  const resolvedStateDir = resolvePlannerStateDir(api, stateDir);

  return {
    db: createPlannerDatabase(resolvedStateDir),
    configStore: createOpenClawConfigStore({
      pluginId: api.id,
      runtimeConfig: api.runtime.config
    }),
    cronClient: createOpenClawCronClient({
      runtime: api.runtime.cron,
      systemRunner: api.runtime.system?.runCommandWithTimeout,
      stateDir: resolvedStateDir
    }),
    stateDir: resolvedStateDir
  };
}

export async function withPlannerRuntime<T>(
  api: OpenClawPluginApi,
  fn: (runtime: PlannerRuntime) => Promise<T>,
  stateDir?: string
): Promise<T> {
  const runtime = createPlannerRuntime(api, stateDir);

  try {
    return await fn(runtime);
  } finally {
    runtime.db.close();
  }
}

export async function buildRuntimePlannerStatus(runtime: PlannerRuntime) {
  const config = await runtime.configStore.getConfig();
  const bindings = await listCronBindings(runtime.db);

  const cronHealth = !config.setupCompleted
    ? "missing"
    : !config.proactiveMessaging
      ? "healthy"
      : bindings.length > 0
        ? "healthy"
        : "missing";

  return buildPlannerStatus({
    setupCompleted: config.setupCompleted,
    cronHealth
  });
}

function createNoopCronClient() {
  return {
    async upsertJob() {
      return { jobId: "planner-noop" };
    },
    async deleteJob() {},
    listJobs() {
      return [];
    }
  };
}

export async function runPlannerCliCommand(args: {
  action: PlannerCliCommand;
  api: OpenClawPluginApi;
  profile?: PlannerCliProfileOptions;
}): Promise<PlannerCliResult> {
  return withPlannerRuntime(args.api, async (runtime) => {
    switch (args.action) {
      case "setup":
        return plannerSetup({
          db: runtime.db,
          cronClient: runtime.cronClient ?? createNoopCronClient(),
          configStore: runtime.configStore,
          openClawHome: runtime.stateDir,
          profile: resolvePlannerCliProfile({
            config: await runtime.configStore.getConfig(),
            options: args.profile
          })
        });
      case "status":
        return buildRuntimePlannerStatus(runtime);
      case "reconfigure":
        return plannerReconfigure({
          db: runtime.db,
          cronClient: runtime.cronClient ?? createNoopCronClient(),
          configStore: runtime.configStore,
          profile: resolvePlannerCliProfile({
            config: await runtime.configStore.getConfig(),
            options: args.profile
          })
        });
      case "export":
        return plannerExport({ db: runtime.db });
      case "purge":
        return plannerPurge({
          db: runtime.db,
          cronClient: runtime.cronClient ?? createNoopCronClient(),
          configStore: runtime.configStore,
          openClawHome: runtime.stateDir
        });
    }
  });
}

export function printPlannerCliResult(result: PlannerCliResult) {
  if (typeof result === "string") {
    console.log(result);
    return;
  }

  if ("summary" in result) {
    console.log(result.summary);
    return;
  }

  console.log(JSON.stringify(result, null, 2));
}

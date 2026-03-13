import { createOpenClawConfigStore } from "./config/plugin-config.js";
import { resolvePlannerCliProfile, type PlannerCliProfileOptions } from "./cli/planner-profile.js";
import { plannerExport } from "./commands/planner-export.js";
import { plannerPurge } from "./commands/planner-purge.js";
import { plannerReconfigure } from "./commands/planner-reconfigure.js";
import { plannerSetup } from "./commands/planner-setup.js";
import { buildPlannerStatus } from "./commands/planner-status.js";
import { runPlannerBootstrap } from "./install/bootstrap.js";
import { createPlannerDatabase } from "./storage/db.js";
import { listCronBindings } from "./storage/repos/cron-bindings.js";
import { capturePlannerItem } from "./tools/planner_capture_item.js";
import { buildDailyPlanningContext } from "./tools/planner_get_daily_context.js";
import { buildWeeklyReviewContext } from "./tools/planner_get_weekly_review_context.js";
import { queryPlannerItems } from "./tools/planner_query_items.js";
import { recordPlannerCheckin } from "./tools/planner_record_checkin.js";
import { updatePlannerItem } from "./tools/planner_update_item.js";
import {
  createOpenClawCronClient,
  type OpenClawPluginApi
} from "./runtime/openclaw.js";

export type OpenClawPlugin = {
  id: string;
  name: string;
  description: string;
  register(api: OpenClawPluginApi): Promise<void> | void;
};

type PlannerRuntime = {
  db: ReturnType<typeof createPlannerDatabase>;
  configStore: ReturnType<typeof createOpenClawConfigStore>;
  cronClient?: ReturnType<typeof createOpenClawCronClient>;
  stateDir: string;
};

type PlannerCliCommand = "setup" | "status" | "reconfigure" | "export" | "purge";

type CliCommandBuilder = {
  description(text: string): CliCommandBuilder;
  argument(signature: string, description: string): CliCommandBuilder;
  option(flag: string, description: string): CliCommandBuilder;
  action(handler: (...args: any[]) => unknown): CliCommandBuilder;
  command(name: string): CliCommandBuilder;
};

function resolvePlannerStateDir(api: OpenClawPluginApi, stateDir?: string): string {
  return stateDir ?? api.runtime.state.resolveStateDir();
}

function createPlannerRuntime(api: OpenClawPluginApi, stateDir?: string): PlannerRuntime {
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

async function withPlannerRuntime<T>(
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

async function buildRuntimePlannerStatus(runtime: PlannerRuntime) {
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

async function runPlannerCliCommand(args: {
  action: PlannerCliCommand;
  api: OpenClawPluginApi;
  profile?: PlannerCliProfileOptions;
}): Promise<string | { deletedJobs: number } | { syncedJobs: number } | { createdJobs: number } | Awaited<ReturnType<typeof buildPlannerStatus>>> {
  return withPlannerRuntime(args.api, async (runtime) => {
    switch (args.action) {
      case "setup":
        return plannerSetup({
          db: runtime.db,
          cronClient: runtime.cronClient ?? {
            async upsertJob() {
              return { jobId: "planner-noop" };
            },
            async deleteJob() {},
            listJobs() {
              return [];
            }
          },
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
          cronClient: runtime.cronClient ?? {
            async upsertJob() {
              return { jobId: "planner-noop" };
            },
            async deleteJob() {},
            listJobs() {
              return [];
            }
          },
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
          cronClient: runtime.cronClient ?? {
            async upsertJob() {
              return { jobId: "planner-noop" };
            },
            async deleteJob() {},
            listJobs() {
              return [];
            }
          },
          configStore: runtime.configStore,
          openClawHome: runtime.stateDir
        });
    }
  });
}

function printPlannerCliResult(
  result: string | { deletedJobs: number } | { syncedJobs: number } | { createdJobs: number } | Awaited<ReturnType<typeof buildPlannerStatus>>
) {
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

function registerPlannerCliCommands(program: CliCommandBuilder, api: OpenClawPluginApi) {
  const planner = program
    .command("planner")
    .description("Personal planner management commands.");

  planner
    .command("setup")
    .description("Run first-time planner setup and create default reminder jobs.")
    .option("--timezone <iana>", "Timezone for planner reminders.")
    .option("--morning-time <HH:MM>", "Morning reminder time.")
    .option("--evening-time <HH:MM>", "Evening reminder time.")
    .option("--weekly-review-day <MO|TU|WE|TH|FR|SA|SU>", "Weekly review day.")
    .option("--weekly-review-time <HH:MM>", "Weekly review reminder time.")
    .option("--proactive-messaging", "Enable proactive reminder jobs.")
    .option("--no-proactive-messaging", "Disable proactive reminder jobs.")
    .action(async (profile: PlannerCliProfileOptions) => {
      const result = await runPlannerCliCommand({
        action: "setup",
        api,
        profile
      });
      printPlannerCliResult(result);
    });

  planner
    .command("status")
    .description("Show planner setup state and cron health.")
    .action(async () => {
      const result = await runPlannerCliCommand({
        action: "status",
        api
      });
      printPlannerCliResult(result);
    });

  planner
    .command("reconfigure")
    .description("Update planner schedule settings and resync reminder jobs.")
    .option("--timezone <iana>", "Timezone for planner reminders.")
    .option("--morning-time <HH:MM>", "Morning reminder time.")
    .option("--evening-time <HH:MM>", "Evening reminder time.")
    .option("--weekly-review-day <MO|TU|WE|TH|FR|SA|SU>", "Weekly review day.")
    .option("--weekly-review-time <HH:MM>", "Weekly review reminder time.")
    .option("--proactive-messaging", "Enable proactive reminder jobs.")
    .option("--no-proactive-messaging", "Disable proactive reminder jobs.")
    .action(async (profile: PlannerCliProfileOptions) => {
      const result = await runPlannerCliCommand({
        action: "reconfigure",
        api,
        profile
      });
      printPlannerCliResult(result);
    });

  planner
    .command("export")
    .description("Export planner profile, items, and check-ins as JSON.")
    .action(async () => {
      const result = await runPlannerCliCommand({
        action: "export",
        api
      });
      printPlannerCliResult(result);
    });

  planner
    .command("purge")
    .description("Delete planner-owned jobs and local planner data before uninstall.")
    .action(async () => {
      const result = await runPlannerCliCommand({
        action: "purge",
        api
      });
      printPlannerCliResult(result);
    });
}

const plugin: OpenClawPlugin = {
  id: "personal-planner",
  name: "Personal Planner",
  description: "A planning assistant plugin with bundled skill, persistent memory, and scheduled reviews.",
  register(api) {
    api.registerCli(
      ({ program }) => registerPlannerCliCommands(program as CliCommandBuilder, api),
      { commands: ["planner"] }
    );

    api.registerCommand?.({
      name: "planner",
      description: "Show planner status and setup guidance.",
      acceptsArgs: true,
      handler: async (ctx) => {
        const action = (ctx.args?.trim().split(/\s+/)[0] ?? "status").toLowerCase();
        if (action !== "status" && action !== "help") {
          return {
            text: "Planner command supports `status` in chat. Use `openclaw planner ...` for setup, export, reconfigure, and purge."
          };
        }

        const result = await runPlannerCliCommand({
          action: "status",
          api
        });
        return { text: (result as Awaited<ReturnType<typeof buildPlannerStatus>>).summary };
      }
    });

    api.registerTool({
      name: "planner_capture_item",
      label: "Planner Capture Item",
      description: "Capture a natural-language task, project, habit, or goal into planner storage.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          input: { type: "string" }
        },
        required: ["input"]
      },
      async execute(_toolCallId: string, params: Record<string, unknown>) {
        return withPlannerRuntime(api, async (runtime) =>
          capturePlannerItem({
            db: runtime.db,
            input: String(params.input ?? "")
          })
        );
      }
    } as any);

    api.registerTool({
      name: "planner_query_items",
      label: "Planner Query Items",
      description: "Query planner items by type and status.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          type: { type: "string" },
          status: { type: "string" }
        }
      },
      async execute(_toolCallId: string, params: Record<string, unknown>) {
        return withPlannerRuntime(api, async (runtime) =>
          queryPlannerItems({
            db: runtime.db,
            type: typeof params.type === "string" ? params.type as never : undefined,
            status: typeof params.status === "string" ? params.status as never : undefined
          })
        );
      }
    } as any);

    api.registerTool({
      name: "planner_get_daily_context",
      label: "Planner Daily Context",
      description: "Build a concise list of the most relevant planner items for today.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          now: { type: "string" }
        },
        required: ["now"]
      },
      async execute(_toolCallId: string, params: Record<string, unknown>) {
        return withPlannerRuntime(api, async (runtime) =>
          buildDailyPlanningContext({
            db: runtime.db,
            now: String(params.now ?? new Date().toISOString())
          })
        );
      }
    } as any);

    api.registerTool({
      name: "planner_record_checkin",
      label: "Planner Record Checkin",
      description: "Persist an evening or weekly review check-in.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          kind: { type: "string" },
          content: { type: "string" },
          summary: { type: "string" },
          hurdles: { type: "string" }
        },
        required: ["kind", "content"]
      },
      async execute(_toolCallId: string, params: Record<string, unknown>) {
        return withPlannerRuntime(api, async (runtime) =>
          recordPlannerCheckin({
            db: runtime.db,
            kind: params.kind === "weekly" ? "weekly" : "evening",
            content: String(params.content ?? ""),
            summary: typeof params.summary === "string" ? params.summary : null,
            hurdles: typeof params.hurdles === "string" ? params.hurdles : null
          })
        );
      }
    } as any);

    api.registerTool({
      name: "planner_update_item",
      label: "Planner Update Item",
      description: "Update planner item status or progress metadata.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          status: { type: "string" },
          details: { type: "string" },
          lastProgressAt: { type: "string" }
        },
        required: ["id"]
      },
      async execute(_toolCallId: string, params: Record<string, unknown>) {
        return withPlannerRuntime(api, async (runtime) =>
          updatePlannerItem({
            db: runtime.db,
            id: String(params.id ?? ""),
            status: typeof params.status === "string" ? params.status as never : undefined,
            details: typeof params.details === "string" ? params.details : null,
            lastProgressAt:
              typeof params.lastProgressAt === "string" ? params.lastProgressAt : null
          })
        );
      }
    } as any);

    api.registerTool({
      name: "planner_get_weekly_review_context",
      label: "Planner Weekly Context",
      description: "Summarize recent planner activity for the weekly review.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {}
      },
      async execute() {
        return withPlannerRuntime(api, async (runtime) =>
          buildWeeklyReviewContext({
            db: runtime.db
          })
        );
      }
    } as any);

    api.registerService({
      id: "planner-runtime",
      async start(ctx) {
        await withPlannerRuntime(
          api,
          async (runtime) => {
            const config = await runtime.configStore.getConfig();
            await runPlannerBootstrap({
              db: runtime.db,
              cronClient: runtime.cronClient,
              messenger: {
                async sendOnboardingMessage(message: string) {
                  ctx.logger.info(message);
                }
              },
              config
            });
          },
          ctx.stateDir
        );
      }
    });
  }
};

export default plugin;

import { createOpenClawConfigStore } from "./config/plugin-config.js";
import { plannerExport } from "./commands/planner-export.js";
import { plannerPurge } from "./commands/planner-purge.js";
import { plannerReconfigure } from "./commands/planner-reconfigure.js";
import { plannerSetup } from "./commands/planner-setup.js";
import { buildPlannerStatus } from "./commands/planner-status.js";
import { runPlannerBootstrap } from "./install/bootstrap.js";
import { createPlannerCronDefinition } from "./cron/ensure-default-jobs.js";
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
  register(api: OpenClawPluginApi): Promise<void>;
};

type PlannerRuntime = ReturnType<typeof createPlannerRuntime>;

type CliCommandBuilder = {
  description(text: string): CliCommandBuilder;
  argument(signature: string, description: string): CliCommandBuilder;
  option(flag: string, description: string): CliCommandBuilder;
  action(handler: (...args: any[]) => unknown): CliCommandBuilder;
  command(name: string): CliCommandBuilder;
};

function createPlannerRuntime(api: OpenClawPluginApi) {
  const db = createPlannerDatabase(api.runtime.openClawHome);
  const configStore = createOpenClawConfigStore({
    pluginId: api.runtime.pluginId,
    runtimeConfig: api.runtime.config
  });
  const cronClient = createOpenClawCronClient(api.runtime.cron);
  const messenger = {
    async sendOnboardingMessage(message: string) {
      await api.runtime.messenger.sendMessage(message);
    }
  };

  return {
    db,
    configStore,
    cronClient,
    messenger,
    openClawHome: api.runtime.openClawHome
  };
}

async function buildRuntimePlannerStatus(args: {
  openClawHome: string;
  configStore: ReturnType<typeof createOpenClawConfigStore>;
}) {
  const config = await args.configStore.getConfig();
  const db = createPlannerDatabase(args.openClawHome);
  const bindings = await listCronBindings(db);
  db.close();

  const expectedJobCount = createPlannerCronDefinition({
    timezone: config.timezone ?? "UTC",
    morningTime: config.morningTime ?? "09:00",
    eveningTime: config.eveningTime ?? "21:00",
    weeklyReviewDay: config.weeklyReviewDay ?? "SU",
    weeklyReviewTime: config.weeklyReviewTime ?? "20:00"
  }).length;

  const cronHealth = !config.setupCompleted
    ? "missing"
    : !config.proactiveMessaging || bindings.length === expectedJobCount
      ? "healthy"
      : "missing";

  return buildPlannerStatus({
    setupCompleted: config.setupCompleted,
    cronHealth
  });
}

function registerPlannerCliCommands(program: CliCommandBuilder, runtime: PlannerRuntime) {
  program
    .command("setup")
    .description("Run first-time planner setup and create default reminder jobs.")
    .action(async (profile: Parameters<typeof plannerSetup>[0]["profile"]) =>
      plannerCliHandler({
        action: "setup",
        profile,
        runtime
      })
    );

  program
    .command("status")
    .description("Show planner setup state and cron health.")
    .action(async () =>
      plannerCliHandler({
        action: "status",
        runtime
      })
    );

  program
    .command("reconfigure")
    .description("Update planner schedule settings and resync reminder jobs.")
    .action(async (profile: Parameters<typeof plannerSetup>[0]["profile"]) =>
      plannerCliHandler({
        action: "reconfigure",
        profile,
        runtime
      })
    );

  program
    .command("export")
    .description("Export planner profile, items, and check-ins as JSON.")
    .action(async () =>
      plannerCliHandler({
        action: "export",
        runtime
      })
    );

  program
    .command("purge")
    .description("Delete planner-owned jobs and local planner data before uninstall.")
    .action(async () =>
      plannerCliHandler({
        action: "purge",
        runtime
      })
    );
}

const plugin: OpenClawPlugin = {
  id: "personal-planner",
  name: "Personal Planner",
  async register(api) {
    const runtime = createPlannerRuntime(api);

    api.registerCli(
      (program: CliCommandBuilder) => registerPlannerCliCommands(program, runtime),
      {
        commands: ["planner"],
        description: "Personal planner management commands"
      }
    );

    api.registerTool({
      name: "planner_capture_item",
      description: "Capture a natural-language task, project, habit, or goal into planner storage.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          input: { type: "string" }
        },
        required: ["input"]
      },
      async execute(_toolCallId, params) {
        return capturePlannerItem({
          db: runtime.db,
          input: String(params.input ?? "")
        });
      }
    });

    api.registerTool({
      name: "planner_query_items",
      description: "Query planner items by type and status.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          type: { type: "string" },
          status: { type: "string" }
        }
      },
      async execute(_toolCallId, params) {
        return queryPlannerItems({
          db: runtime.db,
          type: typeof params.type === "string" ? params.type as never : undefined,
          status: typeof params.status === "string" ? params.status as never : undefined
        });
      }
    });

    api.registerTool({
      name: "planner_get_daily_context",
      description: "Build a concise list of the most relevant planner items for today.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          now: { type: "string" }
        },
        required: ["now"]
      },
      async execute(_toolCallId, params) {
        return buildDailyPlanningContext({
          db: runtime.db,
          now: String(params.now ?? new Date().toISOString())
        });
      }
    });

    api.registerTool({
      name: "planner_record_checkin",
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
      async execute(_toolCallId, params) {
        return recordPlannerCheckin({
          db: runtime.db,
          kind: params.kind === "weekly" ? "weekly" : "evening",
          content: String(params.content ?? ""),
          summary: typeof params.summary === "string" ? params.summary : null,
          hurdles: typeof params.hurdles === "string" ? params.hurdles : null
        });
      }
    });

    api.registerTool({
      name: "planner_update_item",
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
      async execute(_toolCallId, params) {
        return updatePlannerItem({
          db: runtime.db,
          id: String(params.id ?? ""),
          status: typeof params.status === "string" ? params.status as never : undefined,
          details: typeof params.details === "string" ? params.details : null,
          lastProgressAt:
            typeof params.lastProgressAt === "string" ? params.lastProgressAt : null
        });
      }
    });

    api.registerTool({
      name: "planner_get_weekly_review_context",
      description: "Summarize recent planner activity for the weekly review.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {}
      },
      async execute() {
        return buildWeeklyReviewContext({
          db: runtime.db
        });
      }
    });

    api.registerService({
      id: "planner-runtime",
      async start() {
        const config = await runtime.configStore.getConfig();
        await runPlannerBootstrap({
          db: runtime.db,
          cronClient: runtime.cronClient,
          messenger: runtime.messenger,
          config
        });
      },
      async stop() {
        runtime.db.close();
      }
    });
  }
};

export async function plannerCliHandler(args: {
  action: "setup" | "status" | "reconfigure" | "export" | "purge";
  profile?: Parameters<typeof plannerSetup>[0]["profile"];
  runtime: ReturnType<typeof createPlannerRuntime>;
}) {
  switch (args.action) {
    case "setup":
      if (!args.profile) {
        throw new Error("planner setup requires profile settings");
      }
      return plannerSetup({
        ...args.runtime,
        profile: args.profile
      });
    case "status":
      return buildRuntimePlannerStatus({
        openClawHome: args.runtime.openClawHome,
        configStore: args.runtime.configStore
      });
    case "reconfigure":
      if (!args.profile) {
        throw new Error("planner reconfigure requires profile settings");
      }
      return plannerReconfigure({
        db: args.runtime.db,
        cronClient: args.runtime.cronClient,
        configStore: args.runtime.configStore,
        profile: args.profile
      });
    case "export":
      return plannerExport({ db: args.runtime.db });
    case "purge":
      return plannerPurge(args.runtime);
  }
}

export default plugin;

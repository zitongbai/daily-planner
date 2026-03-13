import type { DatabaseSync } from "node:sqlite";

import { getPluginState, setPluginState } from "../../storage/repos/plugin-state.js";
import { createPlannerCronDefinition, ensureDefaultJobs } from "../cron/ensure-default-jobs.js";
import type { CronClient } from "../cron/sync-job.js";
import { evaluateBootstrapState, type BootstrapCheckInput } from "./first-run-check.js";

export type BootstrapMessenger = {
  sendOnboardingMessage(message: string): Promise<void>;
};

export type BootstrapResult = {
  status: "setup_required" | "configured" | "degraded";
  notified: boolean;
  repairedJobs?: number;
  reason?: string;
};

export async function runPlannerBootstrap(args: {
  db: DatabaseSync;
  messenger: BootstrapMessenger;
  config: BootstrapCheckInput;
  cronClient?: CronClient;
}): Promise<BootstrapResult> {
  const state = await evaluateBootstrapState(args.config);

  if (state.status === "setup_required") {
    const alreadySent = await getPluginState(args.db, "bootstrap_message_sent");

    if (alreadySent !== "true") {
      await args.messenger.sendOnboardingMessage(
        "Personal Planner is installed but not configured. Run `openclaw planner setup` to finish setup."
      );
      await setPluginState(args.db, "bootstrap_message_sent", "true");
      return { status: state.status, reason: state.reason, notified: true };
    }

    return { status: state.status, reason: state.reason, notified: false };
  }

  if (state.status === "degraded") {
    return {
      status: state.status,
      reason: state.reason,
      notified: false
    };
  }

  if (!args.cronClient) {
    return { status: state.status, notified: false, repairedJobs: 0 };
  }

  try {
    const repairedJobs = await ensureDefaultJobs({
      db: args.db,
      cronClient: args.cronClient,
      definitions: createPlannerCronDefinition({
        timezone: args.config.timezone!,
        morningTime: args.config.morningTime!,
        eveningTime: args.config.eveningTime!,
        weeklyReviewDay: args.config.weeklyReviewDay ?? "SU",
        weeklyReviewTime: args.config.weeklyReviewTime!
      }),
      proactiveMessaging: args.config.proactiveMessaging ?? true
    });

    return { status: state.status, notified: false, repairedJobs };
  } catch (error) {
    return {
      status: "degraded",
      notified: false,
      reason: error instanceof Error ? error.message : "failed to sync planner cron jobs"
    };
  }
}

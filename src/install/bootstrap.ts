import { getPluginState, setPluginState } from "../storage/repos/plugin-state.js";
import type { DatabaseSync } from "node:sqlite";
import { evaluateBootstrapState, type BootstrapCheckInput } from "./first-run-check.js";

export type BootstrapMessenger = {
  sendOnboardingMessage(message: string): Promise<void>;
};

export type BootstrapResult = {
  status: "setup_required" | "configured" | "degraded";
  notified: boolean;
  reason?: string;
};

export async function runPlannerBootstrap(args: {
  db: DatabaseSync;
  messenger: BootstrapMessenger;
  config: BootstrapCheckInput;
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

  return { status: state.status, reason: "reason" in state ? state.reason : undefined, notified: false };
}

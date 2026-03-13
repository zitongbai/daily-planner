import type { PlannerCliProfileOptions } from "../cli/planner-profile.js";
import {
  printPlannerCliResult,
  runPlannerCliCommand,
  type CliCommandBuilder
} from "../core/planner-context.js";
import type { OpenClawPluginApi } from "../core/plugin-runtime.js";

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

export function registerPlannerCli(api: OpenClawPluginApi) {
  api.registerCli(
    ({ program }) => registerPlannerCliCommands(program as CliCommandBuilder, api),
    { commands: ["planner"] }
  );
}

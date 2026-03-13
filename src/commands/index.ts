import { registerPlannerChatCommand } from "./planner.js";
import { registerPlannerCli } from "./cli.js";
import type { OpenClawPluginApi } from "../core/plugin-runtime.js";

export function registerPlannerCommands(api: OpenClawPluginApi) {
  registerPlannerCli(api);
  registerPlannerChatCommand(api);
}

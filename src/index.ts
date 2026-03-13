import { registerPlannerCommands } from "./commands/index.js";
import { registerPlannerServices } from "./services/index.js";
import { registerPlannerTools } from "./tools/index.js";
import type { OpenClawPluginApi } from "./core/plugin-runtime.js";

export type OpenClawPlugin = {
  id: string;
  name: string;
  description: string;
  register(api: OpenClawPluginApi): Promise<void> | void;
};

const plugin: OpenClawPlugin = {
  id: "personal-planner",
  name: "Personal Planner",
  description: "A planning assistant plugin with bundled skill, persistent memory, and scheduled reviews.",
  register(api) {
    registerPlannerCommands(api);
    registerPlannerTools(api);
    registerPlannerServices(api);
  }
};

export default plugin;

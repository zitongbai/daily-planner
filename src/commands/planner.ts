import { runPlannerCliCommand } from "../core/planner-context.js";
import type { OpenClawPluginApi } from "../core/plugin-runtime.js";

export function registerPlannerChatCommand(api: OpenClawPluginApi) {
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
      return {
        text:
          typeof result === "string"
            ? result
            : "summary" in result
              ? result.summary
              : JSON.stringify(result)
      };
    }
  });
}

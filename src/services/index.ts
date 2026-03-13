import { runPlannerBootstrap } from "../app/bootstrap/bootstrap.js";
import { withPlannerRuntime } from "../core/planner-context.js";
import type { OpenClawPluginApi } from "../core/plugin-runtime.js";

export function registerPlannerServices(api: OpenClawPluginApi) {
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

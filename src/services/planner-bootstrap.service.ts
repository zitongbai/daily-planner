import type { DatabaseSync } from "node:sqlite";

import type { BootstrapCheckInput, BootstrapState } from "../install/first-run-check.js";
import { runPlannerBootstrap, type BootstrapMessenger } from "../install/bootstrap.js";

export type PlannerBootstrapService = {
  run(): Promise<BootstrapState["status"]>;
};

export function createPlannerBootstrapService(args: {
  db: DatabaseSync;
  messenger: BootstrapMessenger;
  config: BootstrapCheckInput;
}): PlannerBootstrapService {
  return {
    async run() {
      const result = await runPlannerBootstrap(args);
      return result.status;
    }
  };
}

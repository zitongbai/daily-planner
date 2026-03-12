import type { PlannerBootstrapService } from "../services/planner-bootstrap.service.js";

export type SessionStartHook = {
  onSessionStart(): Promise<string>;
};

export function createSessionStartHook(
  bootstrapService: PlannerBootstrapService
): SessionStartHook {
  return {
    async onSessionStart() {
      return bootstrapService.run();
    }
  };
}

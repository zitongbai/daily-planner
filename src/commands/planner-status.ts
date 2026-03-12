export type PlannerStatusInput = {
  setupCompleted: boolean;
  cronHealth: "healthy" | "missing" | "degraded";
};

export type PlannerStatus = {
  summary: string;
  setupCompleted: boolean;
  cronHealth: PlannerStatusInput["cronHealth"];
};

export async function buildPlannerStatus(
  input: PlannerStatusInput
): Promise<PlannerStatus> {
  return {
    summary: `Planner setup is ${input.setupCompleted ? "complete" : "incomplete"}; cron health is ${input.cronHealth}.`,
    setupCompleted: input.setupCompleted,
    cronHealth: input.cronHealth
  };
}

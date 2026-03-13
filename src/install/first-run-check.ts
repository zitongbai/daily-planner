export type BootstrapCheckInput = {
  setupCompleted: boolean;
  timezone?: string | null;
  morningTime?: string | null;
  eveningTime?: string | null;
  weeklyReviewDay?: string | null;
  weeklyReviewTime?: string | null;
  proactiveMessaging?: boolean | null;
};

export type BootstrapState =
  | { status: "setup_required"; reason: string }
  | { status: "configured" }
  | { status: "degraded"; reason: string };

export async function evaluateBootstrapState(
  input: BootstrapCheckInput
): Promise<BootstrapState> {
  if (!input.setupCompleted) {
    return {
      status: "setup_required",
      reason: "setup has not completed"
    };
  }

  const missingRequiredField = [
    input.timezone,
    input.morningTime,
    input.eveningTime,
    input.weeklyReviewTime
  ].some((value) => !value);

  if (missingRequiredField) {
    return {
      status: "degraded",
      reason: "planner schedule configuration is incomplete"
    };
  }

  return { status: "configured" };
}

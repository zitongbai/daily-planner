export type PlannerPluginConfig = {
  enabled: boolean;
  timezone?: string;
  morningTime?: string;
  eveningTime?: string;
  weeklyReviewDay?: string;
  weeklyReviewTime?: string;
  proactiveMessaging: boolean;
  setupCompleted: boolean;
};

export type PlannerConfigStore = {
  getConfig(): Promise<PlannerPluginConfig>;
  updateConfig(
    patch: Partial<PlannerPluginConfig>
  ): Promise<PlannerPluginConfig>;
};

export function createMemoryPlannerConfigStore(
  initial?: Partial<PlannerPluginConfig>
): PlannerConfigStore {
  let config: PlannerPluginConfig = {
    enabled: true,
    proactiveMessaging: true,
    setupCompleted: false,
    ...initial
  };

  return {
    async getConfig() {
      return { ...config };
    },
    async updateConfig(patch) {
      config = {
        ...config,
        ...patch
      };

      return { ...config };
    }
  };
}

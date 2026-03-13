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

export type OpenClawRuntimeConfig = {
  getConfig(pluginId: string): Promise<Partial<PlannerPluginConfig> | undefined>;
  updateConfig(
    pluginId: string,
    next: PlannerPluginConfig
  ): Promise<Partial<PlannerPluginConfig> | undefined>;
};

function applyPlannerConfigDefaults(
  config?: Partial<PlannerPluginConfig>
): PlannerPluginConfig {
  return {
    enabled: true,
    weeklyReviewDay: "SU",
    proactiveMessaging: true,
    setupCompleted: false,
    ...config
  };
}

export function createMemoryPlannerConfigStore(
  initial?: Partial<PlannerPluginConfig>
): PlannerConfigStore {
  let config = applyPlannerConfigDefaults(initial);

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

export function createOpenClawConfigStore(args: {
  pluginId: string;
  runtimeConfig: OpenClawRuntimeConfig;
}): PlannerConfigStore {
  return {
    async getConfig() {
      const current = await args.runtimeConfig.getConfig(args.pluginId);
      return applyPlannerConfigDefaults(current);
    },
    async updateConfig(patch) {
      const current = await this.getConfig();
      const next = applyPlannerConfigDefaults({
        ...current,
        ...patch
      });
      const updated = await args.runtimeConfig.updateConfig(args.pluginId, next);
      return applyPlannerConfigDefaults(updated ?? next);
    }
  };
}

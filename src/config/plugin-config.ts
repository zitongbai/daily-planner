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
  loadConfig(): Promise<Record<string, unknown> | undefined> | Record<string, unknown> | undefined;
  writeConfigFile(next: Record<string, unknown>): Promise<void> | void;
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
  async function readPluginConfig(): Promise<Partial<PlannerPluginConfig> | undefined> {
    const cfg = await args.runtimeConfig.loadConfig();
    const plugins = cfg?.plugins as { entries?: Record<string, { config?: unknown }> } | undefined;
    const pluginEntry = plugins?.entries?.[args.pluginId];
    const pluginConfig = pluginEntry?.config;

    if (!pluginConfig || typeof pluginConfig !== "object") {
      return undefined;
    }

    return pluginConfig as Partial<PlannerPluginConfig>;
  }

  return {
    async getConfig() {
      const current = await readPluginConfig();
      return applyPlannerConfigDefaults(current);
    },
    async updateConfig(patch) {
      const current = await this.getConfig();
      const next = applyPlannerConfigDefaults({
        ...current,
        ...patch
      });
      const cfg = (await args.runtimeConfig.loadConfig()) ?? {};
      const nextCfg = {
        ...cfg,
        plugins: {
          ...((cfg.plugins as Record<string, unknown> | undefined) ?? {}),
          entries: {
            ...((((cfg.plugins as { entries?: Record<string, unknown> } | undefined)?.entries) ?? {})),
            [args.pluginId]: {
              ...((((cfg.plugins as { entries?: Record<string, { enabled?: boolean; hooks?: unknown; config?: unknown }> } | undefined)?.entries?.[args.pluginId]) ?? {})),
              enabled: true,
              config: next
            }
          }
        }
      } as Record<string, unknown>;

      await args.runtimeConfig.writeConfigFile(nextCfg);
      return applyPlannerConfigDefaults(next);
    }
  };
}

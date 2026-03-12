export type PlannerRegistration = {
  commands: string[];
  tools: string[];
  services: string[];
  hooks: string[];
};

const plugin: PlannerRegistration = {
  commands: [],
  tools: [],
  services: [],
  hooks: []
};

export default plugin;

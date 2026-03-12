import { describe, expect, it } from "vitest";

import plugin from "../../src/index";

describe("plugin registration", () => {
  it("registers commands, tools, and bootstrap services", () => {
    expect(plugin).toBeDefined();
    expect(plugin.commands.length).toBeGreaterThan(0);
    expect(plugin.tools.length).toBeGreaterThan(0);
    expect(plugin.services.length).toBeGreaterThan(0);
  });
});

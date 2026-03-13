import { describe, expect, it } from "vitest";

import { registerPlannerCommands } from "../../src/commands";
import { registerPlannerServices } from "../../src/services";
import { registerPlannerTools } from "../../src/tools";

describe("planner plugin registrars", () => {
  it("exports dedicated command, tool, and service registrars", () => {
    expect(typeof registerPlannerCommands).toBe("function");
    expect(typeof registerPlannerTools).toBe("function");
    expect(typeof registerPlannerServices).toBe("function");
  });
});

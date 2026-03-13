import { describe, expect, it } from "vitest";

import { registerPlannerChatCommand } from "../../src/commands/planner";
import { registerPlannerCli } from "../../src/commands/cli";

describe("planner command registrars", () => {
  it("exports dedicated CLI and chat command registration functions", () => {
    expect(typeof registerPlannerCli).toBe("function");
    expect(typeof registerPlannerChatCommand).toBe("function");
  });
});

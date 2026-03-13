import { describe, expect, it } from "vitest";

import { runPlannerBootstrap } from "../../src/app/bootstrap/bootstrap";
import { evaluateBootstrapState } from "../../src/app/bootstrap/first-run-check";
import {
  createMemoryCronClient,
  createPlannerCronDefinition,
  ensureDefaultJobs
} from "../../src/app/cron/ensure-default-jobs";

describe("planner app module exports", () => {
  it("exposes bootstrap and cron modules through the app namespace", () => {
    expect(typeof runPlannerBootstrap).toBe("function");
    expect(typeof evaluateBootstrapState).toBe("function");
    expect(typeof createPlannerCronDefinition).toBe("function");
    expect(typeof createMemoryCronClient).toBe("function");
    expect(typeof ensureDefaultJobs).toBe("function");
  });
});

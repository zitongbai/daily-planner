import { describe, expect, it } from "vitest";

import { evaluateBootstrapState } from "../../src/install/first-run-check";

describe("evaluateBootstrapState", () => {
  it("requires setup when setupCompleted is false", async () => {
    const result = await evaluateBootstrapState({
      setupCompleted: false
    });

    expect(result.status).toBe("setup_required");
  });
});

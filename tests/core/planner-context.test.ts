import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  createPlannerRuntime,
  resolvePlannerStateDir,
  withPlannerRuntime
} from "../../src/core/planner-context";
import type { OpenClawPluginApi } from "../../src/core/plugin-runtime";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

function createApi(stateDir: string): OpenClawPluginApi {
  let configState: Record<string, unknown> = {};

  return {
    id: "personal-planner",
    name: "Personal Planner",
    config: configState,
    runtime: {
      config: {
        loadConfig() {
          return configState;
        },
        async writeConfigFile(next) {
          configState = next;
        }
      },
      state: {
        resolveStateDir() {
          return stateDir;
        }
      }
    },
    logger: {
      info() {},
      warn() {},
      error() {}
    },
    registerTool() {},
    registerCli() {},
    registerService() {}
  };
}

describe("planner context", () => {
  it("resolves the planner state directory from the runtime by default", () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-context-state-"));
    tempDirs.push(baseDir);

    expect(resolvePlannerStateDir(createApi(baseDir))).toBe(baseDir);
  });

  it("creates runtime resources and runs work against a temp state directory", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-context-runtime-"));
    tempDirs.push(baseDir);
    const api = createApi(baseDir);

    const runtime = createPlannerRuntime(api);
    const config = await runtime.configStore.getConfig();

    expect(runtime.stateDir).toBe(baseDir);
    expect(config.setupCompleted).toBe(false);
    runtime.db.close();

    const result = await withPlannerRuntime(api, async (plannerRuntime) => {
      const row = plannerRuntime.db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'items'")
        .get() as { name?: string } | undefined;
      return row?.name ?? null;
    });

    expect(result).toBe("items");
  });
});

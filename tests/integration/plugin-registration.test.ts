import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import plugin from "../../src/index";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("plugin registration", () => {
  it("exports the official plugin object shape", () => {
    expect(plugin).toBeDefined();
    expect(plugin.id).toBe("personal-planner");
    expect(plugin.name).toBe("Personal Planner");
    expect(typeof plugin.register).toBe("function");
  });

  it("registers CLI, tools, and a runtime service through the official api", async () => {
    const baseDir = mkdtempSync(path.join(tmpdir(), "planner-runtime-"));
    tempDirs.push(baseDir);
    const registered = {
      cli: [] as Array<{ setup: unknown; meta: unknown }>,
      tools: [] as Array<{ name: string; description: string; execute: unknown }>,
      services: [] as Array<{ id: string; start: unknown; stop?: unknown }>
    };
    const cronJobs: Array<{ jobName: string }> = [];
    const configState = {
      enabled: true,
      proactiveMessaging: true,
      setupCompleted: true,
      timezone: "Asia/Shanghai",
      morningTime: "08:30",
      eveningTime: "21:30",
      weeklyReviewDay: "SU",
      weeklyReviewTime: "20:00"
    };

    await plugin.register({
      runtime: {
        pluginId: "personal-planner",
        openClawHome: baseDir,
        config: {
          async getConfig() {
            return { ...configState };
          },
          async updateConfig(next) {
            Object.assign(configState, next);
            return { ...configState };
          }
        },
        cron: {
          async upsertJob(job) {
            cronJobs.push({ jobName: job.jobName });
            return { jobId: job.jobName };
          },
          async deleteJob() {}
        },
        messenger: {
          async sendMessage() {}
        }
      },
      registerCli(setup, meta) {
        registered.cli.push({ setup, meta });
      },
      registerTool(tool) {
        registered.tools.push(tool);
      },
      registerService(service) {
        registered.services.push(service);
      }
    });

    expect(registered.cli).toHaveLength(1);
    expect(registered.tools).toHaveLength(6);
    expect(registered.services).toHaveLength(1);
    expect(registered.cli[0]?.meta).toMatchObject({
      commands: ["planner"],
      description: "Personal planner management commands"
    });
    expect(typeof registered.cli[0]?.setup).toBe("function");

    const subcommands: string[] = [];
    const createBuilder = (): {
      description(text: string): ReturnType<typeof createBuilder>;
      argument(signature: string, description: string): ReturnType<typeof createBuilder>;
      option(flag: string, description: string): ReturnType<typeof createBuilder>;
      action(handler: (...args: unknown[]) => unknown): ReturnType<typeof createBuilder>;
      command(name: string): ReturnType<typeof createBuilder>;
    } => ({
      description() {
        return this;
      },
      argument() {
        return this;
      },
      option() {
        return this;
      },
      action() {
        return this;
      },
      command(name: string) {
        subcommands.push(name);
        return createBuilder();
      }
    });

    (registered.cli[0]?.setup as (program: ReturnType<typeof createBuilder>) => void)(
      createBuilder()
    );
    expect(subcommands).toEqual([
      "setup",
      "status",
      "reconfigure",
      "export",
      "purge"
    ]);

    const service = registered.services[0];
    expect(service?.id).toBe("planner-runtime");
    await service?.start?.();
    expect(cronJobs).toHaveLength(3);
  });
});

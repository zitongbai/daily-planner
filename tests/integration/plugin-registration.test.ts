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
      services: [] as Array<{ id: string; start: unknown; stop?: unknown }>,
      commands: [] as Array<{ name: string; handler: unknown }>
    };
    const cronJobs: Array<{ jobName: string }> = [];
    const configState = {
      plugins: {
        entries: {
          "personal-planner": {
            config: {
              enabled: true,
              proactiveMessaging: true,
              setupCompleted: true,
              timezone: "Asia/Shanghai",
              morningTime: "08:30",
              eveningTime: "21:30",
              weeklyReviewDay: "SU",
              weeklyReviewTime: "20:00"
            }
          }
        }
      }
    };

    await plugin.register({
      id: "personal-planner",
      name: "Personal Planner",
      config: configState,
      pluginConfig: {
        enabled: true,
        proactiveMessaging: true,
        setupCompleted: true
      },
      logger: {
        info() {},
        warn() {},
        error() {}
      },
      runtime: {
        config: {
          loadConfig() {
            return { ...configState };
          },
          async writeConfigFile(next) {
            Object.assign(configState, next);
          }
        },
        state: {
          resolveStateDir() {
            return baseDir;
          }
        },
        cron: {
          async upsertJob(job) {
            cronJobs.push({ jobName: job.jobName });
            return { jobId: job.jobName };
          },
          async deleteJob() {}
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
      },
      registerCommand(command) {
        registered.commands.push(command);
      }
    });

    expect(registered.cli).toHaveLength(1);
    expect(registered.tools).toHaveLength(6);
    expect(registered.services).toHaveLength(1);
    expect(registered.commands).toHaveLength(1);
    expect(registered.tools.map((tool) => tool.name)).toEqual([
      "planner_capture_item",
      "planner_query_items",
      "planner_get_daily_context",
      "planner_record_checkin",
      "planner_update_item",
      "planner_get_weekly_review_context"
    ]);
    expect(registered.cli[0]?.meta).toMatchObject({
      commands: ["planner"]
    });
    expect(typeof registered.cli[0]?.setup).toBe("function");
    expect(registered.services[0]?.id).toBe("planner-runtime");
    expect(registered.commands[0]?.name).toBe("planner");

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

    (registered.cli[0]?.setup as (ctx: { program: ReturnType<typeof createBuilder> }) => void)({
      program: createBuilder()
    });
    expect(subcommands).toEqual([
      "planner",
      "setup",
      "status",
      "reconfigure",
      "export",
      "purge"
    ]);

    const service = registered.services[0];
    expect(service?.id).toBe("planner-runtime");
    await service?.start?.({
      config: configState,
      stateDir: baseDir,
      logger: {
        info() {},
        warn() {},
        error() {}
      }
    });
    expect(cronJobs).toHaveLength(3);
  });

  it("returns planner status in chat and rejects unsupported chat actions", async () => {
    const registered = {
      commands: [] as Array<{ name: string; handler: (ctx: { args?: string; channel: string }) => Promise<{ text: string }> }>
    };

    await plugin.register({
      id: "personal-planner",
      name: "Personal Planner",
      config: {
        plugins: {
          entries: {
            "personal-planner": {
              config: {
                enabled: true,
                proactiveMessaging: true,
                setupCompleted: false
              }
            }
          }
        }
      },
      pluginConfig: {
        enabled: true,
        proactiveMessaging: true,
        setupCompleted: false
      },
      logger: {
        info() {},
        warn() {},
        error() {}
      },
      runtime: {
        config: {
          loadConfig() {
            return {
              plugins: {
                entries: {
                  "personal-planner": {
                    config: {
                      enabled: true,
                      proactiveMessaging: true,
                      setupCompleted: false
                    }
                  }
                }
              }
            };
          },
          async writeConfigFile() {}
        },
        state: {
          resolveStateDir() {
            const baseDir = mkdtempSync(path.join(tmpdir(), "planner-chat-command-"));
            tempDirs.push(baseDir);
            return baseDir;
          }
        }
      },
      registerCli() {},
      registerTool() {},
      registerService() {},
      registerCommand(command) {
        registered.commands.push(command);
      }
    });

    const plannerCommand = registered.commands[0];
    const status = await plannerCommand!.handler({
      args: "status",
      channel: "test"
    });
    const unsupported = await plannerCommand!.handler({
      args: "setup",
      channel: "test"
    });

    expect(status.text).toContain("setup");
    expect(unsupported.text).toContain("supports `status` in chat");
  });
});

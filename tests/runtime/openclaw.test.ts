import os from "node:os";

import { describe, expect, it, vi } from "vitest";

import {
  createOpenClawCronClient,
  inferOpenClawProfileArgs,
  parsePlannerSchedule
} from "../../src/core/plugin-runtime";

describe("inferOpenClawProfileArgs", () => {
  it("maps the dev state directory to --dev", () => {
    expect(inferOpenClawProfileArgs("/Users/test/.openclaw-dev", "/Users/test")).toEqual(["--dev"]);
  });

  it("maps named profiles to --profile", () => {
    expect(inferOpenClawProfileArgs("/Users/test/.openclaw-work", "/Users/test")).toEqual(["--profile", "work"]);
  });
});

describe("parsePlannerSchedule", () => {
  it("converts planner schedules into cron expressions", () => {
    expect(parsePlannerSchedule("FREQ=DAILY;BYHOUR=08;BYMINUTE=30;TZID=Asia/Shanghai")).toEqual({
      expr: "30 08 * * *",
      tz: "Asia/Shanghai"
    });

    expect(parsePlannerSchedule("FREQ=WEEKLY;BYDAY=SU;BYHOUR=20;BYMINUTE=00;TZID=Asia/Shanghai")).toEqual({
      expr: "00 20 * * 0",
      tz: "Asia/Shanghai"
    });
  });
});

describe("createOpenClawCronClient", () => {
  it("uses the OpenClaw CLI to add planner cron jobs when runtime cron is unavailable", async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({
        stdout: JSON.stringify({ jobs: [] }),
        stderr: "",
        code: 0,
        signal: null,
        killed: false,
        termination: "exit"
      })
      .mockResolvedValueOnce({
        stdout: JSON.stringify({ id: "cron-1" }),
        stderr: "",
        code: 0,
        signal: null,
        killed: false,
        termination: "exit"
      });

    const client = createOpenClawCronClient({
      systemRunner: runner,
      stateDir: `${os.homedir()}/.openclaw-dev`
    });

    const result = await client?.upsertJob({
      key: "morning",
      jobName: "personal-planner:morning",
      schedule: "FREQ=DAILY;BYHOUR=08;BYMINUTE=30;TZID=Asia/Shanghai",
      prompt: "Morning review",
      scheduleHash: "hash"
    });

    expect(result).toEqual({ jobId: "cron-1" });
    expect(runner).toHaveBeenNthCalledWith(
      1,
      ["openclaw", "--dev", "cron", "list", "--all", "--json"],
      { timeoutMs: 30_000 }
    );
    expect(runner).toHaveBeenNthCalledWith(
      2,
      [
        "openclaw",
        "--dev",
        "cron",
        "add",
        "--name",
        "personal-planner:morning",
        "--cron",
        "30 08 * * *",
        "--tz",
        "Asia/Shanghai",
        "--session",
        "isolated",
        "--message",
        "Morning review",
        "--json"
      ],
      { timeoutMs: 30_000 }
    );
  });

  it("edits an existing planner cron job when one already exists", async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({
        stdout: JSON.stringify({
          jobs: [{ id: "cron-1", name: "personal-planner:morning" }]
        }),
        stderr: "",
        code: 0,
        signal: null,
        killed: false,
        termination: "exit"
      })
      .mockResolvedValueOnce({
        stdout: "",
        stderr: "",
        code: 0,
        signal: null,
        killed: false,
        termination: "exit"
      });

    const client = createOpenClawCronClient({
      systemRunner: runner,
      stateDir: `${os.homedir()}/.openclaw-dev`
    });

    const result = await client?.upsertJob({
      key: "morning",
      jobName: "personal-planner:morning",
      schedule: "FREQ=DAILY;BYHOUR=08;BYMINUTE=30;TZID=Asia/Shanghai",
      prompt: "Morning review",
      scheduleHash: "hash"
    });

    expect(result).toEqual({ jobId: "cron-1" });
    expect(runner).toHaveBeenNthCalledWith(
      2,
      [
        "openclaw",
        "--dev",
        "cron",
        "edit",
        "cron-1",
        "--cron",
        "30 08 * * *",
        "--tz",
        "Asia/Shanghai",
        "--session",
        "isolated",
        "--message",
        "Morning review"
      ],
      { timeoutMs: 30_000 }
    );
  });
});

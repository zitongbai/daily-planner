# OpenClaw Personal Planner Plugin Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an OpenClaw plugin that bundles a personal-planner skill, stores planner memory locally, guides first-time setup, manages three proactive cron reminders, and supports explicit purge-before-uninstall cleanup.

**Architecture:** The plugin owns lifecycle, storage, commands, cron orchestration, and agent tools. A bundled skill defines the planner persona, principles, and tool-usage rules. SQLite is the planner source of truth, while plugin config stores only system-level schedule and enablement settings. OpenClaw-facing concerns are isolated behind thin adapters so the codebase remains testable without a local OpenClaw runtime.

**Tech Stack:** TypeScript, Node.js, OpenClaw plugin APIs, SQLite, SQL migrations, npm packaging

---

## Test Environment Constraint

Assume the implementation machine does **not** have OpenClaw installed.

Therefore:

- all required tests in this plan must run locally without the OpenClaw runtime
- OpenClaw-specific interactions must be isolated behind thin adapters or mocked interfaces
- runtime verification against a real OpenClaw host is deferred until a later environment is available

### Task 1: Scaffold plugin package metadata

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `openclaw.plugin.json`
- Test: `README.md`

**Step 1: Write the failing metadata expectation**

Document the expected package shape in `README.md`:

```md
The package must expose a compiled plugin entry point, include `openclaw.extensions`,
and declare bundled skills in `openclaw.plugin.json`.
```

**Step 2: Run validation to verify metadata is missing**

Run: `test -f package.json && test -f openclaw.plugin.json && test -f tsconfig.json`
Expected: command exits non-zero because the files do not exist yet

**Step 3: Write minimal package metadata**

Create:

- `package.json` with package name, version, build scripts, and `openclaw.extensions`
- `tsconfig.json` for compiling `src/**/*.ts` to `dist/`
- `openclaw.plugin.json` with plugin id, entry point, skills directory, and config schema

Do not require a local OpenClaw binary for validation in this task.

**Step 4: Run validation to verify metadata exists**

Run: `test -f package.json && test -f openclaw.plugin.json && test -f tsconfig.json`
Expected: command exits zero

**Step 5: Commit**

```bash
git add package.json tsconfig.json openclaw.plugin.json README.md
git commit -m "chore: scaffold plugin metadata"
```

### Task 2: Add repository documentation and install guidance

**Files:**
- Create: `README.md`
- Create: `docs/architecture.md`
- Create: `docs/data-model.md`
- Create: `docs/publishing.md`

**Step 1: Write the failing docs checklist**

Add this checklist to the top of `README.md` draft:

```md
- [ ] Install as an OpenClaw plugin
- [ ] Run first-time setup
- [ ] Understand the three reminders
- [ ] Know how to purge before uninstall
```

**Step 2: Run validation to verify docs are incomplete**

Run: `rg -n "purge before uninstall|three reminders|first-time setup" README.md docs || true`
Expected: no matches or incomplete matches because the docs do not exist yet

**Step 3: Write minimal docs**

Create:

- install and setup instructions in `README.md`
- architecture overview in `docs/architecture.md`
- table-level data model summary in `docs/data-model.md`
- npm + GitHub release flow in `docs/publishing.md`

**Step 4: Run validation to verify docs exist**

Run: `test -f README.md && test -f docs/architecture.md && test -f docs/data-model.md && test -f docs/publishing.md`
Expected: command exits zero

**Step 5: Commit**

```bash
git add README.md docs/architecture.md docs/data-model.md docs/publishing.md
git commit -m "docs: add plugin usage and architecture guides"
```

### Task 3: Scaffold plugin entry point and module layout

**Files:**
- Create: `src/index.ts`
- Create: `src/commands/.gitkeep`
- Create: `src/tools/.gitkeep`
- Create: `src/cron/.gitkeep`
- Create: `src/install/.gitkeep`
- Create: `src/services/.gitkeep`
- Create: `src/hooks/.gitkeep`
- Create: `src/storage/.gitkeep`
- Create: `src/domain/.gitkeep`
- Test: `package.json`

**Step 1: Write the failing build expectation**

Add a build script to `package.json`:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json"
  }
}
```

**Step 2: Run build to verify entry point is missing**

Run: `npm run build`
Expected: FAIL because `src/index.ts` and the source tree do not exist yet

**Step 3: Write minimal plugin entry point**

Create `src/index.ts` that exports a minimal plugin registration surface independent of a live OpenClaw process, and create the source directories so later tasks have stable paths.

**Step 4: Run build to verify compile succeeds**

Run: `npm run build`
Expected: PASS with `dist/index.js` generated

**Step 5: Commit**

```bash
git add src package.json
git commit -m "chore: scaffold plugin source layout"
```

### Task 4: Add SQLite path management and migration bootstrap

**Files:**
- Create: `src/storage/paths.ts`
- Create: `src/storage/db.ts`
- Create: `src/storage/schema.ts`
- Create: `src/storage/migrations/0001_init.sql`
- Create: `src/storage/migrations/0002_indexes.sql`
- Create: `tests/storage/db.test.ts`

**Step 1: Write the failing storage test**

```ts
import { describe, expect, it } from "vitest";
import { getPlannerDbPaths } from "../../src/storage/paths";

describe("getPlannerDbPaths", () => {
  it("returns deterministic db and migration paths", () => {
    const paths = getPlannerDbPaths("/tmp/openclaw-home");
    expect(paths.dbFile.endsWith("personal-planner/planner.sqlite")).toBe(true);
    expect(paths.migrationsDir.endsWith("src/storage/migrations")).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/storage/db.test.ts`
Expected: FAIL with missing module errors

**Step 3: Write minimal storage bootstrap**

Implement:

- planner storage directory resolution
- SQLite connection bootstrap
- migration runner
- initial schema files for plugin state, profile, items, checkins, item history, and cron bindings

Keep storage logic free of direct OpenClaw runtime imports.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/storage/db.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/storage tests/storage
git commit -m "feat: add sqlite bootstrap and migrations"
```

### Task 5: Implement repository layer for planner state

**Files:**
- Create: `src/storage/repos/plugin-state.ts`
- Create: `src/storage/repos/user-profile.ts`
- Create: `src/storage/repos/items.ts`
- Create: `src/storage/repos/checkins.ts`
- Create: `src/storage/repos/cron-bindings.ts`
- Create: `tests/storage/repos.test.ts`

**Step 1: Write the failing repository test**

```ts
import { describe, expect, it } from "vitest";

describe("planner repositories", () => {
  it("persists user profile and cron bindings", async () => {
    const profile = await saveUserProfile({
      timezone: "Asia/Shanghai",
      morningTime: "08:30",
      eveningTime: "21:30",
      weeklyReviewDay: "SU",
      weeklyReviewTime: "20:00"
    });

    expect(profile.timezone).toBe("Asia/Shanghai");

    await saveCronBinding("morning", "job-1", "hash-a");
    const binding = await getCronBinding("morning");
    expect(binding?.jobId).toBe("job-1");
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/storage/repos.test.ts`
Expected: FAIL with missing repository symbols

**Step 3: Write minimal repository layer**

Implement CRUD helpers for:

- plugin state
- user profile
- planner items
- check-ins
- cron bindings

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/storage/repos.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/storage/repos tests/storage/repos.test.ts
git commit -m "feat: add planner repository layer"
```

### Task 6: Implement planner domain normalization and item typing

**Files:**
- Create: `src/domain/normalize.ts`
- Create: `src/domain/classify.ts`
- Create: `tests/domain/classify.test.ts`

**Step 1: Write the failing classification test**

```ts
import { describe, expect, it } from "vitest";
import { classifyCapturedText } from "../../src/domain/classify";

describe("classifyCapturedText", () => {
  it("classifies a deadline-like statement as a task", () => {
    expect(classifyCapturedText("提醒我下周提交 ICRA 视频").type).toBe("task");
  });

  it("classifies a build idea as a project or goal", () => {
    expect(["project", "goal"]).toContain(
      classifyCapturedText("我想做一个文献管理系统").type
    );
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/domain/classify.test.ts`
Expected: FAIL with missing classifier implementation

**Step 3: Write minimal normalization and classification**

Implement:

- input trimming and normalization
- heuristic initial type inference for task/project/habit/goal
- source text preservation for later refinement

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/domain/classify.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/domain tests/domain
git commit -m "feat: add planner item normalization and classification"
```

### Task 7: Implement setup and bootstrap flow

**Files:**
- Create: `src/install/first-run-check.ts`
- Create: `src/install/bootstrap.ts`
- Create: `src/services/planner-bootstrap.service.ts`
- Create: `src/hooks/session-start.ts`
- Create: `tests/install/bootstrap.test.ts`

**Step 1: Write the failing bootstrap test**

```ts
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
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/install/bootstrap.test.ts`
Expected: FAIL with missing bootstrap implementation

**Step 3: Write minimal bootstrap flow**

Implement:

- setup-required detection
- one-time onboarding message guard
- service entry point to run bootstrap checks at startup
- optional session-start reminder hook wrapper

Represent OpenClaw-facing message delivery through an injectable adapter that can be mocked in tests.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/install/bootstrap.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/install src/services src/hooks tests/install
git commit -m "feat: add first-run bootstrap flow"
```

### Task 8: Implement user-facing planner commands

**Files:**
- Create: `src/commands/planner-setup.ts`
- Create: `src/commands/planner-status.ts`
- Create: `src/commands/planner-reconfigure.ts`
- Create: `src/commands/planner-export.ts`
- Create: `src/commands/planner-purge.ts`
- Create: `tests/commands/planner-commands.test.ts`

**Step 1: Write the failing command test**

```ts
import { describe, expect, it } from "vitest";
import { buildPlannerStatus } from "../../src/commands/planner-status";

describe("buildPlannerStatus", () => {
  it("reports setup and cron health", async () => {
    const result = await buildPlannerStatus({
      setupCompleted: true,
      cronHealth: "healthy"
    });

    expect(result.summary).toContain("healthy");
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/commands/planner-commands.test.ts`
Expected: FAIL with missing command implementation

**Step 3: Write minimal planner commands**

Implement:

- setup interaction and persistence
- status summary
- reconfigure flow
- export flow
- purge flow that deletes planner-owned jobs and local data

Design command handlers so business logic can be tested without the OpenClaw CLI present.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/commands/planner-commands.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/commands tests/commands
git commit -m "feat: add planner lifecycle commands"
```

### Task 9: Implement cron naming, synchronization, and cleanup

**Files:**
- Create: `src/cron/names.ts`
- Create: `src/cron/prompts.ts`
- Create: `src/cron/sync-job.ts`
- Create: `src/cron/ensure-default-jobs.ts`
- Create: `src/cron/delete-jobs.ts`
- Create: `tests/cron/ensure-default-jobs.test.ts`

**Step 1: Write the failing cron sync test**

```ts
import { describe, expect, it } from "vitest";
import { getDefaultPlannerJobNames } from "../../src/cron/names";

describe("getDefaultPlannerJobNames", () => {
  it("returns morning, evening, and weekly names", () => {
    expect(getDefaultPlannerJobNames()).toEqual([
      "personal-planner:morning",
      "personal-planner:evening",
      "personal-planner:weekly"
    ]);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/cron/ensure-default-jobs.test.ts`
Expected: FAIL with missing cron implementation

**Step 3: Write minimal cron orchestration**

Implement:

- stable job naming
- morning/evening/weekly prompt templates
- create/update/delete behavior
- schedule hash comparison for idempotent repair

Model cron operations behind a client interface that tests can fake without a real scheduler.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/cron/ensure-default-jobs.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/cron tests/cron
git commit -m "feat: add planner cron orchestration"
```

### Task 10: Implement agent tools for planner workflows

**Files:**
- Create: `src/tools/planner_capture_item.ts`
- Create: `src/tools/planner_query_items.ts`
- Create: `src/tools/planner_get_daily_context.ts`
- Create: `src/tools/planner_record_checkin.ts`
- Create: `src/tools/planner_update_item.ts`
- Create: `src/tools/planner_get_weekly_review_context.ts`
- Create: `tests/tools/planner-tools.test.ts`

**Step 1: Write the failing tool test**

```ts
import { describe, expect, it } from "vitest";
import { buildDailyPlanningContext } from "../../src/tools/planner_get_daily_context";

describe("buildDailyPlanningContext", () => {
  it("returns a short planning shortlist from due and stale items", async () => {
    const context = await buildDailyPlanningContext({
      now: "2026-03-13T08:30:00+08:00"
    });

    expect(context.maxSuggestedItems).toBeLessThanOrEqual(4);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/tools/planner-tools.test.ts`
Expected: FAIL with missing tool implementation

**Step 3: Write minimal planner tools**

Implement:

- capture and classify a planner item
- query planner items by type/status/date
- build concise daily planning context
- persist evening and weekly check-ins
- update item state and decomposition metadata
- build weekly review context

Ensure tool functions expose plain TypeScript inputs and outputs so they can be tested without OpenClaw runtime wrappers.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/tools/planner-tools.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/tools tests/tools
git commit -m "feat: add planner agent tools"
```

### Task 11: Add bundled skill content and gating rules

**Files:**
- Create: `skills/personal-planner/SKILL.md`
- Create: `skills/personal-planner/templates/morning.md`
- Create: `skills/personal-planner/templates/evening.md`
- Create: `skills/personal-planner/templates/weekly.md`
- Create: `skills/personal-planner/examples/capture.md`
- Create: `skills/personal-planner/examples/review.md`
- Test: `openclaw.plugin.json`

**Step 1: Write the failing skill checklist**

Add this expected content checklist to `skills/personal-planner/SKILL.md` draft:

```md
- calm and reliable assistant persona
- realism over ambition
- low cognitive load
- must use planner tools for durable state
```

**Step 2: Run validation to verify skill files are missing**

Run: `test -f skills/personal-planner/SKILL.md`
Expected: command exits non-zero

**Step 3: Write minimal bundled skill**

Implement:

- persona and operating principles
- item capture and review behavior
- daily planning and evening review output rules
- tool-usage requirements
- prompt templates for cron-driven interactions

**Step 4: Run validation to verify skill files exist**

Run: `test -f skills/personal-planner/SKILL.md && test -f skills/personal-planner/templates/morning.md && test -f skills/personal-planner/templates/evening.md && test -f skills/personal-planner/templates/weekly.md`
Expected: command exits zero

**Step 5: Commit**

```bash
git add skills openclaw.plugin.json
git commit -m "feat: add bundled personal planner skill"
```

### Task 12: Register plugin components and verify end-to-end assembly

**Files:**
- Modify: `src/index.ts`
- Create: `tests/integration/plugin-registration.test.ts`
- Modify: `package.json`

**Step 1: Write the failing integration test**

```ts
import { describe, expect, it } from "vitest";
import plugin from "../../src/index";

describe("plugin registration", () => {
  it("registers commands, tools, and bootstrap services", () => {
    expect(plugin).toBeDefined();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/integration/plugin-registration.test.ts`
Expected: FAIL because the plugin entry point does not yet wire all components together

**Step 3: Write minimal registration assembly**

Implement plugin registration that wires:

- planner commands
- planner tools
- bootstrap service
- optional reminder hook

Use test doubles for registration APIs so this task can pass in a non-OpenClaw environment.

**Step 4: Run test to verify it passes**

Run: `npx vitest run tests/integration/plugin-registration.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/index.ts tests/integration package.json
git commit -m "feat: register planner plugin components"
```

### Task 13: Run verification suite and document evidence

**Files:**
- Modify: `README.md`
- Modify: `docs/publishing.md`

**Step 1: Write the verification checklist**

Add to `README.md`:

```md
## Verification

- build passes
- unit tests pass
- planner setup path is documented
- purge-before-uninstall path is documented
```

**Step 2: Run verification commands**

Run:

- `npm run build`
- `npx vitest run`

Expected:

- TypeScript build passes
- all tests pass

Do not require `openclaw` CLI commands in the required verification suite for this phase.

**Step 3: Write minimal verification notes**

Document:

- verified commands
- expected artifacts
- release prerequisites
- deferred real-runtime checks once OpenClaw becomes available

**Step 4: Re-run verification**

Run:

- `npm run build`
- `npx vitest run`

Expected:

- both commands pass again after docs updates

**Step 5: Commit**

```bash
git add README.md docs/publishing.md
git commit -m "docs: record verification and release prerequisites"
```

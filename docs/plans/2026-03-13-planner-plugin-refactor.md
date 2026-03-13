# Planner Plugin Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Restructure `personal-planner` so its plugin shell, module layout, and registration pattern align much more closely with the official plugin at `/Users/baizitong/projects/openclaw-lark`, while preserving planner behavior.

**Architecture:** Keep planner business logic and storage behavior intact, but move OpenClaw-facing concerns into a thin plugin entrypoint plus dedicated `core`, `commands`, `tools`, and `services` modules. Use `/Users/baizitong/projects/openclaw-lark/index.ts`, `/Users/baizitong/projects/openclaw-lark/src/commands`, `/Users/baizitong/projects/openclaw-lark/src/tools`, and `/Users/baizitong/projects/openclaw-lark/src/core` as the primary structural reference during implementation.

**Tech Stack:** TypeScript, Vitest, Node.js, OpenClaw plugin runtime conventions, JSON Schema style tool definitions.

---

### Task 1: Freeze the current plugin behavior with characterization tests

**Files:**
- Modify: `tests/integration/plugin-registration.test.ts`
- Modify: `tests/runtime/openclaw.test.ts`
- Create if needed: `tests/commands/registration.test.ts`
- Reference: `/Users/baizitong/projects/openclaw-lark/index.ts`

**Step 1: Write or expand failing tests for current registration shape**

Cover:
- plugin entry registers CLI, tools, services, and chat command
- tool names remain unchanged
- CLI subcommands remain `setup`, `status`, `reconfigure`, `export`, `purge`

**Step 2: Run targeted tests to confirm coverage**

Run: `npm test -- tests/integration/plugin-registration.test.ts tests/runtime/openclaw.test.ts`

Expected: either PASS with improved assertions or FAIL until assertions are updated correctly.

**Step 3: Add any missing registration assertions**

Add minimal assertions only. Do not refactor production code in this task.

**Step 4: Run targeted tests again**

Run: `npm test -- tests/integration/plugin-registration.test.ts tests/runtime/openclaw.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add tests/integration/plugin-registration.test.ts tests/runtime/openclaw.test.ts tests/commands/registration.test.ts
git commit -m "test: lock down planner plugin registration behavior"
```

### Task 2: Extract a thin plugin entrypoint

**Files:**
- Modify: `src/index.ts`
- Create: `src/commands/index.ts`
- Create: `src/tools/index.ts`
- Create: `src/services/index.ts`
- Reference: `/Users/baizitong/projects/openclaw-lark/index.ts`

**Step 1: Write the failing test**

Add assertions that `src/index.ts` delegates registration through module-level registration helpers instead of embedding all logic inline. This can be tested indirectly by stubbing helper modules or by asserting the same registration result after extraction.

**Step 2: Run targeted test**

Run: `npm test -- tests/integration/plugin-registration.test.ts`

Expected: FAIL or demonstrate lack of delegation coverage.

**Step 3: Write minimal implementation**

Refactor `src/index.ts` so it:
- defines plugin metadata
- invokes `registerPlannerCommands(api)`
- invokes `registerPlannerTools(api)`
- invokes `registerPlannerServices(api)`

Keep behavior unchanged.

**Step 4: Run targeted test**

Run: `npm test -- tests/integration/plugin-registration.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add src/index.ts src/commands/index.ts src/tools/index.ts src/services/index.ts tests/integration/plugin-registration.test.ts
git commit -m "refactor: thin planner plugin entrypoint"
```

### Task 3: Move runtime helpers into `src/core`

**Files:**
- Move/replace: `src/runtime/openclaw.ts`
- Create: `src/core/plugin-runtime.ts`
- Create: `src/core/planner-context.ts`
- Create: `src/core/plugin-config.ts` if more cleanup is needed
- Modify: imports in `src/index.ts`, `src/commands/*`, `src/tools/*`, `src/services/*`
- Reference: `/Users/baizitong/projects/openclaw-lark/src/core`

**Step 1: Write the failing test**

Add focused tests for runtime helper APIs that will survive the file move:
- cron client creation
- state dir resolution
- runtime resource lifecycle

**Step 2: Run targeted tests**

Run: `npm test -- tests/runtime/openclaw.test.ts`

Expected: FAIL until imports and helper names are updated.

**Step 3: Write minimal implementation**

Split the current runtime helper responsibilities:
- host runtime and cron bridge into `src/core/plugin-runtime.ts`
- DB/config lifecycle into `src/core/planner-context.ts`

Keep exported behavior stable where possible.

**Step 4: Run targeted tests**

Run: `npm test -- tests/runtime/openclaw.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add src/core/plugin-runtime.ts src/core/planner-context.ts src/runtime/openclaw.ts src/index.ts src/commands src/tools src/services tests/runtime/openclaw.test.ts
git commit -m "refactor: move planner host adapters into core"
```

### Task 4: Convert commands to dedicated registration modules

**Files:**
- Create: `src/commands/cli.ts`
- Create: `src/commands/planner.ts`
- Modify: `src/commands/index.ts`
- Modify: existing command implementation files only as needed
- Reference: `/Users/baizitong/projects/openclaw-lark/src/commands/index.ts`

**Step 1: Write the failing test**

Add command-registration tests that assert:
- CLI command tree is still correct
- chat command behavior is unchanged

**Step 2: Run targeted tests**

Run: `npm test -- tests/commands/planner-commands.test.ts tests/integration/plugin-registration.test.ts`

Expected: FAIL until registration extraction is complete.

**Step 3: Write minimal implementation**

Move:
- CLI tree building into `src/commands/cli.ts`
- chat command registration into `src/commands/planner.ts`
- aggregation into `src/commands/index.ts`

Keep command business logic in current command modules unless a move is trivial.

**Step 4: Run targeted tests**

Run: `npm test -- tests/commands/planner-commands.test.ts tests/integration/plugin-registration.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add src/commands/index.ts src/commands/cli.ts src/commands/planner.ts tests/commands/planner-commands.test.ts tests/integration/plugin-registration.test.ts
git commit -m "refactor: align planner command registration with official plugin pattern"
```

### Task 5: Convert tools to `register...Tool(api)` modules

**Files:**
- Create: `src/tools/shared.ts`
- Replace or rename:
  - `src/tools/planner_capture_item.ts`
  - `src/tools/planner_query_items.ts`
  - `src/tools/planner_get_daily_context.ts`
  - `src/tools/planner_record_checkin.ts`
  - `src/tools/planner_update_item.ts`
  - `src/tools/planner_get_weekly_review_context.ts`
- Modify: `src/tools/index.ts`
- Reference: `/Users/baizitong/projects/openclaw-lark/src/tools/oapi/index.ts`
- Reference: `/Users/baizitong/projects/openclaw-lark/src/tools/oapi/task/task.ts`

**Step 1: Write the failing test**

Add or update tests to assert each planner tool is registered via the plugin and still executes correctly through the OpenClaw tool interface.

**Step 2: Run targeted tests**

Run: `npm test -- tests/tools/planner-tools.test.ts tests/integration/plugin-registration.test.ts`

Expected: FAIL until tool registration is migrated.

**Step 3: Write minimal implementation**

For each planner tool:
- define the schema in the tool file
- define the execute handler in the same file
- export `registerPlanner...Tool(api)`

Then aggregate registration in `src/tools/index.ts`.

Leave pure planner logic reusable and imported from stable modules where appropriate.

**Step 4: Run targeted tests**

Run: `npm test -- tests/tools/planner-tools.test.ts tests/integration/plugin-registration.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add src/tools src/index.ts tests/tools/planner-tools.test.ts tests/integration/plugin-registration.test.ts
git commit -m "refactor: register planner tools through dedicated modules"
```

### Task 6: Separate planner application logic from host integration

**Files:**
- Create directories as needed:
  - `src/app/cron/`
  - `src/app/bootstrap/`
  - `src/app/planner/`
- Move or rename selected files from:
  - `src/cron/`
  - `src/install/`
  - command orchestration modules if appropriate
- Modify imports throughout `src/`
- Reference: `/Users/baizitong/projects/openclaw-lark/src/core`

**Step 1: Write the failing test**

Use existing planner command, bootstrap, and cron tests as protection before moving files.

**Step 2: Run targeted tests**

Run: `npm test -- tests/install/bootstrap.test.ts tests/cron/ensure-default-jobs.test.ts tests/commands/planner-commands.test.ts`

Expected: PASS before moves, then temporary FAIL while imports are being updated.

**Step 3: Write minimal implementation**

Rehome planner-owned orchestration so the directory tree visually separates app logic from OpenClaw plugin shell logic.

Do not change semantics beyond imports and thin adapter rewiring.

**Step 4: Run targeted tests**

Run: `npm test -- tests/install/bootstrap.test.ts tests/cron/ensure-default-jobs.test.ts tests/commands/planner-commands.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add src/app src/cron src/install src/commands tests/install/bootstrap.test.ts tests/cron/ensure-default-jobs.test.ts tests/commands/planner-commands.test.ts
git commit -m "refactor: separate planner app logic from plugin shell"
```

### Task 7: Normalize naming and docs around the new structure

**Files:**
- Modify: `README.md`
- Modify: `docs/architecture.md`
- Modify: `openclaw.plugin.json` if needed for path cleanup
- Rename files to hyphenated names where useful and low-risk
- Reference: `/Users/baizitong/projects/openclaw-lark/README.md`

**Step 1: Write the failing test**

If doc assertions exist, update or add small manifest/architecture tests only where helpful. Otherwise treat this as a documentation-only task.

**Step 2: Run targeted tests**

Run: `npm test -- tests/integration/plugin-manifest.test.ts`

Expected: PASS before and after, unless manifest cleanup requires test updates.

**Step 3: Write minimal implementation**

Update docs to explain:
- plugin shell versus planner app layer
- new module locations
- the official structural reference at `/Users/baizitong/projects/openclaw-lark`

**Step 4: Run targeted tests**

Run: `npm test -- tests/integration/plugin-manifest.test.ts`

Expected: PASS

**Step 5: Commit**

```bash
git add README.md docs/architecture.md openclaw.plugin.json tests/integration/plugin-manifest.test.ts
git commit -m "docs: describe planner plugin refactor structure"
```

### Task 8: Run full verification and review remaining drift

**Files:**
- Modify only if issues are found during verification
- Reference: `/Users/baizitong/projects/openclaw-lark`

**Step 1: Run the full test suite**

Run: `npm test`

Expected: PASS

**Step 2: Run the build**

Run: `npm run build`

Expected: PASS and output under `dist/`

**Step 3: Review final structure against official plugin**

Manually compare:
- `src/index.ts`
- `src/commands/`
- `src/tools/`
- `src/core/`

against `/Users/baizitong/projects/openclaw-lark/index.ts`, `/Users/baizitong/projects/openclaw-lark/src/commands`, `/Users/baizitong/projects/openclaw-lark/src/tools`, and `/Users/baizitong/projects/openclaw-lark/src/core`.

Record any intentional differences in the final summary.

**Step 4: Commit**

```bash
git add .
git commit -m "refactor: align planner plugin structure with official plugin layout"
```

Plan complete and saved to `docs/plans/2026-03-13-planner-plugin-refactor.md`. Two execution options:

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

Which approach?

# Planner Plugin Refactor Design

**Date:** 2026-03-13

**Goal:** Refactor `personal-planner` so its plugin entry, directory structure, registration flow, and runtime abstractions look and behave much more like the official OpenClaw plugin at `/Users/baizitong/projects/openclaw-lark`, while preserving the existing planner domain and storage behavior.

**Primary Reference:** `/Users/baizitong/projects/openclaw-lark`

## Why This Refactor

The repository now exports an official-looking plugin object with `register(api)`, but the implementation still concentrates too much host wiring inside `src/index.ts`. CLI registration, tool registration, runtime creation, cron bridging, and service startup are all coupled in one place. That makes the plugin harder to navigate, harder to extend, and harder to compare with official plugins.

The official `openclaw-lark` plugin uses a much thinner top-level entrypoint. The root plugin file mainly defines metadata, invokes focused registration functions, and reuses helper modules from clear subdirectories such as `src/core`, `src/commands`, `src/tools`, and channel-specific modules. We want to move `personal-planner` toward that shape so future work can follow a familiar pattern instead of growing a one-off internal framework.

## Non-Goals

- Do not rewrite planner domain logic unless adapter boundaries require small signature changes.
- Do not redesign planner data model or reminder behavior.
- Do not make the planner plugin artificially as large or generic as `openclaw-lark`.
- Do not copy `openclaw-lark` file-for-file. We are aligning structure and conventions, not cloning unrelated capabilities.

## Target Architecture

We should split the codebase into two broad layers.

The first layer is the OpenClaw-facing plugin layer. This layer owns plugin metadata, SDK registration, config access, runtime helpers, CLI and chat command registration, tool schemas, service startup, and any host integration concerns. This layer should be organized so a contributor can compare it side-by-side with `/Users/baizitong/projects/openclaw-lark/index.ts` and the corresponding `src/core`, `src/commands`, and `src/tools` directories.

The second layer is the planner application layer. This layer owns classification, normalization, storage, cron definitions, bootstrap rules, and planner-specific behavior. It should remain comparatively stable and independent from the OpenClaw SDK. The plugin layer should call into it through thin adapters.

## Proposed Directory Layout

This is the target steady-state layout. Some modules may move in phases, but this is the intended end state.

```text
src/
  index.ts
  core/
    plugin-runtime.ts
    plugin-config.ts
    planner-logger.ts
    planner-context.ts
  commands/
    index.ts
    cli.ts
    planner.ts
  services/
    runtime.ts
    bootstrap.ts
  tools/
    index.ts
    shared.ts
    capture-item.ts
    query-items.ts
    daily-context.ts
    record-checkin.ts
    update-item.ts
    weekly-review-context.ts
  app/
    bootstrap/
    cron/
    planner/
  storage/
    ...
```

### Directory Intent

- `src/index.ts`: thin plugin entrypoint like `/Users/baizitong/projects/openclaw-lark/index.ts`
- `src/core`: OpenClaw SDK adapters, runtime helpers, config bridge, logger, shared plugin context
- `src/commands`: command registration and command handlers, following the same split that `openclaw-lark` uses for `registerCommands`
- `src/services`: long-lived runtime services that the plugin registers with the host
- `src/tools`: one file per registered tool, with schema + execute handler + domain adapter
- `src/app`: planner-owned behavior and orchestration logic that should not depend on OpenClaw SDK types
- `src/storage`: persistence layer, kept mostly as-is

## Plugin Entry Design

`src/index.ts` should become a thin composition root. It should define plugin metadata and call a small number of focused registration functions:

- register planner tools
- register CLI commands
- register chat commands
- register runtime services
- optionally register lifecycle hooks or event listeners if the SDK exposes them

This should resemble the flow in `/Users/baizitong/projects/openclaw-lark/index.ts`, where the top-level file is responsible for orchestration rather than business logic.

The plugin entry should not directly build runtime databases, parse planner schedules, define JSON schemas inline, or contain command-specific branching. Those concerns belong in submodules.

## Runtime and Core Design

The current `src/runtime/openclaw.ts` is doing useful work, but it is still shaped as a catch-all file. We should convert it into a `src/core` area with clearer ownership.

Recommended split:

- `src/core/plugin-runtime.ts`: host runtime helpers such as cron bridging and state-dir resolution
- `src/core/plugin-config.ts`: config load/update bridge between host config and planner config
- `src/core/planner-context.ts`: create and dispose runtime resources used by tools, commands, and services
- `src/core/planner-logger.ts`: lightweight logging helper if we need consistent log prefixes

This mirrors the role that `src/core/*` plays in `openclaw-lark`, while staying much smaller and planner-specific.

## Commands Design

Commands should move away from inline registration inside `src/index.ts` and toward a dedicated registration module.

Recommended shape:

- `src/commands/index.ts`: `registerCommands(api)` and `registerCli(api)`
- `src/commands/cli.ts`: builds the `planner` CLI subtree and delegates to handlers
- `src/commands/planner.ts`: chat command registration and any planner command handler helpers

Planner command business logic should continue to call application-layer functions like setup, export, purge, and reconfigure. The registration layer should only adapt host inputs to application inputs and format outputs for CLI or chat.

This is the closest analogue to `/Users/baizitong/projects/openclaw-lark/src/commands/index.ts`.

## Tools Design

Every registered tool should live in its own file and expose a registration function rather than just a metadata object. Each tool file should contain:

- tool name and description
- parameter schema
- execute handler
- a thin call into planner application logic

Recommended examples:

- `src/tools/capture-item.ts` exports `registerPlannerCaptureItemTool(api)`
- `src/tools/query-items.ts` exports `registerPlannerQueryItemsTool(api)`
- `src/tools/index.ts` exports `registerPlannerTools(api)`

This should intentionally mirror patterns from `/Users/baizitong/projects/openclaw-lark/src/tools/oapi/index.ts` and the individual `register...Tool` functions in that repository.

The existing pure functions such as item capture, query, and context assembly should remain reusable. We are changing the registration surface, not the business capability.

## Services Design

The runtime bootstrap service should become more explicit and more obviously host-owned.

Recommended shape:

- `src/services/index.ts` or `src/services/runtime.ts` exposes `registerPlannerServices(api)`
- `src/services/bootstrap.ts` contains the planner-specific bootstrap/startup workflow

The service registration file should look structurally similar to the way `openclaw-lark` wires startup behavior from the top-level plugin entry, even if our plugin only has one runtime service.

## App Layer Design

The planner-specific orchestration code should be grouped into an application namespace so it is visually distinct from host integration.

Recommended moves:

- `src/cron/*` becomes `src/app/cron/*`
- bootstrap/install flows become `src/app/bootstrap/*`
- command-oriented orchestration that is not host-specific can live under `src/app/planner/*`

This lets contributors see a clear line between "OpenClaw plugin shell" and "planner behavior".

## Config Strategy

There should be one authoritative planner config shape in code, bridged to the host config file through a dedicated adapter in `src/core/plugin-config.ts`.

The manifest schema in `openclaw.plugin.json` remains the public contract, but the runtime bridge should own:

- loading plugin config from OpenClaw host config
- applying defaults consistently
- writing updates back
- translating between optional host values and fully resolved planner values

Tests should verify that manifest defaults and runtime defaults do not drift.

## Testing Strategy

Tests should be reorganized to match the refactor, but we should preserve coverage for the current behavior.

Recommended test buckets:

- `tests/core/*`: config bridge, runtime helpers, cron adapter
- `tests/commands/*`: command registration and command behavior
- `tests/tools/*`: tool registration and handler behavior
- `tests/integration/*`: plugin registration and manifest alignment
- `tests/app/*` if we move application orchestration out of existing locations

The key requirement is that tests validate both structure and behavior:

- the plugin still registers the same planner commands and tools
- tool handlers still reach the same planner logic
- service startup still ensures default planner jobs correctly

## Migration Strategy

This refactor should be incremental rather than a single destructive move.

Phase 1 should extract registration code out of `src/index.ts` while keeping behavior identical.

Phase 2 should move host-specific runtime helpers into `src/core`.

Phase 3 should convert each tool file from metadata-only or inline registration to `register...Tool(api)` modules.

Phase 4 should move planner orchestration into `src/app` namespaces and update imports.

Phase 5 should clean up naming, docs, and tests so the final structure reads naturally.

## Naming and Conventions

To stay close to `openclaw-lark`, use these conventions:

- prefer `registerXxx(api)` for registration functions
- prefer `src/core` for SDK and runtime helpers
- prefer `src/tools/index.ts` and `src/commands/index.ts` as aggregators
- keep `src/index.ts` thin
- keep tool schema and execute logic together in the same tool file

For planner-specific modules, use concise names with hyphens rather than the old `planner_foo_bar.ts` naming where practical.

## Risks

- File moves may create noisy diffs and temporarily obscure behavior changes.
- If we move too much planner business logic into the plugin layer, we lose the clean separation we want to preserve.
- If we mirror `openclaw-lark` too literally, we may introduce abstractions that are unnecessary for a smaller plugin.

The mitigation is to keep the domain and storage layer stable and use the official plugin as a structural reference, not a template to copy wholesale.

## Success Criteria

The refactor is successful when all of the following are true:

- `src/index.ts` is a thin plugin composition root
- tool registration happens through `register...Tool(api)` functions
- command registration happens through dedicated command modules
- runtime/config helpers live under `src/core`
- planner application logic is visibly separate from host integration
- tests still pass and continue to verify manifest, registration, and behavior
- a contributor can keep `/Users/baizitong/projects/openclaw-lark` open as a side-by-side reference and immediately understand how this plugin is organized


# OpenClaw Personal Planner Plugin Design

**Date:** 2026-03-13

**Status:** Approved design for implementation planning

## Goal

Build a shareable OpenClaw plugin that bundles a personal-planner skill, persists long-term planning state locally, creates three proactive reminder flows (morning, evening, weekly), guides the user through first-time setup, and supports explicit full cleanup before uninstall.

## Product Positioning

This repository is an **OpenClaw plugin**, not a standalone skill pack.

The plugin owns:

- lifecycle management
- persistent storage
- cron creation and repair
- user-facing setup, status, export, and purge commands
- agent tools for reading and mutating planner state

The bundled skill owns:

- assistant persona and communication style
- task interpretation rules
- classification guidance
- planning and review principles
- when to invoke plugin tools instead of relying on free-form context

## Core Experience

The plugin acts as a calm, reliable execution assistant for life and work planning.

It continuously helps the user:

- capture new tasks, ideas, habits, projects, and goals from natural-language chat
- organize those inputs into usable item types
- produce a realistic daily action plan each morning
- collect an evening check-in and adapt later planning
- maintain momentum on long-term goals
- perform a weekly review every Sunday

The system must prioritize:

- realism over ambition
- low cognitive load
- steady progress over aggressive planning
- converting vague goals into concrete next actions

## Official OpenClaw Constraints

The design follows the current OpenClaw plugin model:

- the repository ships as a plugin installable via `openclaw plugins install`
- the plugin declares its entry point and bundled skills in `openclaw.plugin.json`
- the plugin uses agent tools for planner operations
- the plugin uses cron jobs for proactive messages
- the plugin does not rely on npm lifecycle scripts for initialization
- the plugin does not assume uninstall lifecycle hooks exist

As a result:

- first-time setup must be handled by plugin bootstrap logic plus an explicit setup command
- cleanup must be handled by an explicit purge command before plugin uninstall

## Development Environment Assumption

The first implementation phase must be developable and testable **without a local OpenClaw runtime**.

The repository should therefore be structured so that most behavior can be verified with:

- unit tests for domain rules
- storage tests for SQLite and migrations
- contract tests for manifest, skill layout, and registration shape
- integration tests against mocked OpenClaw-facing adapters

Real OpenClaw-host verification is deferred to a later release-gating phase.

## Proposed Repository Structure

```text
openclaw-personal-planner/
  README.md
  LICENSE
  package.json
  tsconfig.json
  openclaw.plugin.json

  src/
    index.ts

    commands/
      planner-setup.ts
      planner-status.ts
      planner-reconfigure.ts
      planner-export.ts
      planner-purge.ts

    tools/
      planner_capture_item.ts
      planner_query_items.ts
      planner_get_daily_context.ts
      planner_record_checkin.ts
      planner_update_item.ts
      planner_get_weekly_review_context.ts

    cron/
      ensure-default-jobs.ts
      sync-job.ts
      delete-jobs.ts
      prompts.ts
      names.ts

    install/
      bootstrap.ts
      first-run-check.ts
      migrations.ts

    services/
      planner-bootstrap.service.ts

    hooks/
      session-start.ts

    storage/
      db.ts
      paths.ts
      schema.ts
      migrations/
        0001_init.sql
        0002_indexes.sql
      repos/
        plugin-state.ts
        user-profile.ts
        items.ts
        checkins.ts
        cron-bindings.ts

    domain/
      classify.ts
      prioritization.ts
      review.ts
      planning.ts
      normalize.ts

  skills/
    personal-planner/
      SKILL.md
      templates/
        morning.md
        evening.md
        weekly.md
      examples/
        capture.md
        review.md

  docs/
    architecture.md
    data-model.md
    publishing.md
```

## Plugin Manifest Contract

The plugin manifest should define:

- plugin identity and version
- compiled entry point
- bundled skills directory
- minimal configuration schema for system-level settings

Recommended config fields:

- `enabled`
- `timezone`
- `morningTime`
- `eveningTime`
- `weeklyReviewDay`
- `weeklyReviewTime`
- `proactiveMessaging`
- `setupCompleted`

Rule:

- system configuration belongs in plugin config
- planner domain data belongs in SQLite

## Lifecycle Model

The plugin lifecycle should use explicit, durable states:

1. `installed`
2. `setup_required`
3. `configured`
4. `active`
5. `degraded`
6. `purged`

### Transition Rules

- `installed -> setup_required`
  Triggered on first bootstrap when setup is incomplete.
- `setup_required -> configured`
  Triggered when the user finishes setup and base records are created.
- `configured -> active`
  Triggered after the three default cron jobs are created successfully.
- `active -> degraded`
  Triggered when cron bindings, config, or database state become inconsistent.
- `degraded -> active`
  Triggered when automatic repair succeeds or the user reconfigures successfully.
- `configured/active/degraded -> purged`
  Triggered by `openclaw planner purge`.

### Key Lifecycle Guarantees

- no cron jobs are created before setup completes
- setup is idempotent
- cron creation and repair are idempotent
- purge removes planner-owned cron jobs and local planner storage
- plugin uninstall is a separate user action after purge

## First-Time Setup Flow

1. User installs the plugin.
2. Plugin bootstrap runs on startup.
3. Bootstrap checks:
   - database exists and is migrated
   - setup completion flag
   - required config values
4. If setup is incomplete:
   - send one concise onboarding message
   - direct the user to run `openclaw planner setup`
5. Setup collects:
   - timezone
   - morning reminder time
   - evening reminder time
   - Sunday review time
   - whether proactive messaging is enabled
6. Setup writes:
   - plugin config
   - base database records
   - setup completion state
7. Setup creates the three default cron jobs and stores job bindings.

## Cron Strategy

The plugin manages exactly three default cron jobs:

- `personal-planner:morning`
- `personal-planner:evening`
- `personal-planner:weekly`

These should use isolated sessions so they:

- run independently from the user’s main chat history
- can proactively announce results
- remain easy to reason about and debug

### Cron Responsibilities

Morning:

- gather due items, stale items, unfinished carry-over items, and long-term goals
- produce a realistic shortlist of 2-4 actions for today

Evening:

- ask what was completed
- ask what was blocked or deferred
- persist check-in feedback
- encourage decomposition of repeatedly postponed work

Weekly:

- summarize the week
- identify dragged or neglected work
- protect long-term goals from short-term churn
- suggest a small set of priorities for the next week

### Cron Repair Policy

At plugin startup and after configuration changes:

- create missing jobs
- update schedules when config changes
- repair stale prompt hashes or bindings
- disable or remove jobs when proactive messaging is disabled

## Persistent Storage Model

SQLite is the source of truth for planner memory.

### Primary Tables

- `plugin_state`
  Stores schema version and bootstrap flags.
- `user_profile`
  Stores timezone and reminder schedule preferences.
- `items`
  Stores planner objects with type, status, title, details, due date, and progress metadata.
- `item_relations`
  Stores project-child and goal-action relationships.
- `checkins`
  Stores evening and weekly review data.
- `item_history`
  Stores durable state transitions and planning decisions.
- `cron_bindings`
  Stores the OpenClaw job IDs and job signatures for the three default reminders.

### Item Types

The system should support at least:

- `task`
- `project`
- `habit`
- `goal`

This allows user inputs such as:

- "remind me next week to submit the ICRA video" -> `task`
- "I want to build a literature management system" -> `project` or `goal`
- "I should read more papers recently" -> `habit` or long-term direction

## Agent Tool Surface

The plugin should expose a small, stable set of tools:

- `planner_capture_item`
- `planner_query_items`
- `planner_get_daily_context`
- `planner_record_checkin`
- `planner_update_item`
- `planner_get_weekly_review_context`

Tool design principle:

- planner state changes must go through tools
- the bundled skill should not invent or mutate planner memory in free-form text

## Bundled Skill Contract

The bundled `personal-planner` skill should define:

- assistant persona: calm, reliable, concise
- operating principles: realism, low cognitive load, steady progress
- item interpretation and classification guidance
- when to call plugin tools
- output format rules for capture, daily planning, evening review, and weekly review

The skill should avoid:

- long planning essays
- large daily task dumps
- pretending to remember planner state without querying tools

## User-Facing Commands

The plugin should provide these CLI commands:

- `openclaw planner setup`
- `openclaw planner status`
- `openclaw planner reconfigure`
- `openclaw planner export`
- `openclaw planner purge`

### Command Semantics

- `setup`
  Performs first-time configuration and creates default cron jobs.
- `status`
  Shows setup status, config summary, and cron health.
- `reconfigure`
  Updates scheduling and profile settings, then resyncs cron jobs.
- `export`
  Exports planner data for backup or inspection.
- `purge`
  Deletes planner-owned cron jobs, planner storage, and planner state so the plugin can be safely uninstalled.

## Testing Strategy

The implementation should be test-driven.

Minimum coverage areas:

- plugin manifest and package contract validation without OpenClaw installed
- setup flow and idempotency
- cron creation, update, and deletion
- bootstrap behavior when setup is incomplete
- storage migration behavior
- item capture classification normalization
- daily context generation
- check-in persistence
- purge cleanup behavior

### Test Layers Without OpenClaw Runtime

1. Unit tests
   - classification
   - normalization
   - prioritization
   - daily shortlist generation
   - weekly summary inputs

2. Storage tests
   - migration application
   - repository CRUD
   - bootstrap flags
   - cron binding persistence

3. Contract tests
   - `openclaw.plugin.json` required fields
   - bundled skill directory presence
   - exported plugin registration shape

4. Mocked integration tests
   - plugin registration calls
   - setup flow writes expected records
   - cron orchestration emits expected create/update/delete operations
   - purge removes planner-owned bindings and data

### Deferred Runtime Verification

Once OpenClaw is available locally, add a final verification pass for:

- `openclaw plugins install`
- bundled skill loading
- command discovery
- real cron job creation
- proactive reminder delivery

## Publishing Strategy

The distribution model should be:

- source hosted on GitHub
- package published to npm
- installed as an OpenClaw plugin via package name

README should document:

- installation
- required OpenClaw version
- setup flow
- commands
- backup/export guidance
- purge-before-uninstall guidance

## Non-Goals for Initial Version

To keep v0 focused, exclude:

- cross-device sync
- external calendar integrations
- advanced collaborative planning
- complex prioritization ML or scoring systems
- mobile-specific delivery channels outside OpenClaw cron messaging

## Recommended Implementation Direction

Implement the repository as a **plugin-first extension** with a bundled skill and SQLite-backed memory.

This structure best fits OpenClaw’s plugin capabilities while keeping planner behavior understandable, shareable, testable, and cleanly removable.

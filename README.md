# OpenClaw Personal Planner Plugin

- [ ] Install as an OpenClaw plugin
- [ ] Run first-time setup
- [ ] Understand the three reminders
- [ ] Know how to purge before uninstall

The package must expose a compiled plugin entry point, include `openclaw.extensions`,
and declare bundled skills in `openclaw.plugin.json`.

## Overview

`@xiaobaige/openclaw-personal-planner` is an OpenClaw plugin that bundles a
personal-planner skill, stores planner state locally, and manages three
proactive reminder flows:

- morning planning
- evening review
- weekly review

The current repository is designed to be developed and tested without a local
OpenClaw runtime. Runtime verification against a real OpenClaw host is deferred
until a later release phase.

## Install

Install as an OpenClaw plugin:

```bash
openclaw plugins install @xiaobaige/openclaw-personal-planner
```

Restart the OpenClaw Gateway after installation.

## First-Time Setup

Run first-time setup:

```bash
openclaw planner setup
```

Setup configures:

- timezone
- morning reminder time
- evening reminder time
- weekly review time
- proactive reminder enablement

## Three Reminders

The plugin manages three planner-owned reminders:

- `personal-planner:morning`
- `personal-planner:evening`
- `personal-planner:weekly`

These reminders are created after setup completes and repaired automatically
when configuration changes.

## Commands

Expected user-facing commands:

- `openclaw planner setup`
- `openclaw planner status`
- `openclaw planner reconfigure`
- `openclaw planner export`
- `openclaw planner purge`

## Purge Before Uninstall

Before uninstalling the plugin, purge planner-owned data and reminder jobs:

```bash
openclaw planner purge
```

Then remove the plugin:

```bash
openclaw plugins uninstall personal-planner
```

## Local Development

The required local verification path for the initial phase does not depend on
OpenClaw being installed:

- TypeScript build
- unit tests
- storage tests
- contract tests
- mocked integration tests

## Verification

- build passes
- unit tests pass
- planner setup path is documented
- purge-before-uninstall path is documented

Run the local verification suite with:

```bash
npm run build
npm test
```

Expected artifacts:

- `dist/index.js`
- `dist/index.d.ts`

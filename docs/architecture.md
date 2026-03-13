# Architecture

`personal-planner` is a plugin-first OpenClaw extension.

The codebase is organized into a thin plugin shell plus planner application
modules. The shell is intentionally being aligned with the official plugin at
`/Users/baizitong/projects/openclaw-lark`.

## Plugin Shell

The plugin shell owns OpenClaw-facing registration and runtime integration:

- `src/index.ts` composes the plugin
- `src/core` contains host runtime and planner context helpers
- `src/commands` registers CLI and chat commands
- `src/tools` registers planner tools
- `src/services` registers runtime services

This layer should stay structurally close to `/Users/baizitong/projects/openclaw-lark`
so contributors can compare patterns side by side.

## Planner App Layer

Planner-specific behavior is grouped separately from the shell:

- `src/app/bootstrap` owns setup/bootstrap orchestration
- `src/app/cron` owns planner reminder scheduling helpers
- `src/storage` owns persistence
- `src/domain` owns classification and normalization logic

The bundled skill owns persona, decision rules, and tool-usage guidance.

This split allows planner logic and persistence to be tested without a live
OpenClaw runtime, while keeping host integration concentrated in thin adapter
modules.

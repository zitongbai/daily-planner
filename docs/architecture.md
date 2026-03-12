# Architecture

`personal-planner` is a plugin-first OpenClaw extension.

The plugin owns lifecycle, storage, commands, cron orchestration, and agent
tools. The bundled skill owns persona, decision rules, and tool-usage guidance.

The codebase is intentionally split so domain logic and persistence can be
tested without a local OpenClaw runtime. OpenClaw-facing registration and cron
operations are routed through thin adapters.

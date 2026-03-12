# Publishing

Distribution plan:

- host source on GitHub
- publish the package to npm
- install through `openclaw plugins install <npm-spec>`

Release prerequisites:

- TypeScript build passes
- local tests pass without OpenClaw installed
- runtime verification is completed later in a real OpenClaw environment

Verified local commands for the current phase:

- `npm run build`
- `npm test`

Expected verified artifacts:

- `dist/index.js`
- `dist/index.d.ts`

Deferred runtime checks once OpenClaw is available:

- `openclaw plugins install @xiaobaige/openclaw-personal-planner`
- bundled skill loading
- command discovery in the host
- real cron creation and proactive reminder delivery

# Developer notes

- [Configuration](configuration.md): environment variables, database setup and provider configuration.
- [Architecture](architecture.md): request flow, authorization, realtime and deployment entries.
- [Contributing](../CONTRIBUTING.md): conventions and pull-request checks.

## Test environments

| Command | Environment | Scope |
|---|---|---|
| `npm test` | Local, no hosted credentials | Unit/component tests and isolated SQL/API checks |
| `npm run test:e2e` | Unconfigured local dev server | Guest UI and live-feed fixtures |
| `npm run test:internal` | Disposable demo server on port 5175 | Fixture-based workspace behavior |
| `npx playwright test --config playwright.production.config.ts` | Fixed production URL | Public pages only |
| `LIVE_E2E=1 npm run test:e2e` | Separately configured isolated project | Real-session tests; use shell-appropriate environment syntax |

The local public suite explicitly selects live homepage mode for feed fixtures. Do not reuse a configured production-backed dev server for those tests. PGlite tests exercise SQL policies with Auth scaffolding; they do not prove hosted Auth, Storage or realtime delivery. Generated screenshots and audit reports remain local.

The production config accepts `PLAYWRIGHT_CHANNEL=msedge` if Chromium is not installed. Local browser testing should use the actual printed server URL and the intended environment.

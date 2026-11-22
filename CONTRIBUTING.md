# Contributing to Peak Unemployment

Start with the [README](README.md), [documentation index](docs/README.md) and [architecture](docs/architecture.md). No project license has been selected; clarify reuse/distribution expectations with the maintainer before relying on the source as open-source licensed software.

## Local workflow

1. Fork or clone the repository and run `npm ci` with Node 24.13+.
2. Run `npm run setup`; configure a separate development Supabase project if working on real accounts or chat. Never use production credentials for disposable test fixtures.
3. Create a focused branch such as `git switch -c codex/fix-reply-focus`.
4. Make the smallest coherent change. Preserve unrelated local changes and database migrations.
5. Run the relevant checks below, inspect `git diff --check`, and review the diff for secrets or generated files before opening a pull request.

## Conventions

- TypeScript and React function components; pages in `src/react-app/pages`, reusable UI in `components`, state subscriptions in hooks/contexts.
- Shared request schemas/types belong in `src/shared`. API route modules belong in `src/worker/routes` and are mounted in the shared Hono entry.
- Keep permission decisions in backend/database code. Never trust sender IDs, roles or arbitrary notification recipients from the browser.
- Add new SQL migrations instead of rewriting applied migrations. Exercise RLS using separate test identities.
- Reuse Button, Modal, MessageBubble and semantic theme tokens. Keep keyboard focus, reduced motion and mobile reflow working.
- Follow the existing formatting. `npm run format` formats broadly; prefer `npx prettier --write path/to/changed-file.tsx` for a focused change and inspect the result.
- Forms currently use controlled React state and Zod; an installed package alone does not establish a project convention.

## Validation

```sh
npm run lint
npm run typecheck
npm test
npm run build
node scripts/check-secrets.mjs
git diff --check
```

Install Playwright browsers before UI suites. `npm run test:e2e` uses an unconfigured local server; `npm run test:internal` starts isolated fixtures. The production browser config is public/read-only. Live authenticated tests require a separate configured test environment. State exactly what ran and what remains unverified. SQL tests use PGlite with mocked Auth infrastructure; they do not prove hosted Auth, Storage or realtime delivery.

## Issues and pull requests

Use the repository's GitHub Issues for reproducible bugs or feature proposals, where enabled. Include the route, expected/actual behavior, steps, browser/viewport and a redacted screenshot if helpful. For proposals, explain the user problem and a bounded approach. Do not assume a label means the maintainer has reserved work; discuss large changes first.

A pull request should explain the problem, resulting behavior, relevant tests and any migration/configuration impact. Include Day/Night and mobile screenshots for visual changes, using synthetic data. Do not include environment files, test account sessions, logs containing user data, or generated QA evidence accidentally.

## Security reports

Do not post working credentials, exploit payloads with real private data, or private conversations in public issues. Use GitHub's private vulnerability reporting if the repository offers it. Otherwise ask the maintainer for a private reporting channel without disclosing the sensitive details publicly. No dedicated security mailbox or community chat is established in this repository.

## Scope

Keep unrelated dependency upgrades and design rewrites separate. Do not add paid services, change public privacy promises, or deploy production as part of routine validation. Preserve font attribution and existing notices. Never rewrite shared Git history as cleanup.

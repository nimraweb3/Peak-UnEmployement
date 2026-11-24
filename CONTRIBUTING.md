# Contributing

Read the [README](README.md), [setup guide](docs/configuration.md) and [architecture](docs/architecture.md). Use a separate development Supabase project for account or database changes.

Keep changes focused. Describe the bug or user problem, the resulting behavior, and how you checked it. For visual changes, include mobile and desktop screenshots in both themes using synthetic data.

## Before opening a pull request

```sh
npm run lint
npm run typecheck
npm test
npm run build
node scripts/check-secrets.mjs
git diff --check
```

Install Playwright browsers before running UI tests. The normal browser suite expects unconfigured local services; the live-session suite needs an isolated Supabase test project. Report skipped checks as well as passing ones.

## Conventions

- Reuse existing components and theme tokens. Preserve keyboard focus and reduced-motion behavior.
- Keep request schemas in `src/shared` and API handlers in `src/worker/routes`.
- Enforce permissions in SQL/API code, not just hidden buttons. Test changes with different identities.
- Add migrations instead of rewriting applied ones.
- Format changed files with Prettier and avoid unrelated formatting churn.
- Keep credentials, account sessions and private message content out of commits and issue reports.

Use GitHub Issues for reproducible bugs or feature proposals where available. Include steps, expected/actual behavior and browser details. Discuss large changes before implementation. For sensitive security findings, use private vulnerability reporting if enabled, or ask for a private channel without disclosing the vulnerability publicly.

No project license has been selected. Preserve third-party notices and clarify reuse expectations with the maintainer. Routine contributions should not deploy production or rewrite shared Git history.

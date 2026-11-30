# Peak Unemployment

**The group chat between jobs.**

A place for job seekers and people between jobs to talk without a public real name or résumé. Pick a nickname, join an industry room, or send a private conversation request.

[Try the app](https://peak-unemployment.vercel.app) · [Setup](docs/configuration.md) · [Architecture](docs/architecture.md)

## What it does

- Public lounge and industry chatrooms with message history, replies, reactions and an emoji picker.
- Private conversations that require an accepted request, with blocking and reporting.
- In-app notifications for replies, requests and private messages, with unread counts and preferences.
- Profiles with optional bios, mood, profession, avatar/banner uploads and employment visibility controls.
- Anonymous signup, Google sign-in integration, Day Shift/Night Shift and keyboard-accessible controls.

Production shows live public chat previews. A labeled fictional illustration is available for unconfigured development. Viewing a page does not create an account.

## Under the hood

React, TypeScript and React Router handle the interface. TanStack Query manages server data. A Hono API runs alongside the frontend on Vercel; Supabase provides PostgreSQL, Auth, Storage and Realtime.

Permission checks live in the database as well as the API. Message retries reuse a client ID to avoid duplicate sends. Realtime events trigger authorized refetches, with foreground polling to recover missed updates. Public profile IDs are separate from authentication IDs.

The UI uses CSS theme tokens, Tailwind, Radix dialogs, Lucide icons and Motion. Tests use Vitest, Testing Library, PGlite and Playwright.

## Run locally

Requires Node.js **24.13+** and npm.

```sh
git clone https://github.com/nimraweb3/Peak-UnEmployement.git
cd Peak-UnEmployement
npm ci
npm run setup
npm run dev
```

`setup` creates `.env.local` and `.dev.vars` without overwriting existing files. It reports missing configuration and may exit nonzero until values are filled. Use a separate Supabase development project and follow [configuration](docs/configuration.md) to apply migrations, seed rooms and configure authentication. Vite normally serves `http://127.0.0.1:5173/`.

An unconfigured checkout can show the public interface but cannot support real accounts or chat. `VITE_FRONTEND_DEMO=true` enables an explicit in-memory development adapter only when Supabase is unconfigured. It is separate from the homepage illustration and cannot activate in production.

## Checks and build

```sh
npm run lint
npm run typecheck
npm test
npm run build
node scripts/check-secrets.mjs
```

For browser tests, install Chromium with `npx playwright install chromium`. `npm run test:e2e` uses deterministic public API fixtures; `npm run test:internal` uses an isolated fixture server. See [test environments](docs/README.md).

The production build writes public assets to `dist/client`. Vercel builds automatically from GitHub using `vercel.json`; see [deployment](DEPLOYMENT.md). `npm run deploy` targets the alternative Cloudflare Worker deployment. Do not publish the entire `dist` directory, which may contain local Worker environment artifacts.

## Project layout

```text
api/             Vercel API entry
src/react-app/   Pages, components, hooks and styles
src/shared/      Types, validation, copy and public rendering
src/worker/      Hono routes and middleware
supabase/        SQL migrations and room seed
public/          Brand assets and licensed fonts
scripts/         Setup, build, packaging and maintenance
tests/          Unit, database/API and browser tests
```

## Current limits

Email registration and recovery remain disabled until a sender domain and SMTP delivery are configured. Google is integrated, but full consent/callback testing is still outstanding. Live two-user notification delivery and signed-in device checks also need acceptance testing.

Public posts are readable without signing in. Private messages are access-controlled, not end-to-end encrypted. Shared Vercel network rate limiting, scheduled media cleanup, monitoring and backup restore drills remain operational work. The latest local mobile Lighthouse performance score was 89; the 90+ target is not yet met.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow. No project license has been selected. Font notices in [public/fonts](public/fonts) apply to those assets, not the entire application.

# Peak Unemployment

**The group chat between jobs.**

![React 19](https://img.shields.io/badge/React-19-149eca) ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6) ![Node.js 24.13+](https://img.shields.io/badge/Node.js-24.13%2B-43853d)

A pseudonymous community for job seekers, recent graduates, and people between jobs. Read public conversations, choose a nickname, and join a lounge or an industry room. Private conversations start only after a request is accepted.

[Live application](https://peak-unemployment.vercel.app) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md) · [Known limitations](#status-and-roadmap)

## Why it exists

Job searching can be isolating. Professional networks often ask people to present achievements when they mostly want somewhere to talk. Peak Unemployment offers a shared conversation without requiring a public real name or résumé. It is a social space, not a job board, recruitment service, or employment guarantee.

“Anonymous” describes the public identity: accounts still have authentication records. Public posts are readable by visitors. Private messages are access-controlled, **not end-to-end encrypted**.

## Features

| Area | Implemented behavior |
|---|---|
| Public experience | Lounge and industry pages, bounded public message feeds, metadata and sitemap. The homepage defaults to a clearly labeled, opt-in fictional conversation demo. |
| Accounts | Anonymous joining with Turnstile, Google sign-in integration, onboarding, username availability and a 30-day rename cooldown. Email registration/recovery code exists but needs configured delivery. |
| Chat | Persisted messages, reply references, reactions, emoji picker, own-message removal, cursor history, failed-send retry and realtime-triggered refresh. |
| Private conversations | Request, accept/decline, participant authorization, blocking, closing conversations and read cursors. Requests start disabled. |
| Notifications | Persisted replies, requests, acceptance and private-message events; unread counts, read/unread controls, preferences and recipient-scoped subscriptions. |
| Profiles | Public previews, optional bio/mood/profession, avatar/banner crop and upload, and visibility-controlled employment information. |
| Safety | Reports, restricted moderation actions, database authorization, per-user action limits, strict request validation and account deletion. |
| Interface | Day Shift/Night Shift, keyboard-accessible dialogs, reduced-motion support and optional incoming-message announcements. |

These features are supported by source and tests; that is not a claim that every provider or live flow has completed acceptance testing. See the status section below.

## How it works

1. A visitor reads a public room or plays the fictional homepage demonstration. Browsing does not create an account.
2. Joining creates an anonymous Supabase session after CAPTCHA verification, then collects a nickname and optional profile details.
3. The browser sends authenticated requests to the same-origin Hono API. The API validates input and verifies the session.
4. PostgreSQL functions enforce ownership, room/conversation access, consent, rate limits and reply references before committing changes.
5. Supabase Realtime signals changes; TanStack Query refetches authorized records. Foreground polling reconciles missed events.

```mermaid
flowchart LR
  UI[React browser app] -->|Bearer token| API[Hono API on Vercel]
  UI --> Auth[Supabase Auth]
  API -->|Caller identity and RPCs| DB[(PostgreSQL with RLS)]
  API -->|Validated profile media| Storage[Supabase Storage]
  DB --> RT[Supabase Realtime]
  RT -->|Invalidate and refetch| UI
  Static[Prerendered public HTML and assets] --> UI
```

## Technology stack

| Responsibility | Technology | Use |
|---|---|---|
| Interface | React 19, TypeScript, React Router 8 | Components, typed code and route navigation |
| Server state | TanStack Query 5 | Caching, pagination, retries and invalidation |
| Styling | CSS tokens, Tailwind CSS 4, Radix UI, Lucide, Motion | Themes, accessible primitives, icons and message transitions |
| API | Hono 4, Zod 4 | HTTP routes, middleware and payload validation |
| Data and identity | Supabase PostgreSQL, Auth, Storage, Realtime | Transactions, sessions, media and change delivery |
| Build and hosting | Vite 8, Node.js 24+, Vercel | Build, public prerendering and same-origin API functions |
| Alternate hosting | Cloudflare Workers and Wrangler | Retained Worker deployment path and optional Node proxy layout |
| Verification | Vitest, Testing Library, PGlite, Playwright, axe, Lighthouse | Unit, SQL authorization, browser, accessibility and performance checks |

Exact versions are pinned or constrained in [package.json](package.json) and resolved in [package-lock.json](package-lock.json). There is no AI API, blockchain, custom WebSocket server or ORM in the active application.

## Getting started

### Prerequisites

- Node.js **24.13.0 or newer**, with npm. CI uses Node 24.
- Git.
- A separate Supabase development project and Turnstile configuration for real account/chat testing. Docker and the Supabase CLI are optional for a local database/Auth stack.

```sh
git clone https://github.com/nimraweb3/Peak-UnEmployement.git
cd Peak-UnEmployement
npm ci
npm run setup
```

`setup` copies missing example files to `.env.local` and `.dev.vars`, preserves existing files, and reports missing values. A nonzero exit on an unconfigured checkout is expected; it does not provision providers.

### Configure your development environment

Fill the ignored files using your **development** project. See [configuration](docs/configuration.md) for every variable and [authentication](docs/authentication.md) for provider setup.

- `.env.local`: Supabase URL and publishable key, public Turnstile site key and frontend options.
- `.dev.vars`: server Supabase settings, server-only service-role key and application origin.
- Never put a service-role key, Google client secret or SMTP password in a `VITE_` variable.

Apply every migration in timestamp order and seed the rooms. For a hosted **development** project:

```sh
npx supabase login
npx supabase link --project-ref YOUR_DEVELOPMENT_PROJECT_REF
npx supabase db push --include-seed
```

These commands change the linked database; verify the project first. Do not reset production. The alternative local Docker workflow is in [authentication setup](docs/authentication.md#local-auth-testing).

Enable anonymous Auth and configure Turnstile in Supabase. Allow the actual frontend callback origin. Google OAuth and email delivery require their own provider configuration. Keep `VITE_EMAIL_AUTH_ENABLED=false` until verification and recovery emails have been tested.

```sh
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://127.0.0.1:5173/`. Restart after changing environment files. An unconfigured checkout can render public UI, but real accounts and conversations will be unavailable.

### UI-only development

With Supabase variables empty, `VITE_FRONTEND_DEMO=true` enables an explicit development-only in-memory adapter. It is not a backend test and cannot activate in a production build. Separately, `npm run test:internal` uses a disposable fixture server on port 5175. Neither is the public homepage's fictional conversation demonstration.

### Build and checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
node scripts/check-secrets.mjs
npm audit
```

`npm test` runs unit/component and isolated PostgreSQL tests without hosted credentials. `build` runs TypeScript, Vite and public prerendering; it writes public assets to `dist/client`. Do not publish the whole `dist` tree: Worker development output can contain local environment data.

Browser suites:

```sh
npx playwright install chromium
npm run test:e2e
npm run test:internal
npx playwright test --config playwright.production.config.ts
```

The default suite expects an unconfigured development environment and explicitly selects live homepage mode for guest-feed fixtures. The production suite checks public routes only against the fixed live URL. The separate `LIVE_E2E=1` suite requires an isolated Supabase project and test CAPTCHA configuration; do not point it at production. See [testing details](docs/README.md#verification).

### Deployment

The active deployment uses Vercel static assets plus `api/index.ts`. After building, `node scripts/package-vercel-fullstack.mjs` produces an allowlisted upload manifest under `.vercel/`; the manifest itself does not deploy anything. See [current deployment architecture](docs/architecture.md) and [deployment history](docs/backend-live.md).

`npm run deploy` targets **Cloudflare Workers**, not Vercel. The frontend-only packager deliberately returns unavailable API responses and is not a full-stack release path.

### Troubleshooting

| Symptom | Check |
|---|---|
| Setup exits with missing variables | Fill the names reported; it checks presence, not connectivity. |
| Join stays disabled | Supabase configuration, Turnstile site key/domain and successful verification. |
| API says service unavailable | Server environment, all migrations, and selected deployment entry. |
| Email signup/recovery is unavailable | This is intentional while SMTP and confirmation delivery are unconfigured. |
| Callback fails or opens the wrong environment | Supabase redirect allowlist, actual port/origin and original PKCE browser session. |
| Browser executable is missing | Run `npx playwright install chromium`; the production config also accepts `PLAYWRIGHT_CHANNEL=msedge`. |
| Fixture browser tests see real data | Use an unconfigured test checkout; do not reuse a running configured dev server. |

## Repository structure

```text
api/                  Vercel same-origin API entry
src/react-app/        Pages, components, hooks, browser state and styles
src/shared/           Shared schemas, types, copy, public rendering and SEO
src/worker/           Portable Hono API, middleware and route modules
supabase/             Database configuration, ordered migrations and room seed
public/               Brand assets, licensed fonts and public headers
scripts/              Setup, prerendering, packaging, media cleanup and audits
tests/                Unit, PostgreSQL/API integration and browser suites
docs/                 Guides, design references and dated implementation reports
.github/              CI workflow and dependency-update configuration
```

`server.ts` and `vercel.backend.json` support the alternative proxy-only API layout. They are retained intentionally. [Documentation index](docs/README.md) explains which reports are historical.

## Status and roadmap

The application is deployed. The latest recorded verification on **November 19, 2026** reported 105 automated tests and four public production browser tests passing. Public pages were checked at nine widths in both themes with no automated axe violations. These results do not establish complete WCAG conformance.

Remaining work documented in the repository:

- Configure and test SMTP before enabling public email registration/recovery.
- Complete live two-user notification/reconnect tests and signed-in responsive/device checks.
- Complete Google consent/callback testing; reaching the account chooser is not a successful login test.
- Configure shared network-level rate limiting for Vercel, scheduled media cleanup, monitoring and restore drills.
- Improve measured performance. The last uncontended mobile Lighthouse sample was 82 performance, with 100 accessibility/best-practices/SEO; field INP is unmeasured.

There are no promised release dates. The GitHub workflow runs checks; it does not automatically deploy this upload-based Vercel release.

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a change. Keep public copy honest, retain database authorization tests, and report security issues without posting credentials or private messages.

**No project license has been specified.** Public source availability is not an open-source license grant. Third-party font notices are preserved in [public/fonts](public/fonts); those notices do not license the rest of this repository. Thank you to the maintainers of the libraries listed in the package manifest.

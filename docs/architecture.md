# Application architecture

Current source review: November 22, 2026. The deployed layout is Vercel frontend assets and a same-origin Hono API, backed by Supabase. Cloudflare Worker and proxy-only Node entries are retained alternatives, not additional required production hops.

```mermaid
flowchart LR
  B[Browser: React and TanStack Query] --> A[Supabase Auth]
  B -->|Bearer token| H[Vercel api/index.mjs → Hono]
  H -->|Publishable key plus caller JWT| D[(PostgreSQL RLS and RPCs)]
  H -->|Server-only privileged media operations| S[Supabase Storage]
  D --> R[Realtime Postgres Changes]
  R -->|Invalidate query| B
  P[Prerendered public HTML] --> B
```

## Rendering and navigation

Vite builds browser assets and the Worker target. `scripts/prerender.mjs` bundles `src/worker/pages.tsx`, reuses its public renderer and writes public HTML, private shells, sitemap and robots files into `dist/client`. User messages are fetched separately and are never embedded in public crawler HTML.

`src/react-app/boot.ts` lets public HTML paint before importing the application. Complete production legal documents can remain static. `main.tsx` uses `createRoot`, not hydration, to mount the interactive app with Router, QueryClient, session and preference providers. Pages use lazy imports. DM Sans and Space Grotesk are self-hosted; the older Inter asset is retained but is not the current CSS font.

Homepage `VITE_HOMEPAGE_CHAT_MODE=demo` displays explicitly fictional, opt-in playback. `live` selects real guest feed data. Industry pages remain live. This is separate from development-only account adapters.

## Authentication and authorization

Supabase owns anonymous, OAuth and password sessions. The browser SDK uses PKCE. `SessionProvider` subscribes to Auth changes and loads a public profile. The API verifies bearer tokens with `auth.getUser`; nonanonymous users must have confirmed email. Private identity mappings separate public profile IDs from Auth IDs.

Normal data requests use the publishable key and caller token so RLS remains active. Strict Zod schemas reject unexpected fields. Database RPCs derive the actor, enforce ownership, consent, blocking and per-user limits, and commit related writes atomically. Direct writes are restricted. Security-definer functions use an explicit empty search path; privileged execution is not permission to trust supplied actor IDs.

The service-role key bypasses ordinary RLS and is restricted to validated profile media operations, durable cleanup and self-account deletion. It must never reach the browser. Public media URLs are public assets, not a private-file access mechanism. Private conversations are not end-to-end encrypted.

## Chat, replies and notifications

Message history uses `(created_at,id)` cursors and 40-row pages, bounded to ten pages in the browser. `client_id` makes retries idempotent. Realtime INSERT/UPDATE signals invalidate the active query; foreground 10-second polling reconciles history/reactions. Guests read a narrow 30-row projection with 15-second visible/online polling rather than an authenticated realtime subscription.

Replies reference a message foreign key. The database checks matching room/conversation, target availability and access. Context links fetch an authorized original when it is outside the loaded window.

Notification triggers create recipient records for replies, requests, acceptance and private messages. Unique event keys prevent duplicates; self-events and disallowed preferences are suppressed. Recipient RLS checks current access and blocks. The shell shares one filtered notification subscription and a 30-second foreground refresh. The UI shows the latest 100 accessible notifications, with a separate exact unread count. Multiple UI bells do not create multiple subscriptions.

Conversation request acceptance and message permission checks remain in SQL. Closing and blocking have different behavior; the source RPCs are authoritative. Moderation does not provide arbitrary private-chat browsing.

## Errors and media

`lib/transport.ts` handles HTTP failures and cancellation; authorization loss clears displayed cached history rather than retaining inaccessible messages. Other refresh failures can retain previously loaded content with a warning. Pending sends keep their retry key.

The browser crops an image with Canvas. The API accepts bounded JPEG input, decodes and re-encodes it with `jpeg-js`, validates dimensions, obtains a database lease and uploads a new object. A privileged finish RPC associates the object with the caller. Cleanup attempts removal and retains failures for later processing. A cleanup script exists; a production schedule is not established by that fact.

## Entry points and deployment

| Entry | Role |
|---|---|
| `api/index.mjs` | Active same-origin Vercel function; supplies server environment to Hono. |
| `src/worker/index.ts` | Shared Hono API and optional Worker public-page renderer. |
| `server.ts` + `vercel.backend.json` | Alternate API-only Node layout with exact CORS origin and proxy-secret gate. |
| `wrangler.jsonc` | Worker deployment, assets, observability and NETWORK_LIMITER binding. |

The Vercel packager imports the frontend packaging helper, relocates assets under `public/`, restores API routing, bundles local API modules with esbuild and adds package manifests. Only allowlisted files are uploaded. Worker output may contain development environment data; never publish it wholesale. `npm run deploy` is specifically the Worker path.

The Worker network limiter is not present in the active Vercel adapter. Database action limits remain; shared Vercel edge protection, backup drills, alerts, SMTP and scheduled cleanup are operational follow-ups. CI runs checks but does not implement the manual upload deployment.

## Evidence limits

PGlite tests exercise SQL/RLS with test Auth scaffolding. HTTP tests mock some provider responses. Public browser checks do not establish signed-in UI coverage. The latest recorded clean Lighthouse mobile sample was 82 performance, not the 90 target. See the [test environments](README.md) before interpreting coverage.

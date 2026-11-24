# Configuration reference

Use `npm run setup` to create ignored local files without replacing existing values. Blank templates contain no credentials. Vite substitutes `VITE_` values into browser bundles: treat all of them as public.

| Browser variable | Purpose / default |
|---|---|
| `VITE_SUPABASE_URL` | Development project's Supabase URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser-safe project key; security still depends on Auth/RLS. |
| `VITE_TURNSTILE_SITE_KEY` | Public widget site key; configure the matching secret in Supabase. |
| `VITE_SITE_URL` | Canonical origin used for build/prerender metadata. |
| `VITE_API_URL` | Optional API origin, without `/api`; blank uses same origin. |
| `VITE_GITHUB_URL` | Optional repository link configuration; do not assume every template variable is rendered. |
| `VITE_ANALYTICS_TOKEN` | Optional public Cloudflare Web Analytics beacon token. |
| `VITE_EMAIL_AUTH_ENABLED` | `false` until SMTP and confirmation/recovery delivery are tested. |
| `VITE_FRONTEND_DEMO` | `false`; only enables the in-memory adapter in eligible unconfigured development builds. |
| `VITE_HOMEPAGE_CHAT_MODE` | `demo` by default; `live` uses real public messages. Does not change authentication. |

| Server variable | Purpose |
|---|---|
| `SUPABASE_URL` | Same project as the frontend. |
| `SUPABASE_PUBLISHABLE_KEY` | Normal API requests combine this with the caller JWT. |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret for controlled media/cleanup/account deletion. Never use in client code. |
| `SITE_URL` | Public origin supplied to server rendering. |
| `FRONTEND_ORIGIN` | Exact CORS origin for the optional `server.ts` layout only. |
| `BACKEND_ORIGIN` | Optional HTTPS Node origin for Worker forwarding. Leave unset for active same-origin Vercel. |
| `API_PROXY_SECRET` | Matching server-only proxy secret for the optional split layout. |

Provider-only secrets (Google client secret, SMTP credentials, Turnstile secret) belong in the relevant dashboards, not `.env.example`. Hosted project settings are not inferred from local TOML. Configure anonymous Auth, callback allowlists, confirmation policy and media/storage migrations explicitly.

`DEMO_E2E` and `LIVE_E2E` select test infrastructure; they are not production feature switches. `PLAYWRIGHT_CHANNEL` is supported by the production browser config. Restart the dev server after local configuration changes and rebuild after browser-variable changes.

For local Supabase, install Docker/CLI, run `npx supabase start`, then `npx supabase db reset` only against the disposable local stack. Read connection values with `npx supabase status`; never copy them into tracked files. Configure CAPTCHA test settings in an isolated test project rather than weakening production protection.

## Hosted development database

After creating a separate development project, install/use the Supabase CLI:

```sh
npx supabase login
npx supabase link --project-ref YOUR_DEVELOPMENT_PROJECT_REF
npx supabase db push --include-seed
```

Confirm the linked project before applying migrations. All timestamped migrations are required; the seed creates room/catalog data. Never reset production.

## Authentication providers

Enable anonymous sign-ins and configure Turnstile in Supabase. Add your development domain to the widget configuration and use the matching public site key in the frontend. Keep email confirmations enabled.

For Google, create a web OAuth client, use the Supabase callback shown in the provider settings as its authorized redirect URI, and store the client ID/secret in Supabase. Set the frontend origin and callback in Supabase's redirect allowlist. Test cancellation, initial login and returning login in the same browser that started the PKCE flow.

For email, configure an approved sender and SMTP service in Supabase, verify its domain, then test signup confirmation, resend and recovery. Enable `VITE_EMAIL_AUTH_ENABLED` only afterward. Provider secrets never belong in browser variables.

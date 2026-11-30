# Deployment

The existing Vercel project `nim12/peak-unemployment` is connected to
`nimraweb3/Peak-UnEmployement`. Its production URL is
https://peak-unemployment.vercel.app.

## Publishing changes

Push reviewed changes to `main` for production. Other branches get protected
preview deployments. Vercel installs with `npm ci` on Node 24, runs secret-pattern
checks, lint, unit/API tests, type checking and the production build. Failed
builds leave the previous successful deployment live.

```sh
git add <changed-files>
git commit -m "Describe the change"
git push origin main
```

GitHub Actions also runs dependency auditing and public browser/accessibility
tests. It does not deploy a second copy. Vercel requires the GitHub `checks` job
to pass before promoting a production deployment. Build checks run inside
`build:vercel` as well. Verify previews and Actions before merging feature branches.

## Configuration

`vercel.json` serves only `dist/client`, maps private frontend routes to their
shells, preserves real 404s and security headers, and routes `/api/*` to the
shared Hono API in `api/index.mjs` (bundled from `src/vercel-entry.ts`). No separate API release is necessary.
The Cloudflare build output is never published to Vercel.

Production environment variables:

- Server only: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `SITE_URL`.
- Public browser configuration: `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_TURNSTILE_SITE_KEY`, `VITE_SITE_URL`,
  `VITE_GITHUB_URL`, `VITE_HOMEPAGE_CHAT_MODE=live`,
  `VITE_FRONTEND_DEMO=false`, `VITE_EMAIL_AUTH_ENABLED=false`.

Never prefix a service-role key with `VITE_`. The frontend uses same-origin API
requests, so `VITE_API_URL` stays unset. Email authentication remains disabled
until SMTP delivery is configured.

Previews intentionally have no production database credentials. They render the
public interface with account/chat services unavailable. For full preview QA,
configure a separate test Supabase project and preview-specific OAuth/Turnstile
settings. Do not reuse production service-role credentials.

Database migrations are reviewed and applied separately. Deployments never seed,
reset, or migrate the production database automatically.

## Failures and rollback

Check the commit in GitHub Actions and Vercel's Deployments tab. Open the failed
step/build log, fix the reported error, and push again. Avoid committing `.env`,
`.dev.vars`, `.vercel`, or build output.

To recover from a released regression, open a previous successful **production**
deployment in Vercel and choose Instant Rollback. A rollback suspends automatic
domain assignment; after fixing and verifying a new production build, promote
that deployment to resume normal releases. The database is not rolled back.

Legacy upload scripts remain for historical recovery only; normal releases use
Git pushes and require no Vercel token in GitHub Actions.

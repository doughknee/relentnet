# Decisions

## 2026-12-15 — Sentry/GlitchTip error reporting (REL-1232)

- **Pinned `@sentry/react` / `@sentry/node` to exactly 10.78.1.** v11 drops `sendDefaultPii` and collects cookies, headers and bodies by default; bump only after re-auditing `beforeSend`.
- **DSN unset = SDK never initializes.** The server doesn't even import `@sentry/node` without `SENTRY_DSN`. The browser bundles still ship the SDK code (static import) but never call `init`.
- **Scrubbing runs on the serialized event** (`apps/proposals/shared/sentry.ts`): one regex pass over JSON masks proposal tokens (`/p/…`), PDF names (`/files/…`), webhook secrets and emails wherever they appear (messages, breadcrumbs, referer, stack locals). Request bodies, cookies, query strings and every header except user-agent/referer are dropped.
- **Marketing keeps its own small scrubber** (`apps/marketing/src/lib/sentry.ts`) instead of a shared workspace package: a package would need Dockerfile COPY changes in both images for ~15 duplicated lines.
- **Server errors are captured via `captureConsoleIntegration({ levels: ['error'] })`** rather than a Hono `onError`: Hono's default handler already `console.error`s every unhandled route error, so `app.ts` stays untouched.
- **Marketing's Sentry init lives in a custom TanStack Start client entry (`src/client.tsx`)**, so it never runs during build-time prerendering.

# Decisions

## 2026-12-15 — Sentry/GlitchTip error reporting (REL-1232)

- **Pinned `@sentry/react` / `@sentry/node` to exactly 10.78.1.** v11 drops `sendDefaultPii` and collects cookies, headers and bodies by default; bump only after re-auditing `beforeSend`.
- **DSN unset = SDK never initializes.** The server doesn't even import `@sentry/node` without `SENTRY_DSN`. The browser bundles still ship the SDK code (static import) but never call `init`.
- **Scrubbing walks every string in the event** (`apps/proposals/shared/sentry.ts`): masks proposal tokens (`/p/…`), PDF names, webhook secrets and emails (plain or `%40`), strips query strings/fragments from URLs, and drops fields named authorization/cookie/password/token/secret/body/arguments/query_string anywhere. Request bodies and every header except user-agent/referer are dropped. (A first version regex-replaced the serialized JSON; an email right after a newline broke the escape and lost the event.)
- **Marketing imports the proposals scrubber by relative path** (`../../../proposals/shared/sentry.ts`) rather than a duplicate or a new workspace package: one copy of the privacy rules, and no Dockerfile COPY changes (the marketing build context already includes `apps/proposals`).
- **Server errors are captured via `captureConsoleIntegration({ levels: ['error'] })`** rather than a Hono `onError`: Hono's default handler already `console.error`s every unhandled route error, so `app.ts` stays untouched.
- **Marketing's Sentry init lives in a custom TanStack Start client entry (`src/client.tsx`)**, so it never runs during build-time prerendering.

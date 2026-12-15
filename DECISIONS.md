# Decisions

## 2026-12-15 — Sentry/GlitchTip error reporting (REL-1232)

- **Keep the privacy filter in marketing** (E02). With only one consumer, `apps/marketing/src/lib/sentryPrivacy.ts` owns the redaction and noise rules. Preserve token, PDF, webhook and email masking even for old links in referrers.
- **Pin `@sentry/react` to 10.78.1.** Re-audit `beforeSend` and privacy defaults before a major upgrade.
- **Leave reporting off without a DSN.** The TanStack Start client entry initializes the SDK only in the browser when `VITE_SENTRY_DSN` is set.

# Decisions

## 2026-12-15 — Marketing CI and release tags

- Public CI uses the committed lockfile without registry credentials. Motion+ is optional at install time only. CI links static versions of the two components so tests and prerendering can exercise their text output. The Docker build requires the licensed package and checks its real types. CI does not verify Motion+ animations or API compatibility.
- GlitchTip uses the explicit build release or falls back to the source commit. Only the browser reports errors. The prerender server is discarded before Nginx serves the site.

## 2026-12-15 — First-party analytics

- Traefik routes `/_rn/m.js` and `/_rn/api/send` to Umami before requests reach the marketing container. Local Nginx serves static files only.
- Load Umami once after hydration on the production domains. Exclude query strings and fragments from page URLs and referrers.
- Each click has one event. Primary header and hero buttons count as `cta_click`, including “Book a call”. Dedicated booking links, time selection and the booking button count as `booking_click`. Contact links record only a target category.
- Count `form_submit` only after a valid booking confirmation on `/inquire`. The diagnostic page links there. Email drafts and clipboard copies give no evidence of a submission.

## 2026-12-15 — Sentry/GlitchTip error reporting (REL-1232)

- **Keep the privacy filter in marketing** (E02). With only one consumer, `apps/marketing/src/lib/sentryPrivacy.ts` owns the redaction and noise rules. Preserve token, PDF, webhook and email masking even for old links in referrers.
- **Pin `@sentry/react` to 10.78.1.** Re-audit `beforeSend` and privacy defaults before a major upgrade.
- **Leave reporting off without a DSN.** The TanStack Start client entry initializes the SDK only in the browser when `VITE_SENTRY_DSN` is set.

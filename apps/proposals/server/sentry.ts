import * as Sentry from '@sentry/node'

import { scrubEvent } from '../shared/sentry.ts'

// No DSN → no init, and the server behaves exactly as before. Errors reach
// Sentry through console.error: Hono's default onError logs every unhandled
// route error, and the parse/notify failure paths log theirs.
export function initServerSentry(dsn = process.env.SENTRY_DSN): boolean {
  if (!dsn) return false
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    initialScope: { tags: { app: 'proposals', runtime: 'server' } },
    integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
    beforeSend: scrubEvent,
  })
  return true
}

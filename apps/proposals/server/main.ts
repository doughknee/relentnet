import { serve } from '@hono/node-server'

import { app } from './app.ts'

// Only load the SDK when a DSN is configured; unset leaves the server as-is.
if (process.env.SENTRY_DSN) {
  const { initServerSentry } = await import('./sentry.ts')
  initServerSentry()
}

const port = Number(process.env.PORT ?? 8787)

serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`[proposals] listening on :${info.port}`)
})

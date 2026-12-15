import * as Sentry from '@sentry/react'
import { isNotFound, isRedirect } from '@tanstack/react-router'

// One copy of the noise filter + privacy scrubber for every RelentNet app
// (dependency-free file; the Docker build context includes apps/proposals).
import { ignoreErrors, scrubEvent } from '../../../proposals/shared/sentry.ts'

import type { HydrationOptions } from 'react-dom/client'

// No DSN at build time → no init and no hydrate options: the site runs as before.
export function initClientSentry(
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
): HydrationOptions | undefined {
  if (!dsn) return undefined
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    initialScope: { tags: { app: 'marketing' } },
    ignoreErrors,
    beforeSend: scrubEvent,
  })
  return {
    // Errors a route error boundary rendered never reach window.onerror, so
    // report them here. Router control flow (redirect / notFound) is not an error.
    onCaughtError(error, errorInfo) {
      if (isRedirect(error) || isNotFound(error)) return
      Sentry.captureReactException(error, errorInfo)
      console.error(error)
    },
  }
}

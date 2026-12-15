import * as Sentry from '@sentry/react'
import { isNotFound, isRedirect } from '@tanstack/react-router'

import { ignoreErrors, scrubEvent } from '../../shared/sentry.ts'

import type { RootOptions } from 'react-dom/client'

// No DSN at build time → no init and no root options: the app runs as before.
export function initClientSentry(
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
): RootOptions | undefined {
  if (!dsn) return undefined
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    initialScope: { tags: { app: 'proposals', runtime: 'browser' } },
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

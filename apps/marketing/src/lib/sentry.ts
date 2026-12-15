import * as Sentry from '@sentry/react'
import { isNotFound, isRedirect } from '@tanstack/react-router'

import type { ErrorEvent } from '@sentry/react'
import type { HydrationOptions } from 'react-dom/client'

// Benign browser noise: ResizeObserver's spec-mandated loop warning, and
// View Transition aborts (viewport resize, hidden tab, superseded by a newer
// navigation). None of them are bugs in our code.
export const ignoreErrors: Array<RegExp> = [
  /ResizeObserver loop/,
  /view ?transition/i,
  /Transition was (?:skipped|aborted)/,
]

// Inquiry-form addresses must never land in an event (error messages,
// breadcrumbs, extra). The pattern can't match `"` or `\`, so masking the
// serialized event keeps it valid JSON.
const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.data
    delete event.request.cookies
  }
  return JSON.parse(
    JSON.stringify(event).replace(email, '[email]'),
  ) as ErrorEvent
}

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

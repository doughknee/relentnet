import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { notFound, redirect } from '@tanstack/react-router'

import { ignoreErrors, scrubEvent } from '../../../proposals/shared/sentry.ts'
import { initClientSentry } from './sentry'

// Scrubbing and noise rules are tested with their source in
// apps/proposals/shared/sentry.test.ts; this covers marketing's wiring.
vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  captureReactException: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('VITE_SENTRY_DSN', '')
})

describe('initClientSentry', () => {
  it('does nothing without a DSN', () => {
    expect(initClientSentry()).toBeUndefined()
    expect(initClientSentry('')).toBeUndefined()
    expect(Sentry.init).not.toHaveBeenCalled()
  })

  it('reads the build-time DSN and inits with privacy defaults and the marketing tag', () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://k@errors.example/1')
    expect(initClientSentry()).toBeDefined()
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: 'https://k@errors.example/1',
        sendDefaultPii: false,
        tracesSampleRate: 0,
        initialScope: { tags: { app: 'marketing' } },
        ignoreErrors,
        beforeSend: scrubEvent,
      }),
    )
  })

  it('reports caught render errors but not redirect/notFound', () => {
    const opts = initClientSentry('https://k@errors.example/1')
    const info = { componentStack: '' }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    opts?.onCaughtError?.(notFound(), info)
    opts?.onCaughtError?.(redirect({ to: '/' }), info)
    expect(Sentry.captureReactException).not.toHaveBeenCalled()
    const boom = new Error('boom')
    opts?.onCaughtError?.(boom, info)
    expect(Sentry.captureReactException).toHaveBeenCalledWith(boom, info)
  })
})

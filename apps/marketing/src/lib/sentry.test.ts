import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { notFound, redirect } from '@tanstack/react-router'

import { ignoreErrors, scrubEvent } from './sentryPrivacy'
import { initClientSentry } from './sentry'

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  captureReactException: vi.fn(),
}))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('VITE_SENTRY_DSN', '')
  vi.stubEnv('VITE_SENTRY_RELEASE', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('initClientSentry', () => {
  it('does nothing without a DSN', () => {
    vi.stubEnv('VITE_SENTRY_RELEASE', 'abc123')
    expect(initClientSentry()).toBeUndefined()
    expect(initClientSentry('')).toBeUndefined()
    expect(Sentry.init).not.toHaveBeenCalled()
  })

  it('reads the build-time DSN and inits with privacy defaults and the marketing tag', () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://k@errors.example/1')
    expect(initClientSentry()).toBeDefined()
    expect(vi.mocked(Sentry.init).mock.calls[0][0]).not.toHaveProperty(
      'release',
    )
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

  it('passes the build release to GlitchTip', () => {
    vi.stubEnv('VITE_SENTRY_RELEASE', 'abc123')
    initClientSentry('https://k@errors.example/1')
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({ release: 'abc123' }),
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

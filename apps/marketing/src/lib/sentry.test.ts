import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { notFound, redirect } from '@tanstack/react-router'

import { ignoreErrors, initClientSentry, scrubEvent } from './sentry'

import type { ErrorEvent } from '@sentry/react'

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  captureReactException: vi.fn(),
}))

beforeEach(() => vi.clearAllMocks())

describe('initClientSentry', () => {
  it('does nothing without a DSN', () => {
    expect(initClientSentry('')).toBeUndefined()
    expect(initClientSentry(undefined)).toBeUndefined()
    expect(Sentry.init).not.toHaveBeenCalled()
  })

  it('inits with privacy defaults and the marketing tag', () => {
    initClientSentry('https://k@errors.example/1')
    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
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

describe('scrubEvent', () => {
  it('masks emails and drops request bodies/cookies', () => {
    const out = scrubEvent({
      type: undefined,
      message: 'submit failed for jane.doe@acme.io',
      request: { url: 'https://relentnet.com/inquire', data: 'x', cookies: {} },
    } as ErrorEvent)
    expect(out.message).toBe('submit failed for [email]')
    expect(out.request).toEqual({ url: 'https://relentnet.com/inquire' })
  })
})

describe('ignoreErrors', () => {
  const ignored = (msg: string) => ignoreErrors.some((re) => re.test(msg))

  it('filters ResizeObserver and View Transition noise only', () => {
    expect(ignored('ResizeObserver loop limit exceeded')).toBe(true)
    expect(ignored('AbortError: Transition was skipped')).toBe(true)
    expect(
      ignored(
        'InvalidStateError: Transition was aborted because of invalid state',
      ),
    ).toBe(true)
    expect(ignored('TypeError: x is not a function')).toBe(false)
  })
})

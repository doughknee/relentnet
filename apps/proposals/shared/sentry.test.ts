import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as SentryNode from '@sentry/node'
import * as SentryReact from '@sentry/react'
import { notFound, redirect } from '@tanstack/react-router'

import { initServerSentry } from '../server/sentry.ts'
import { initClientSentry } from '../src/lib/sentry.ts'
import { ignoreErrors, scrubEvent } from './sentry.ts'

vi.mock('@sentry/node', () => ({
  init: vi.fn(),
  captureConsoleIntegration: vi.fn(() => ({ name: 'CaptureConsole' })),
}))
vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  captureReactException: vi.fn(),
}))

beforeEach(() => vi.clearAllMocks())

describe('DSN gating', () => {
  it('does nothing without a DSN', () => {
    expect(initServerSentry('')).toBe(false)
    expect(initServerSentry(undefined)).toBe(false)
    expect(initClientSentry('')).toBeUndefined()
    expect(SentryNode.init).not.toHaveBeenCalled()
    expect(SentryReact.init).not.toHaveBeenCalled()
  })

  it('inits the server with privacy defaults and console.error capture', () => {
    expect(initServerSentry('https://k@errors.example/1')).toBe(true)
    expect(SentryNode.init).toHaveBeenCalledWith(
      expect.objectContaining({
        sendDefaultPii: false,
        tracesSampleRate: 0,
        initialScope: { tags: { app: 'proposals', runtime: 'server' } },
        beforeSend: scrubEvent,
      }),
    )
    expect(SentryNode.captureConsoleIntegration).toHaveBeenCalledWith({
      levels: ['error'],
    })
  })

  it('inits the client and reports caught errors, skipping router control flow', () => {
    const opts = initClientSentry('https://k@errors.example/1')
    expect(SentryReact.init).toHaveBeenCalledWith(
      expect.objectContaining({
        sendDefaultPii: false,
        tracesSampleRate: 0,
        initialScope: { tags: { app: 'proposals', runtime: 'browser' } },
      }),
    )
    const info = { componentStack: '' }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    opts?.onCaughtError?.(notFound(), info)
    opts?.onCaughtError?.(redirect({ to: '/' }), info)
    expect(SentryReact.captureReactException).not.toHaveBeenCalled()
    const boom = new Error('boom')
    opts?.onCaughtError?.(boom, info)
    expect(SentryReact.captureReactException).toHaveBeenCalledWith(boom, info)
  })
})

describe('scrubEvent', () => {
  it('drops bodies, cookies, query strings and auth headers', () => {
    const out = scrubEvent({
      request: {
        url: 'https://ap.relentnet.com/api/admin/proposals?email=a@b.co',
        data: '{"clientEmail":"a@b.co"}',
        cookies: { relentnet_studio: '1' },
        query_string: 'x=1',
        headers: {
          Authorization: 'Basic ZGFuaWVsOnB3',
          Cookie: 'relentnet_studio=1',
          'User-Agent': 'UA',
        },
      },
    })
    expect(out.request).toEqual({
      url: 'https://ap.relentnet.com/api/admin/proposals',
      headers: { 'User-Agent': 'UA' },
    })
  })

  it('masks proposal tokens, PDF names, webhook secrets and emails anywhere', () => {
    const out = scrubEvent({
      request: {
        headers: { Referer: 'https://ap.relentnet.com/p/acme-9f8e7d6c5b4a' },
      },
      message: 'GET /api/p/acme-9f8e7d6c5b4a/respond for jane.doe+x@acme.io',
      breadcrumbs: [
        { data: { url: '/files/0123456789abcdef.pdf' } },
        { message: 'POST https://discord.com/api/webhooks/123/s3cr3t failed' },
      ],
    })
    const json = JSON.stringify(out)
    expect(json).not.toMatch(/9f8e7d6c5b4a|0123456789abcdef|s3cr3t|jane\.doe/)
    expect(out.message).toBe('GET /api/p/[token]/respond for [email]')
    expect(out.request.headers.Referer).toBe(
      'https://ap.relentnet.com/p/[token]',
    )
  })

  it('leaves stack frame paths alone', () => {
    const frame = '/app/node_modules/@sentry/node/build/esm/index.js'
    expect(scrubEvent({ request: {}, message: frame }).message).toBe(frame)
  })
})

describe('ignoreErrors', () => {
  const ignored = (msg: string) => ignoreErrors.some((re) => re.test(msg))

  it('filters ResizeObserver and View Transition noise', () => {
    expect(
      ignored('ResizeObserver loop completed with undelivered notifications.'),
    ).toBe(true)
    expect(ignored('AbortError: Transition was skipped')).toBe(true)
    expect(
      ignored('AbortError: Old view transition aborted by new view transition'),
    ).toBe(true)
    expect(
      ignored(
        'InvalidStateError: Skipping view transition because viewport size changed',
      ),
    ).toBe(true)
  })

  it('keeps real errors', () => {
    expect(
      ignored("TypeError: Cannot read properties of undefined (reading 'id')"),
    ).toBe(false)
  })
})

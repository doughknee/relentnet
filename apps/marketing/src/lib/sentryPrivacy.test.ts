import { describe, expect, it } from 'vitest'

import { ignoreErrors, scrubEvent } from './sentryPrivacy'

describe('scrubEvent', () => {
  it('drops bodies, cookies, query strings and auth headers', () => {
    const out = scrubEvent({
      request: {
        url: 'https://example.org/inquire?email=a@b.co',
        data: '{"clientEmail":"a@b.co"}',
        cookies: { session: '1' },
        query_string: 'x=1',
        headers: {
          Authorization: 'Basic ZGFuaWVsOnB3',
          Cookie: 'session=1',
          'User-Agent': 'UA',
        },
      },
    })
    expect(out.request).toEqual({
      url: 'https://example.org/inquire',
      headers: { 'User-Agent': 'UA' },
    })
  })

  it('masks link tokens, PDF names, webhook secrets and emails anywhere', () => {
    const out = scrubEvent({
      request: {
        headers: { Referer: 'https://example.org/p/acme-9f8e7d6c5b4a' },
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
    expect(out.request.headers.Referer).toBe('https://example.org/p/[token]')
  })

  it('survives control characters next to an email (no JSON round-trip)', () => {
    const out = scrubEvent({
      request: {},
      message: 'line1\njane@acme.io\tbob@x.co',
    })
    expect(out.message).toBe('line1\n[email]\t[email]')
  })

  it('drops sensitive fields anywhere and strips queries from every URL', () => {
    const out = scrubEvent({
      request: {},
      extra: {
        arguments: [{ headers: { Authorization: 'Basic x' } }],
        record: { slug: 'acme', token: 'k3j9x0ab', clientEmail: 'a@b.co' },
      },
      breadcrumbs: [
        {
          data: {
            from: '/dashboard?next=%2Fp%2Facme-k3j9x0ab',
            to: '/p/acme-k3j9x0ab#x',
          },
        },
        {
          message: 'see https://example.org/x?email=jane%40acme.io&t=1 now',
        },
        { message: "ENOENT: open 'C:\\data\\files\\0123456789abcdef.pdf'" },
      ],
    })
    const json = JSON.stringify(out)
    expect(json).not.toMatch(/k3j9x0ab|Basic x|jane|0123456789abcdef|a@b\.co/)
    expect(out.extra.record).toEqual({ slug: 'acme', clientEmail: '[email]' })
    expect(out.breadcrumbs[0].data).toEqual({
      from: '/dashboard',
      to: '/p/[token]',
    })
    expect(out.breadcrumbs[1].message).toBe('see https://example.org/x now')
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

  it('keeps real errors, including missing View Transition APIs', () => {
    expect(
      ignored('TypeError: document.startViewTransition is not a function'),
    ).toBe(false)
    expect(ignored('ReferenceError: ViewTransition is not defined')).toBe(false)
    expect(
      ignored("TypeError: Cannot read properties of undefined (reading 'id')"),
    ).toBe(false)
  })
})

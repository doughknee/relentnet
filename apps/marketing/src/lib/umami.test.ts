import { afterEach, describe, expect, it, vi } from 'vitest'

import { initUmami, trackEvent } from './umami'

const selector = 'script[src="/_rn/m.js"]'

afterEach(() => {
  document.querySelectorAll(selector).forEach((script) => script.remove())
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function production(hostname = 'relentnet.com') {
  const track = vi.fn()
  vi.stubEnv('PROD', true)
  vi.stubGlobal('window', { location: { hostname }, umami: { track } })
  return track
}

describe('Umami', () => {
  it('installs one deferred, first-party tracker across repeated mounts', () => {
    production()
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', '')
    initUmami()
    initUmami()
    const scripts = document.querySelectorAll<HTMLScriptElement>(selector)
    expect(scripts).toHaveLength(1)
    expect(scripts[0].defer).toBe(true)
    expect({ ...scripts[0].dataset }).toEqual({
      websiteId: '753e7e34-edf3-460a-b77d-618728660a40',
      domains: 'relentnet.com,www.relentnet.com',
      hostUrl: '/_rn',
      excludeSearch: 'true',
      excludeHash: 'true',
    })
  })

  it('accepts a build-time override on www', () => {
    production('www.relentnet.com')
    vi.stubEnv('VITE_UMAMI_WEBSITE_ID', 'test-id')
    initUmami()
    expect(document.querySelector(selector)).toHaveAttribute(
      'data-website-id',
      'test-id',
    )
  })

  it.each([
    ['localhost', true],
    ['preview.relentnet.com', true],
    ['relentnet.com', false],
  ] as const)('ignores %s with PROD=%s', async (host, prod) => {
    const track = production(host)
    vi.stubEnv('PROD', prod)
    initUmami()
    await trackEvent('form_submit', { form: 'inquire' })
    expect(document.querySelector(selector)).toBeNull()
    expect(track).not.toHaveBeenCalled()
  })

  it('sends only the form category and tolerates missing or blocked analytics', async () => {
    const track = production()
    const input = { form: 'inquire', email: 'secret@example.org' } as const
    await trackEvent('form_submit', input)
    expect(track.mock.calls).toEqual([['form_submit', { form: 'inquire' }]])
    track.mockRejectedValueOnce(new Error('blocked'))
    await trackEvent('form_submit', input)
    delete window.umami
    await trackEvent('form_submit', input)
    vi.stubGlobal('window', undefined)
    initUmami()
    await trackEvent('form_submit', input)
  })
})

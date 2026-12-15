import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ClosingCta } from '../ClosingCta'
import { CtaLink } from '../CtaLink'
import { EngagementTerms, engagementRows } from '../EngagementTerms'
import { WhatItCosts } from '../PriceTier'
import { siteConfig } from '@/site.config'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({
    to,
    hash,
    children,
    className,
    ...attributes
  }: {
    to: string
    hash?: string
    children: unknown
    className?: string
  }) => (
    <a {...attributes} href={hash ? `${to}#${hash}` : to} className={className}>
      {children as never}
    </a>
  ),
}))

const telHref = `tel:${siteConfig.contact.phoneFormatted.replace(/[^+\d]/g, '')}`
// Focus rings come from the global :focus-visible rule in styles.css.
function expectTouchTarget(el: Element) {
  expect(el.className).toContain('min-h-[44px]')
}

describe('homepage pricing', () => {
  it('shows every published duration on both the cards and the phone ladder', () => {
    render(<WhatItCosts />)
    const published = engagementRows.flatMap((r) =>
      r.duration ? [r.duration] : [],
    )
    expect(published).toHaveLength(4)
    for (const duration of published) {
      // Once in the 768px+ cards, once in the phone ladder.
      expect(screen.getAllByText(duration)).toHaveLength(2)
    }
    for (const card of screen.getAllByTestId('price-tier')) {
      expect(card.querySelector('[data-testid="price-duration"]')).toBeTruthy()
    }
    for (const rung of screen.getAllByTestId('price-rung')) {
      expect(rung.querySelector('[data-testid="price-duration"]')).toBeTruthy()
    }
  })

  it('puts each card price block on its own subgrid row so prices share a line', () => {
    render(<WhatItCosts />)
    const cards = screen.getAllByTestId('price-tier')
    expect(cards).toHaveLength(4)
    for (const card of cards) {
      expect(card.className).toContain('grid-rows-subgrid')
      expect(card.parentElement?.className).toContain('grid-rows-subgrid')
      const footer = card.querySelector('[data-testid="price-tier-footer"]')
      expect(footer?.parentElement).toBe(card)
    }
  })

  it('gives the diagnostic link a 44px target', () => {
    render(<WhatItCosts />)
    const links = screen.getAllByText(/How the diagnostic works/)
    expect(links).toHaveLength(2)
    for (const link of links) expectTouchTarget(link)
  })
})

describe('phone links dial a clean number', () => {
  it('EngagementTerms CTA line', () => {
    render(<EngagementTerms showCta />)
    const link = screen.getByText(siteConfig.contact.phone)
    expect(link.getAttribute('href')).toBe(telHref)
    expect(telHref).toMatch(/^tel:\+\d+$/)
    expectTouchTarget(link)
  })

  it('ClosingCta phone and booking links', () => {
    render(<ClosingCta cta="Go">Heading</ClosingCta>)
    const phone = screen.getByText(siteConfig.contact.phone)
    expect(phone.getAttribute('href')).toBe(telHref)
    expectTouchTarget(phone)
    if (siteConfig.contact.booking.handle) {
      expectTouchTarget(screen.getByText('Book a call'))
    }
  })
})

describe('CtaLink', () => {
  it('distinguishes primary actions, booking links and private contact links', () => {
    render(
      <>
        <CtaLink to="/inquire" ctaLocation="hero">
          Book a call
        </CtaLink>
        <CtaLink to="/inquire" hash="book" bookingLocation="mid-page">
          Pick a time
        </CtaLink>
        <CtaLink href="mailto:x@example.org?body=private" ctaLocation="closing">
          x@example.org
        </CtaLink>
      </>,
    )
    expect({ ...screen.getByText('Book a call').dataset }).toEqual({
      umamiEvent: 'cta_click',
      umamiEventLabel: 'Book a call',
      umamiEventLocation: 'hero',
    })
    expect({ ...screen.getByText('Pick a time').dataset }).toEqual({
      umamiEvent: 'booking_click',
      umamiEventLocation: 'mid-page',
    })
    expect({ ...screen.getByText('x@example.org').dataset }).toEqual({
      umamiEvent: 'outbound_click',
      umamiEventTarget: 'email',
    })
  })

  it('carries the 44px target on routed and href links', () => {
    render(
      <>
        <CtaLink to="/inquire">Routed</CtaLink>
        <CtaLink href="mailto:x@example.com" variant="outline">
          Plain
        </CtaLink>
      </>,
    )
    expectTouchTarget(screen.getByText('Routed'))
    expectTouchTarget(screen.getByText('Plain'))
  })
})

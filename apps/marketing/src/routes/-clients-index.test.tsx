import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  RouterContextProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router'

import { Route, solutions, studies } from './clients/index'
import { caseStudies } from '@/data/caseStudies'
import { formatProof, proofStats } from '@/data/proof'
import { routeTree } from '@/routeTree.gen'

function renderPage() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/clients'] }),
  })
  const Page = Route.options.component as () => React.JSX.Element
  return render(
    <RouterContextProvider router={router}>
      <Page />
    </RouterContextProvider>,
  )
}

describe('proof band', () => {
  it('states the three homepage figures', () => {
    expect(proofStats.map(formatProof)).toEqual([
      '10,000+',
      '99.99%',
      'Since 2022',
    ])
    renderPage()
    const band = screen.getByTestId('proof-band')
    expect(within(band).getByText('10,000+')).toBeInTheDocument()
    expect(
      within(band).getByText('Hours of admin automated'),
    ).toBeInTheDocument()
    expect(within(band).getByText('99.99%')).toBeInTheDocument()
    expect(within(band).getByText('Since 2022')).toBeInTheDocument()
  })
})

describe('study cards', () => {
  it('shows each heroQuote verbatim with its attribution', () => {
    renderPage()
    const quotes = screen.getAllByTestId('card-quote')
    for (const s of studies) {
      const study = caseStudies.find((c) => c.slug === s.slug)
      const hq = study?.heroQuote
      if (!hq) continue
      const card = quotes.find((q) => q.textContent.includes(hq))
      expect(card, `${s.slug} quote`).toBeDefined()
      const a = study.testimonial?.attribution
      expect(card?.textContent).toContain(a?.name)
      expect(card?.textContent).toContain(a?.role)
    }
  })

  it('renders no placeholder text', () => {
    const { container } = renderPage()
    expect(container.textContent).not.toMatch(/\[placeholder/i)
  })
})

describe('mid-page CTA', () => {
  it('links to /inquire, after study 02 and before study 03', () => {
    renderPage()
    const cta = screen.getByTestId('mid-cta')
    expect(
      within(cta).getByRole('link', { name: /book a call/i }),
    ).toHaveAttribute('href', '/inquire#book')
    const rows = screen.getAllByTestId('study-row')
    expect(
      rows[1].compareDocumentPosition(cta) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      cta.compareDocumentPosition(rows[2]) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('keeps the NDA line', () => {
    renderPage()
    expect(
      screen.getByText(/Four we can show in full\. The rest run under NDA\./),
    ).toBeInTheDocument()
  })
})

describe('what we take on', () => {
  it('links every capability to the page that shows it', () => {
    renderPage()
    const hrefs = {
      'Diagnose workflow friction': '/diagnostic',
      'Rebuild brittle systems': '/clients/scrollr',
      'Automate back-office operations': '/clients/cambridge-building-group',
      'Ship cross-platform products': '/clients/scrollr',
      'Stage credibility for sales': '/clients/cambridge-building-group',
      'Operate real-time infrastructure': '/clients/courtcommand',
      'Build premium client experiences': '/clients/vm-homes',
      'Steward systems over time': '/process#phase-05',
    }
    expect(solutions.map((s) => s.label)).toEqual(Object.keys(hrefs))
    for (const [label, href] of Object.entries(hrefs)) {
      const link = screen.getByText(label).closest('a')
      expect(link).not.toBeNull()
      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveClass('min-h-[44px]')
    }
  })

  it('names the proof in each link, never a study that does not exist', () => {
    const names = studies.map((s) => s.name)
    for (const sol of solutions) {
      if (!sol.to.startsWith('/clients/')) continue
      const slug = sol.to.slice('/clients/'.length)
      const study = studies.find((s) => s.slug === slug)
      expect(study).toBeDefined()
      expect(names.some((n) => sol.proof.includes(n))).toBe(true)
    }
  })
})

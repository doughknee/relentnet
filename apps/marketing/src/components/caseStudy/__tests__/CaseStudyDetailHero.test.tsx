import { render, screen } from '@testing-library/react'
import {
  RouterContextProvider,
  createMemoryHistory,
  createRouter,
} from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import { CaseStudyStoryLayout } from '../CaseStudyStoryLayout'

import { CaseStudyReadMore } from '../CaseStudyReadMore'
import { CaseStudyOutcomes } from '../CaseStudyOutcomes'
import { CaseStudyDetailHero } from '../CaseStudyDetailHero'
import { caseStudies } from '@/data/caseStudies'
import { routeTree } from '@/routeTree.gen'

function renderWithRouter(ui: React.ReactElement) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  return render(
    <RouterContextProvider router={router}>{ui}</RouterContextProvider>,
  )
}

describe('CaseStudyDetailHero', () => {
  it('renders the detailHeadline as the h1 when provided', () => {
    const study = caseStudies.find(
      (s) => s.slug === 'cambridge-building-group',
    )!
    renderWithRouter(<CaseStudyDetailHero study={study} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      study.detailHeadline!,
    )
  })

  it('falls back to hero.tagline when no detailHeadline is set', () => {
    const base = caseStudies.find((s) => s.slug === 'scrollr')!
    const study = { ...base, detailHeadline: undefined }
    renderWithRouter(<CaseStudyDetailHero study={study} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      study.hero.tagline,
    )
  })

  it('shows the hero quote with its attribution and a link to the letter', () => {
    const study = caseStudies.find(
      (s) => s.slug === 'cambridge-building-group',
    )!
    renderWithRouter(<CaseStudyDetailHero study={study} />)
    expect(
      screen.getByText(/exceptional partner who not only delivers/),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Executive Vice President, Cambridge Building Group'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /read the full letter/i }),
    ).toHaveAttribute('href', '#letter')
  })

  it('omits the endorsement when the study has no hero quote', () => {
    const base = caseStudies.find((s) => s.slug === 'scrollr')!
    const study = { ...base, heroQuote: undefined, testimonial: undefined }
    renderWithRouter(<CaseStudyDetailHero study={study} />)
    expect(
      screen.queryByRole('link', { name: /read the full letter/i }),
    ).toBeNull()
  })
})

it('returns to the matching row, links outcomes to the diagnostic, and continues in index order', () => {
  const study = caseStudies.find((s) => s.slug === 'cambridge-building-group')!
  renderWithRouter(
    <>
      <CaseStudyDetailHero study={study} />
      <CaseStudyOutcomes metrics={study.atAGlance.metrics!} />
      <CaseStudyStoryLayout study={study} />
      <CaseStudyReadMore currentSlug={study.slug} />
    </>,
  )
  expect(screen.getByRole('link', { name: 'Client Work' })).toHaveAttribute(
    'href',
    `/clients#${study.slug}`,
  )
  expect(screen.getByRole('link', { name: 'What changed' })).toHaveAttribute(
    'href',
    '#outcomes',
  )
  const links = screen.getAllByRole('link', { name: /See the Diagnostic/ })
  expect(links).toHaveLength(2)
  for (const link of links) {
    expect(link).toHaveAttribute('href', '/diagnostic')
    expect(link.closest('aside')).toHaveClass('sticky')
  }
  expect(screen.getByRole('link', { name: /Next story/ })).toHaveAttribute(
    'href',
    '/clients/scrollr',
  )
  expect(screen.getByRole('link', { name: /Previous story/ })).toHaveAttribute(
    'href',
    '/clients/vm-homes',
  )
})

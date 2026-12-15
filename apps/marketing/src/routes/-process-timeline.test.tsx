import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Route, phases } from './process'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({ to, children }: { to: string; children: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
}))

const Page = Route.options.component as () => React.JSX.Element

describe('/process hero timeline', () => {
  it('links each phase tile to its section below', () => {
    const { container } = render(<Page />)
    for (const phase of phases) {
      const link = screen.getByRole('link', {
        name: new RegExp(`${phase.number}\\s*${phase.label}`),
      })
      expect(link).toHaveAttribute('href', `#phase-${phase.number}`)
      const target = container.querySelector(`#phase-${phase.number}`)
      expect(target?.tagName).toBe('SECTION')
      expect(target).toHaveClass('scroll-mt-24')
      expect(target).toHaveTextContent(phase.title)
    }
  })
})

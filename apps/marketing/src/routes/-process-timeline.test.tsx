import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Route, phases } from './process'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({
    to,
    hash,
    children,
    className,
  }: {
    to: string
    hash?: string
    children: unknown
    className?: string
  }) => (
    <a href={hash ? `${to}#${hash}` : to} className={className}>
      {children as never}
    </a>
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

describe('/process proof links', () => {
  it('gives each engagement one link to where it is already shown working', () => {
    render(<Page />)
    const expected = {
      '02': ['What the $2,000 Diagnostic includes', '/diagnostic'],
      '04': [
        'See a finished build: Cambridge Building Group',
        '/clients/cambridge-building-group',
      ],
      '05': ['Why we keep the keys', '/about#why-we-keep-the-keys'],
    } as const
    for (const phase of phases) {
      const section = document.getElementById(`phase-${phase.number}`)
      expect(section).not.toBeNull()
      const links = within(section as HTMLElement).queryAllByRole('link')
      const want = expected[phase.number as keyof typeof expected] as
        | readonly [string, string]
        | undefined
      if (!want) {
        expect(links).toHaveLength(0)
        continue
      }
      expect(links).toHaveLength(1)
      expect(links[0]).toHaveTextContent(want[0])
      expect(links[0]).toHaveAttribute('href', want[1])
      expect(links[0]).toHaveClass('min-h-[44px]')
    }
  })
})

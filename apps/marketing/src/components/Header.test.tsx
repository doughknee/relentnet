import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  Header,
  activeLinkClasses,
  linkClasses,
  primaryNavItems,
  utilityCta,
} from './Header'
import { ThemeContext } from '@/hooks/useTheme'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => false,
  Link: ({
    to,
    children,
    className,
    onClick,
  }: {
    to: string
    children: unknown
    className?: string
    onClick?: () => void
  }) => (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        e.preventDefault()
        onClick?.()
      }}
    >
      {children as never}
    </a>
  ),
}))

describe('Header navigation (v4)', () => {
  it('exposes the diagnostic as the first public buying path', () => {
    expect(primaryNavItems[0]).toEqual({
      label: 'Diagnostic',
      to: '/diagnostic',
    })
    // About sits at the end: it answers "who are these people" once the work
    // has already made the case.
    expect(primaryNavItems.map((item) => item.label)).toEqual([
      'Diagnostic',
      'Process',
      'Client Work',
      'About',
    ])
    expect(utilityCta).toEqual({
      label: 'Book a call',
      to: '/inquire',
      hash: 'book',
    })
  })

  it('uses router active props instead of active class selectors', () => {
    expect(linkClasses).not.toContain('[&.active]')
    expect(activeLinkClasses).toBe('text-gold-text')
  })
})

describe('Header mobile menu', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    render(
      <ThemeContext.Provider
        value={{ choice: 'dark', effective: 'dark', setChoice: vi.fn() }}
      >
        <Header />
      </ThemeContext.Provider>,
    )
  })

  it('opens, moves focus in, and locks body scroll', async () => {
    const button = screen.getByRole('button', { name: 'Open menu' })
    expect(button).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(button)

    const toggle = screen.getByRole('button', { name: 'Close menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(
      toggle.getAttribute('aria-controls') ?? '',
    )
    expect(panel).not.toBeNull()
    expect(panel).toContainElement(document.activeElement as HTMLElement)
    expect(document.activeElement).toHaveTextContent('Diagnostic')
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('closes on Escape and returns focus to the button', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.keyboard('{Escape}')

    const button = screen.getByRole('button', { name: 'Open menu' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes on a link click and on an outside click', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const panelLink = screen
      .getAllByRole('link', { name: 'Process' })
      .find((a) => a.className.includes('border-b'))
    if (!panelLink) throw new Error('panel link missing')
    await userEvent.click(panelLink)
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(document.body)
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})

describe('Header keyboard access', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    render(
      <ThemeContext.Provider
        value={{ choice: 'dark', effective: 'dark', setChoice: vi.fn() }}
      >
        <Header />
      </ThemeContext.Provider>,
    )
  })

  it('offers a skip link to the main content as the first stop', async () => {
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveAttribute('href', '#main-content')
    await userEvent.tab()
    expect(skip).toHaveFocus()
  })

  it('wraps Tab and Shift+Tab inside the open menu', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const toggle = screen.getByRole('button', { name: 'Close menu' })
    const panel = document.getElementById(
      toggle.getAttribute('aria-controls') ?? '',
    )!
    const first = panel.querySelector('a')!
    expect(first).toHaveFocus()

    // Shift+Tab from the first link lands on the close button…
    await userEvent.tab({ shift: true })
    expect(toggle).toHaveFocus()
    // …and Tab from the close button comes back to the first link.
    await userEvent.tab()
    expect(first).toHaveFocus()

    // Walking forward never leaves the panel and its close button.
    for (let i = 0; i < 8; i++) {
      await userEvent.tab()
      const active = document.activeElement as HTMLElement
      expect(panel.contains(active) || active === toggle).toBe(true)
    }
  })

  it('gives the phone controls 44px targets', () => {
    expect(screen.getByRole('button', { name: 'Open menu' }).className).toMatch(
      /\bp-3\b/,
    )
    expect(
      screen.getByRole('link', { name: utilityCta.label }).className,
    ).toContain('min-h-[44px]')
  })
})

describe('Header menu and the persistent CTA', () => {
  it('closes the menu when Book a call is tapped with it open', async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    render(
      <ThemeContext.Provider
        value={{ choice: 'dark', effective: 'dark', setChoice: vi.fn() }}
      >
        <Header />
      </ThemeContext.Provider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    await userEvent.click(screen.getByRole('link', { name: utilityCta.label }))
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(document.body.style.overflow).toBe('')
  })
})

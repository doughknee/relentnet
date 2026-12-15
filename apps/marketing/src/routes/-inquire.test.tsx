import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  Route,
  buildNote,
  callAgenda,
  inquiryContent,
  inquiryNextSteps,
  inquiryProofQuote,
} from './inquire'
import { diagnosticFit } from '@/data/fit'
import { siteConfig } from '@/site.config'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({
    to,
    children,
    className,
  }: {
    to: string
    children: unknown
    className?: string
  }) => (
    <a href={to} className={className}>
      {children as never}
    </a>
  ),
}))

function renderPage() {
  const Page = Route.options.component as () => React.JSX.Element
  return render(<Page />)
}

// Booking is on by default, so the widget fetches on mount. Hold every
// request open: no test here may reach the live hq API.
const realFetch = globalThis.fetch

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
})

afterEach(() => {
  // Put back only fetch: unstubAllGlobals would also drop the setup file's
  // IntersectionObserver and matchMedia stubs.
  vi.stubGlobal('fetch', realFetch)
  siteConfig.contact.booking.handle = 'brandon-harris'
})

describe('inquiry route content', () => {
  it('asks where the business feels slow', () => {
    expect(inquiryContent.headline).toBe('Tell us where it feels slow.')
    expect(inquiryContent.body).toContain('a few sentences is enough')
  })

  it('explains the three next steps', () => {
    expect(inquiryNextSteps).toHaveLength(3)
    expect(inquiryNextSteps[0]).toContain('one business day')
    expect(inquiryNextSteps[2]).not.toMatch(/free/i)
  })

  it('splits the 30-minute call 15, 10 and 5', () => {
    expect(callAgenda.map((row) => row.minutes)).toEqual([15, 10, 5])
    expect(callAgenda.reduce((sum, row) => sum + (row.minutes ?? 0), 0)).toBe(
      30,
    )
  })
})

describe('booking off (no handle)', () => {
  beforeEach(() => {
    siteConfig.contact.booking.handle = undefined
  })

  it('renders the fallback block and no iframe', () => {
    const { container } = renderPage()
    expect(screen.getByTestId('booking-fallback')).toBeInTheDocument()
    expect(screen.queryByTestId('booking-calendar')).toBeNull()
    expect(container.querySelector('iframe')).toBeNull()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it('shows phone, email and hours from siteConfig in the block', () => {
    renderPage()
    const block = within(screen.getByTestId('booking-fallback'))
    expect(
      block.getByRole('link', { name: siteConfig.contact.phone }),
    ).toHaveAttribute('href', 'tel:+18588591851')
    expect(
      block.getByRole('link', { name: siteConfig.contact.email }),
    ).toHaveAttribute('href', `mailto:${siteConfig.contact.email}`)
    expect(block.getByText(/9am - 5pm CST/)).toBeInTheDocument()
  })
})

describe('booking on', () => {
  it('puts the booking UI in the hero card under #book, with no iframe', async () => {
    const { container } = renderPage()
    const card = screen.getByTestId('booking-calendar')
    expect(card).toHaveAttribute('id', 'book')
    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.queryByTestId('booking-fallback')).toBeNull()
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        `${siteConfig.contact.booking.api}/brandon-harris`,
        expect.anything(),
      )
    })
  })

  it('shows the phone and email once: the lower band keeps them', () => {
    renderPage()
    const { phone, email } = siteConfig.contact
    expect(screen.getAllByRole('link', { name: phone })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: email })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Email us' })).toHaveLength(1)
  })
})

describe('call agenda', () => {
  it('renders the three rows with their minutes', () => {
    const { container } = renderPage()
    for (const row of callAgenda) {
      expect(screen.getByText(row.title)).toBeInTheDocument()
      expect(screen.getByText(`${row.minutes} min`)).toBeInTheDocument()
    }
    expect(container.textContent).not.toMatch(/\[placeholder/i)
    expect(screen.getByText('30 minutes')).toBeInTheDocument()
  })
})

describe('fit lists', () => {
  it('reuse diagnosticFit verbatim', () => {
    renderPage()
    for (const item of [...diagnosticFit.goodFit, ...diagnosticFit.notFit]) {
      expect(screen.getByText(item)).toBeInTheDocument()
    }
  })
})

describe('Or write to us', () => {
  it('links to a prefilled mailto with the three prompts', () => {
    siteConfig.contact.booking.handle = undefined
    renderPage()
    // One in the fallback block, one in the write-to-us band.
    const links = screen.getAllByRole('link', { name: 'Email us' })
    expect(links).toHaveLength(2)
    for (const link of links) {
      const href = link.getAttribute('href') ?? ''
      expect(href.startsWith(`mailto:${siteConfig.contact.email}?`)).toBe(true)
      for (const prompt of [
        'What feels slow or manual:',
        'Tools we use today:',
        'Best way to reach me:',
      ]) {
        expect(href).toContain(encodeURIComponent(prompt))
      }
      expect(href).toContain('subject=Inquiry%20from')
      expect(href).toContain('%0A')
    }
  })

  it('renders no form before a time is picked', () => {
    const { container } = renderPage()
    expect(container.querySelector('form')).toBeNull()
  })
})

describe('proof', () => {
  it("quotes Jason Hall's sentence and links the case study", () => {
    renderPage()
    const proof = within(screen.getByTestId('inquire-proof'))
    expect(proof.getByText(new RegExp(inquiryProofQuote))).toBeInTheDocument()
    expect(proof.getByText(/Jason Hall/)).toBeInTheDocument()
  })
})

describe('async note composer', () => {
  const emailUs = () =>
    within(screen.getByTestId('mailto-preview').parentElement!).getByRole(
      'link',
      { name: 'Email us' },
    )

  it('builds the blank note with placeholder subject and bare prompts', () => {
    const note = buildNote()
    expect(note.subject).toBe('Inquiry from [your company]')
    expect(note.mailto).toBe(
      `mailto:${siteConfig.contact.email}?subject=Inquiry%20from%20%5Byour%20company%5D&body=` +
        encodeURIComponent(
          'What feels slow or manual:\n\nTools we use today:\n\nBest way to reach me:',
        ),
    )
  })

  it('puts typed answers into the subject, the mailto and the preview', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByLabelText('Your company'), 'Acme Roofing')
    await user.type(
      screen.getByLabelText('What feels slow or manual:'),
      'Quotes live in email',
    )
    await user.type(screen.getByLabelText('Tools we use today:'), 'QuickBooks')
    await user.type(screen.getByLabelText('Best way to reach me:'), 'Phone')

    expect(screen.getByTestId('note-subject')).toHaveTextContent(
      'Subject: Inquiry from Acme Roofing',
    )
    const href = emailUs().getAttribute('href') ?? ''
    expect(href).toContain('subject=Inquiry%20from%20Acme%20Roofing')
    expect(href).toContain(
      encodeURIComponent('What feels slow or manual:\nQuotes live in email'),
    )
    expect(href).toContain(
      encodeURIComponent('Tools we use today:\nQuickBooks'),
    )
    expect(href).toContain(encodeURIComponent('Best way to reach me:\nPhone'))
  })

  it('renders no form: nothing is posted, the note leaves by mail', () => {
    const { container } = renderPage()
    expect(container.querySelector('form')).toBeNull()
  })

  it('copies the formatted note and confirms it politely', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    renderPage()
    await user.type(screen.getByLabelText('Your company'), 'Acme')
    await user.click(screen.getByRole('button', { name: 'Copy note' }))

    expect(writeText).toHaveBeenCalledWith(
      `To: ${siteConfig.contact.email}\nSubject: Inquiry from Acme\n\n` +
        'What feels slow or manual:\n\nTools we use today:\n\nBest way to reach me:',
    )
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
    const status = screen.getByTestId('note-copy-status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Note copied')

    // Editing again resets the button.
    await user.type(screen.getByLabelText('Tools we use today:'), 'X')
    expect(
      screen.getByRole('button', { name: 'Copy note' }),
    ).toBeInTheDocument()
  })

  it('says how to send it when the clipboard is unavailable', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () => Promise.reject(new Error('denied')),
      },
      configurable: true,
    })
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Copy note' }))
    expect(screen.getByTestId('note-copy-status')).toHaveTextContent(
      `Copying is blocked in this browser. Use Email us, or write to ${siteConfig.contact.email}`,
    )
  })
})

describe('async note composer: one draft, no stale confirmations', () => {
  it('sends the same answers from the booking card fallback', async () => {
    siteConfig.contact.booking.handle = undefined
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByLabelText('Your company'), 'Acme')
    const fallback = within(screen.getByTestId('booking-fallback')).getByRole(
      'link',
      { name: 'Email us' },
    )
    expect(fallback.getAttribute('href')).toContain(
      'subject=Inquiry%20from%20Acme',
    )
  })

  it('does not confirm a copy the visitor has since edited', async () => {
    const user = userEvent.setup()
    let resolve = () => {}
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () =>
          new Promise<void>((r) => {
            resolve = r
          }),
      },
      configurable: true,
    })
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Copy note' }))
    await user.type(screen.getByLabelText('Your company'), 'Acme')
    resolve()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Copy note' }),
      ).toBeInTheDocument(),
    )
    expect(screen.getByTestId('note-copy-status')).toBeEmptyDOMElement()
  })
})

describe('async note composer: late clipboard failures', () => {
  it('ignores a failure for a note the visitor has since edited', async () => {
    const user = userEvent.setup()
    let reject = () => {}
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () =>
          new Promise<void>((_, r) => {
            reject = () => r(new Error('denied'))
          }),
      },
      configurable: true,
    })
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Copy note' }))
    await user.type(screen.getByLabelText('Your company'), 'Acme')
    reject()
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.getByTestId('note-copy-status')).toBeEmptyDOMElement()
  })
})

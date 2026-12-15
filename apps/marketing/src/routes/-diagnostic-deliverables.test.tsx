import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import {
  Route,
  diagnosticDeliverableDetails,
  diagnosticDeliverables,
} from './diagnostic'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({ to, children }: { to: string; children: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
}))

const Page = Route.options.component as () => React.JSX.Element

describe('"You leave with" deliverables', () => {
  it('explains every deliverable in one sentence', () => {
    for (const label of diagnosticDeliverables) {
      expect(diagnosticDeliverableDetails[label]).toMatch(/^[A-Z].+\.$/)
    }
  })

  it('renders collapsed disclosure buttons that open one at a time', async () => {
    const user = userEvent.setup()
    render(<Page />)
    const buttons = diagnosticDeliverables.map((label) =>
      screen.getByRole('button', { name: new RegExp(label) }),
    )
    for (const [i, button] of buttons.entries()) {
      expect(button).toHaveAttribute('aria-expanded', 'false')
      const panel = document.getElementById(
        button.getAttribute('aria-controls') ?? '',
      )
      expect(panel).not.toBeVisible()
      expect(panel).toHaveTextContent(
        diagnosticDeliverableDetails[diagnosticDeliverables[i]],
      )
    }

    await user.click(buttons[0])
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByText(diagnosticDeliverableDetails['Workflow map']),
    ).toBeVisible()

    await user.click(buttons[3])
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false')
    expect(buttons[3]).toHaveAttribute('aria-expanded', 'true')

    await user.click(buttons[3])
    expect(buttons[3]).toHaveAttribute('aria-expanded', 'false')
  })
})

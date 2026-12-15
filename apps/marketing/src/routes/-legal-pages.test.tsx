import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Route as DocRoute } from './legal/$docId'
import { Route as IndexRoute } from './legal/index'
import { legalDocs } from '@/data/legalDocs'

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual('@tanstack/react-router')),
  Link: ({
    to,
    params,
    hash,
    children,
    className,
  }: {
    to: string
    params?: { docId?: string }
    hash?: string
    children: unknown
    className?: string
  }) => (
    <a
      href={
        to.replace('$docId', params?.docId ?? '') + (hash ? `#${hash}` : '')
      }
      className={className}
    >
      {children as never}
    </a>
  ),
}))

const Index = IndexRoute.options.component as () => React.JSX.Element
const Doc = DocRoute.options.component as () => React.JSX.Element

function renderDoc(id: 'msa' | 'sow' | 'sha') {
  vi.spyOn(DocRoute, 'useLoaderData').mockReturnValue(legalDocs[id] as never)
  vi.spyOn(DocRoute, 'useParams').mockReturnValue({ docId: id } as never)
  return render(<Doc />)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('/legal', () => {
  it('opens at the same top padding as /process, not 192px down', () => {
    const { container } = render(<Index />)
    const hero = container.querySelector('h1')?.closest('div.relative')
    expect(hero).toHaveClass('pt-10', 'min-[768px]:pt-[112px]')
    expect(hero?.className).not.toMatch(/pt-48|pt-28/)
  })

  it('lists every document and ends with a route to a person', () => {
    render(<Index />)
    for (const doc of Object.values(legalDocs)) {
      expect(
        screen.getByRole('heading', { name: doc.title }).closest('a'),
      ).toHaveAttribute('href', `/legal/${doc.id}`)
    }
    // Every document is already listed, so no sibling strip here.
    expect(
      screen.queryByRole('navigation', { name: 'Other legal documents' }),
    ).toBeNull()
    const cta = screen.getByRole('link', { name: /Start a conversation/ })
    expect(cta).toHaveAttribute('href', '/inquire')
  })
})

describe('/legal/$docId', () => {
  it.each(['msa', 'sow', 'sha'] as const)(
    '%s has a breadcrumb back to /legal and names itself as the page',
    (id) => {
      renderDoc(id)
      const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' })
      expect(
        within(crumbs).getByRole('link', { name: 'Legal' }),
      ).toHaveAttribute('href', '/legal')
      const current = within(crumbs).getByText(legalDocs[id].title)
      expect(current).toHaveAttribute('aria-current', 'page')
    },
  )

  it.each(['msa', 'sow', 'sha'] as const)(
    '%s links to the other two documents, not itself',
    (id) => {
      renderDoc(id)
      const siblings = screen.getByRole('navigation', {
        name: 'Other legal documents',
      })
      const hrefs = within(siblings)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
      expect(hrefs).toEqual(
        Object.values(legalDocs)
          .filter((d) => d.id !== id)
          .map((d) => `/legal/${d.id}`),
      )
    },
  )

  it('opens at the /process top padding and ends with the questions band', () => {
    const { container } = renderDoc('msa')
    const header = container.querySelector('h1')?.closest('section')
    expect(header).toHaveClass('pt-10', 'min-[768px]:pt-[112px]')
    expect(
      screen.getByRole('heading', { name: 'Questions about these terms?' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: /Start a conversation/ }),
    ).toHaveAttribute('href', '/inquire')
  })
})

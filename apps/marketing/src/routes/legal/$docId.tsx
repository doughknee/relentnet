import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { legalDocs } from '../../data/legalDocs'
import { legalHtml } from '../../data/legalHtml'
import { LegalFooter } from '@/components/LegalFooter'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/legal/$docId')({
  loader: ({ params }) => {
    const doc = legalDocs[params.docId]
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!doc) {
      throw notFound()
    }
    return doc
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    return seo({
      title: `${loaderData.title} | RelentNet`,
      description: loaderData.description,
      path: `/legal/${loaderData.id}`,
    })
  },
  component: LegalDoc,
})

function LegalDoc() {
  const doc = Route.useLoaderData()
  const { docId } = Route.useParams()

  const html = legalHtml[docId] as string | undefined

  if (!html) {
    return <div className="text-ink">Document content not found</div>
  }

  return (
    <div className="min-h-screen">
      {/* HEADER */}
      <section className="pt-10 min-[768px]:pt-[112px] pb-10 px-6 md:px-20 relative z-10">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center gap-x-2 font-mono text-[11px] tracking-[0.2em] uppercase text-ink-muted">
              <li>
                <Link
                  to="/legal"
                  className="inline-flex min-h-[44px] items-center hover:text-gold-text transition-colors"
                >
                  Legal
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink-em">
                {doc.title}
              </li>
            </ol>
          </nav>
          <h1 className="font-serif text-4xl md:text-6xl leading-[1.1] animate-fade-in-up opacity-0 mb-6">
            {doc.title}
          </h1>
          <p
            className="text-ink-sub font-light text-sm animate-fade-in-up opacity-0 border-t border-line pt-6 inline-block"
            style={{ animationDelay: '200ms' }}
          >
            Last Updated: <span className="text-ink-em">{doc.lastUpdated}</span>
          </p>
        </div>
      </section>

      {/* CONTENT */}
      <section className="pb-24 px-6 md:px-20 relative z-10 flex flex-col gap-16">
        <div className="max-w-4xl w-full mx-auto animate-fade-in-up opacity-0 delay-200">
          <div
            className="legal-prose"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
        <LegalFooter current={doc.id} />
      </section>
    </div>
  )
}

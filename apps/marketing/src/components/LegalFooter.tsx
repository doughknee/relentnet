import { Link } from '@tanstack/react-router'

import type { LegalDoc } from '@/data/legalDocs'
import { CtaLink } from '@/components/CtaLink'
import { legalDocs } from '@/data/legalDocs'

interface LegalFooterProps {
  /** The document on screen. Its siblings are listed; on /legal, where every
   *  document is already listed, leave it unset for the questions band only. */
  current?: LegalDoc['id']
}

/** The other legal documents, then a route to a person for questions. */
export function LegalFooter({ current }: LegalFooterProps) {
  const siblings = current
    ? Object.values(legalDocs).filter((doc) => doc.id !== current)
    : []
  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-10">
      {siblings.length > 0 && (
        <nav
          aria-label="Other legal documents"
          className="border-t border-line"
        >
          <p className="pt-6 pb-2 font-mono text-[11px] tracking-[0.26em] uppercase text-ink-muted">
            Other documents
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {siblings.map((doc) => (
              <li key={doc.id} className="flex">
                <Link
                  to="/legal/$docId"
                  params={{ docId: doc.id }}
                  className="group flex-1 flex min-h-[44px] items-center justify-between gap-4 border border-line bg-card px-5 py-4 transition-colors duration-300 hover:border-gold"
                >
                  <span className="font-serif text-lg leading-6 text-ink-em transition-colors group-hover:text-gold-text">
                    {doc.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-ink-muted group-hover:text-gold-text"
                  >
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <section
        aria-labelledby="legal-questions"
        className="border border-line bg-gold-tint px-6 py-7 md:px-8 flex flex-col md:flex-row md:items-center justify-between gap-5"
      >
        <div className="flex flex-col gap-1.5">
          <h2
            id="legal-questions"
            className="font-serif text-2xl leading-8 text-ink-em"
          >
            Questions about these terms?
          </h2>
          <p className="text-base leading-6 text-ink-sub">
            Ask before you sign. The people who wrote them will answer.
          </p>
        </div>
        <CtaLink ctaLocation="legal" to="/inquire" variant="outline" arrow>
          Start a conversation
        </CtaLink>
      </section>
    </div>
  )
}

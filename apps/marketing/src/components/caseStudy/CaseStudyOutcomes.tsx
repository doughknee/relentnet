import { label } from './label'
import type { CaseStudyMetric } from '@/data/caseStudies'
import { Reveal } from '@/components/Reveal'

interface CaseStudyOutcomesProps {
  metrics: ReadonlyArray<CaseStudyMetric>
}

/**
 * "What changed" band: one row per metric on phones. A delta metric reads as
 * "Before: <from>" over a large <to>; a flat metric shows its value.
 */
export function CaseStudyOutcomes({ metrics }: CaseStudyOutcomesProps) {
  return (
    <section
      id="outcomes"
      aria-labelledby="outcomes-heading"
      className="relative z-10 px-6 md:px-12 scroll-mt-24 pt-6 pb-8 md:pt-10 md:pb-16 border-t border-line-faint"
    >
      <div className="max-w-7xl mx-auto">
        <h2
          id="outcomes-heading"
          className={`mb-2 md:mb-5 text-ink-muted ${label}`}
        >
          What changed
        </h2>
        <Reveal className="grid grid-cols-1 lg:grid-cols-3 lg:gap-6">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="min-w-0 flex flex-col gap-2 lg:gap-3.5 border-t border-line py-5 lg:py-7"
            >
              <h3 className={`text-gold-text ${label}`}>{metric.label}</h3>
              {metric.from && metric.to ? (
                <p className="text-[15px] leading-6 text-ink-muted">
                  <span className="text-ink-sub">Before:</span> {metric.from}
                </p>
              ) : null}
              <p className="font-serif text-ink-em text-[30px] leading-9 md:text-[34px] md:leading-10">
                {metric.from && metric.to ? metric.to : metric.value}
              </p>
              {metric.context ? (
                <p className="text-[15px] leading-6 text-ink-sub">
                  {metric.context}
                </p>
              ) : null}
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

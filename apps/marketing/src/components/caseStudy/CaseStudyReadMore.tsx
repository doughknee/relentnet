import { Link } from '@tanstack/react-router'

import { label } from './label'
import { Reveal } from '@/components/Reveal'
import { getCaseStudyBySlug } from '@/data/caseStudies'
import { studies } from '@/data/clientStories'

interface CaseStudyReadMoreProps {
  currentSlug: string
}

/**
 * "More client work": 2-up tile band. Surfaces the case studies
 * immediately before and after the current one (wrapping around the list).
 */
export function CaseStudyReadMore({ currentSlug }: CaseStudyReadMoreProps) {
  const idx = studies.findIndex((s) => s.slug === currentSlug)
  if (idx === -1) return null

  const prev = studies[(idx - 1 + studies.length) % studies.length]
  const next = studies[(idx + 1) % studies.length]
  const tiles = [next, prev].filter(
    (tile, i) =>
      tile.slug !== currentSlug && (i === 0 || tile.slug !== next.slug),
  )
  if (!tiles.length) return null

  return (
    <section className="relative z-10 px-6 md:px-12 pt-12 pb-14 md:pt-20 md:pb-24 border-t border-line-faint">
      <div className="max-w-7xl mx-auto">
        <Reveal>
          <h2 className={`mb-5 md:mb-8 text-gold-text ${label}`}>
            More client work
          </h2>
        </Reveal>
        <Reveal
          delay={100}
          className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6"
        >
          {tiles.map((tile, i) => {
            const stat = getCaseStudyBySlug(tile.slug)?.featuredStat
            return (
              <Link
                key={tile.slug}
                to="/clients/$slug"
                params={{ slug: tile.slug }}
                className="group flex h-full flex-col border border-line-faint bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <img
                  src={tile.image}
                  width={1600}
                  height={tile.imageHeight}
                  alt=""
                  className="aspect-video w-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                  loading="lazy"
                />
                <div className="flex flex-1 flex-col gap-3 px-5 pt-5 pb-6 md:px-8 md:pt-7 md:pb-8">
                  <p className={`text-ink-muted ${label}`}>{tile.industry}</p>
                  <h3 className="font-serif text-[26px] leading-[30px] text-ink-em">
                    {tile.name}
                  </h3>
                  <p className="text-[15px] leading-6 text-ink-sub">
                    {stat
                      ? stat.joinsValue
                        ? `${stat.value} ${stat.description}`
                        : stat.description
                      : tile.headline}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-2 text-sm font-medium uppercase tracking-[0.1em] text-gold-text group-hover:gap-3 transition-all duration-300">
                    {i === 0 ? 'Next story →' : '← Previous story'}
                  </span>
                </div>
              </Link>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}

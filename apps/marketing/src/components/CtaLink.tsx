import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

import type { ReactNode } from 'react'
import { bookingEvent, ctaEvent, outboundEvent } from '@/lib/umami'

const base =
  'chromatic-hover min-h-[44px] items-center gap-3 py-[17px] text-xs uppercase tracking-[0.15em] transition-all duration-300'

/**
 * Inline sizes to its own label and never wraps, which is right when the
 * button sits in open space. Block fills its container and is allowed to wrap,
 * for a button in a card or column whose width it does not control: at that
 * point nowrap does not keep the label on one line, it just pushes it through
 * the padding and out the side.
 */
const layouts = {
  inline:
    'inline-flex max-w-full px-[30px] whitespace-nowrap max-[359px]:px-5 max-[359px]:text-center max-[359px]:whitespace-normal',
  block: 'flex w-full justify-center text-center px-5',
} as const

const variants = {
  gold: 'bg-gold border border-gold text-gold-ink font-medium hover:bg-transparent hover:text-gold-text',
  outline: 'border border-line text-ink hover:border-gold hover:text-gold-text',
} as const

type CtaLinkProps = {
  variant?: keyof typeof variants
  arrow?: boolean
  /** Fill the container and wrap, rather than sizing to the label. */
  block?: boolean
  /** Open an `href` in a new tab. */
  external?: boolean
  /** Only static marketing copy is used as a CTA label. */
  ctaLocation?: string
  bookingLocation?: string
  children: ReactNode
} &
  /** An in-app route, through the router. */
  (| { to: string; hash?: string; href?: never }
    /** Anything the router cannot own: tel:, mailto:, another origin. */
    | { href: string; to?: never; hash?: never }
  )

function linkEvent({
  href,
  external,
  bookingLocation,
  ctaLocation,
  children,
}: CtaLinkProps) {
  if (href?.startsWith('mailto:')) return outboundEvent('email')
  if (href?.startsWith('tel:')) return outboundEvent('phone')
  if (external) return outboundEvent('external')
  if (bookingLocation) return bookingEvent(bookingLocation)
  if (ctaLocation && typeof children === 'string')
    return ctaEvent(children, ctaLocation)
}

/**
 * The v4 pill-less CTA pair: solid gold (optionally with arrow) or outline.
 *
 * `uppercase` is a CSS transform, so the DOM text is untouched and an address
 * passed as the label still reaches the clipboard and the accessible name in
 * the case it was written.
 */
export function CtaLink(props: CtaLinkProps) {
  const event = linkEvent(props)
  const {
    to,
    hash,
    href,
    variant = 'gold',
    arrow = false,
    block = false,
    external = false,
    children,
  } = props
  const className = `${base} ${layouts[block ? 'block' : 'inline']} ${
    variants[variant]
  }`
  const content = (
    <>
      {children}
      {arrow && (
        <ArrowRight
          size={15}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0"
        />
      )}
    </>
  )

  return href ? (
    <a
      {...event}
      href={href}
      className={className}
      {...(external && { target: '_blank', rel: 'noopener' })}
    >
      {content}
    </a>
  ) : (
    <Link {...event} to={to as string} hash={hash} className={className}>
      {content}
    </Link>
  )
}

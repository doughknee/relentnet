import type { ReactNode } from 'react'
import { useReveal } from '@/hooks/useReveal'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Animation delay (ms) applied once the element scrolls into view. */
  delay?: number
  /** In-view threshold (portion of the element that must be visible). */
  threshold?: number
}

// The server and the first paint always have readable content. Intersection
// only adds movement, so a missed callback cannot hide a deep link.
export function Reveal({
  children,
  className = '',
  delay = 0,
  threshold = 0,
}: RevealProps) {
  const { ref, isRevealed } = useReveal(threshold)
  return (
    <div
      ref={ref}
      className={className}
      data-reveal={isRevealed || undefined}
      style={isRevealed ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}

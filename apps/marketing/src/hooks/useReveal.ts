import { useEffect, useRef, useState } from 'react'

export function useReveal(threshold = 0) {
  const ref = useRef<HTMLDivElement>(null)
  const [isRevealed, setIsRevealed] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (
      !el ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    // Already visible on mount (including scroll restoration): no entrance.
    if (el.getBoundingClientRect().top < window.innerHeight) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect()
          // Decide once. Toggling the animation selector on blur replays it.
          if (!el.closest(':target') && !el.matches(':focus-within')) {
            setIsRevealed(true)
          }
        }
      },
      { threshold, rootMargin: '0px 0px 120px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])

  return { ref, isRevealed }
}

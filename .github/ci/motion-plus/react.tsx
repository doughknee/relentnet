// Preserve the rendered text and accessibility attributes without animation.
import type { Transition } from 'motion/react'

interface NumberProps {
  children: number
  className?: string
  locales: string
  format: Intl.NumberFormatOptions
  transition: Transition
}

export function AnimateNumber({
  children,
  className,
  locales,
  format,
}: NumberProps) {
  return (
    <span className={className}>
      {new Intl.NumberFormat(locales, format).format(children)}
    </span>
  )
}

interface ScrambleProps {
  children: string
  as: 'span'
  'aria-hidden': 'true'
  className: string
  active: boolean
  duration: (index: number, total: number) => number
  chars: string
}

export function ScrambleText(props: ScrambleProps) {
  return (
    <span aria-hidden={props['aria-hidden']} className={props.className}>
      {props.children}
    </span>
  )
}

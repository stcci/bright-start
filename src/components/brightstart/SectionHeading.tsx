import { useEffect, useRef } from 'react'

export interface SectionHeadingProps {
  /** Small uppercase kicker label displayed on the left or right column. */
  kicker: string
  /** First monumental display line (left-aligned). */
  firstLine: string
  /** Second monumental display line (staggered right). */
  secondLine: string
  /** Optional supporting summary copy displayed alongside the heading. */
  description?: string
  /** Light or dark section theme. */
  theme?: 'light' | 'dark'
  /** Place the kicker column on the left (default) or right of the split headline. */
  kickerPosition?: 'left' | 'right'
  /** Optional custom color classes for dynamic section palettes. */
  firstLineClassName?: string
  secondLineClassName?: string
  kickerClassName?: string
  dotClassName?: string
  /** Slightly tighter typography scale for narrower section containers. */
  compact?: boolean
  className?: string
}

export function SectionHeading({
  kicker,
  firstLine,
  secondLine,
  description,
  theme = 'light',
  kickerPosition = 'left',
  firstLineClassName,
  secondLineClassName,
  kickerClassName,
  dotClassName,
  compact = false,
  className = '',
}: SectionHeadingProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const leftWordRef = useRef<HTMLSpanElement>(null)
  const rightWordRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    let rafId = 0

    const updateDrift = () => {
      rafId = 0
      const el = containerRef.current
      if (!el) return

      const rect = el.getBoundingClientRect()
      const vh = document.documentElement.clientHeight || window.innerHeight || 800

      if (rect.top < vh && rect.bottom > 0) {
        const progress = (vh - rect.top) / (vh + rect.height) - 0.5
        const shift = progress * 24

        if (leftWordRef.current) {
          leftWordRef.current.style.transform = `translate3d(${-shift}px, 0, 0)`
        }
        if (rightWordRef.current) {
          rightWordRef.current.style.transform = `translate3d(${shift}px, 0, 0)`
        }
      }
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateDrift)
      }
    }

    updateDrift()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const isDark = theme === 'dark'
  const isRightKicker = kickerPosition === 'right'
  const sizeClasses = compact
    ? 'text-[38px] sm:text-[54px] lg:text-[66px]'
    : 'text-[42px] sm:text-[62px] lg:text-[78px] xl:text-[86px]'
  const indentClasses = compact
    ? 'pl-8 sm:pl-20 lg:pl-28'
    : 'pl-8 sm:pl-24 lg:pl-36 xl:pl-44'

  const kickerBlock = (
    <div
      className={`lg:col-span-3 ${
        isRightKicker ? 'flex flex-col lg:items-end lg:justify-end lg:self-end lg:pb-2 lg:text-right' : 'lg:pt-2.5'
      }`}
    >
      <div className={`flex items-start gap-2.5 ${isRightKicker ? 'lg:flex-row-reverse' : ''}`}>
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClassName ?? 'bg-[#f08a18]'}`}
        />
        <p
          className={`max-w-[240px] text-[13px] leading-[1.55] font-bold tracking-[0.14em] uppercase sm:text-[13.5px] ${
            kickerClassName ?? (isDark ? 'text-[#94a3b8]' : 'text-[#64748b]')
          }`}
        >
          {kicker}
        </p>
      </div>
      {description && (
        <p
          className={`mt-4 max-w-[300px] text-[15.5px] leading-[1.68] sm:text-[16.5px] ${
            isDark ? 'text-[#cbd5e1]' : 'text-[#64748b]'
          }`}
        >
          {description}
        </p>
      )}
    </div>
  )

  const headlineBlock = (
    <div className="overflow-hidden lg:col-span-9">
      <h2 className="font-heading font-light leading-[0.94] tracking-[-0.03em] uppercase">
        <span
          ref={leftWordRef}
          className={`section-split-word block ${sizeClasses} ${
            firstLineClassName ?? (isDark ? 'text-white' : 'text-[#17243a]')
          }`}
        >
          {firstLine}
        </span>
        <span
          ref={rightWordRef}
          className={`section-split-word mt-1 block ${sizeClasses} ${indentClasses} ${
            secondLineClassName ?? (isDark ? 'text-[#f9a21a]' : 'text-[#f08a18]')
          }`}
        >
          {secondLine}
        </span>
      </h2>
    </div>
  )

  return (
    <div
      ref={containerRef}
      className={`grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8 ${className}`}
    >
      {isRightKicker ? (
        <>
          {headlineBlock}
          {kickerBlock}
        </>
      ) : (
        <>
          {kickerBlock}
          {headlineBlock}
        </>
      )}
    </div>
  )
}

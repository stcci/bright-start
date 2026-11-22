import { useEffect, useRef, useState, type ReactNode } from 'react'

interface ScrollRevealProps {
  children: ReactNode
  className?: string
  /** Stagger delay in milliseconds once the element enters the viewport. */
  delayMs?: number
  /** Vertical starting offset in pixels before settling into place. */
  distance?: number
  /** Adds a subtle 0.975 -> 1 scale settle ideal for cards and imagery. */
  scale?: boolean
  /** IntersectionObserver threshold (0 to 1). */
  threshold?: number
}

export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  distance = 28,
  scale = false,
  threshold = 0.12,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return true
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  })

  useEffect(() => {
    if (isVisible) return
    const node = ref.current
    if (!node) return

    if (typeof IntersectionObserver === 'undefined') {
      const rafId = window.requestAnimationFrame(() => setIsVisible(true))
      return () => window.cancelAnimationFrame(rafId)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -48px 0px',
      }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [isVisible, threshold])

  const hiddenTransform = scale
    ? `translate3d(0, ${distance}px, 0) scale(0.975)`
    : `translate3d(0, ${distance}px, 0)`

  return (
    <div
      ref={ref}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translate3d(0, 0, 0) scale(1)' : hiddenTransform,
        transition: `opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 720ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        willChange: isVisible ? 'auto' : 'opacity, transform',
      }}
      className={className}
    >
      {children}
    </div>
  )
}

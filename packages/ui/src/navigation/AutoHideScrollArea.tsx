import { useCallback, useEffect, useRef, type ReactNode, type UIEvent } from 'react'

export interface AutoHideScrollAreaProps {
  /** Semantic container tag for the scrollable region. */
  as?: 'div' | 'nav'
  /** Accessible label passed directly to the scrollable element. */
  ariaLabel?: string
  /** Classes applied to the scrollable inner container (e.g. padding and vertical spacing). */
  className?: string
  /** Classes applied to the outer relative wrapper. */
  wrapperClassName?: string
  /** Idle delay in milliseconds before the scrollbar thumb fades out (default: 1000). */
  hideDelayMs?: number
  /** Marks the scrollable element with `data-sidebar-scroll=""` for isolated wheel handling. */
  dataSidebarScroll?: boolean
  /** Optional scroll callback invoked alongside thumb updates. */
  onScroll?: (event: UIEvent<HTMLElement>) => void
  children: ReactNode
}

const TRACK_PADDING_PX = 6
const MIN_THUMB_HEIGHT_PX = 28

/**
 * Scroll container that suppresses the permanent OS/browser scrollbar and overlays a
 * sleek BrightStart-branded pill indicator only while scrolling, fading out after idle.
 */
export function AutoHideScrollArea({
  as = 'div',
  ariaLabel,
  className = '',
  wrapperClassName = '',
  hideDelayMs = 1000,
  dataSidebarScroll = false,
  onScroll,
  children,
}: AutoHideScrollAreaProps) {
  const scrollRef = useRef<HTMLElement | null>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const hideTimerRef = useRef<number | null>(null)

  const setScrollEl = useCallback((el: HTMLElement | null) => {
    scrollRef.current = el
  }, [])

  const revealScrollbar = useCallback(() => {
    const scroller = scrollRef.current
    const thumb = thumbRef.current
    if (!scroller || !thumb) return

    const { scrollTop, scrollHeight, clientHeight } = scroller
    const maxScroll = scrollHeight - clientHeight

    if (maxScroll <= 1 || clientHeight <= 0) {
      thumb.style.opacity = '0'
      return
    }

    const trackHeight = Math.max(0, clientHeight - TRACK_PADDING_PX * 2)
    const thumbHeight = Math.max(
      MIN_THUMB_HEIGHT_PX,
      Math.round((clientHeight / scrollHeight) * trackHeight),
    )
    const maxTravel = Math.max(0, trackHeight - thumbHeight)
    const thumbTop =
      TRACK_PADDING_PX + (maxScroll > 0 ? (scrollTop / maxScroll) * maxTravel : 0)

    thumb.style.height = `${thumbHeight}px`
    thumb.style.transform = `translate3d(0, ${thumbTop}px, 0)`
    thumb.style.transitionDuration = '140ms'
    thumb.style.opacity = '1'

    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
    }

    hideTimerRef.current = window.setTimeout(() => {
      if (thumbRef.current) {
        thumbRef.current.style.transitionDuration = '360ms'
        thumbRef.current.style.opacity = '0'
      }
      hideTimerRef.current = null
    }, hideDelayMs)
  }, [hideDelayMs])

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      const thumb = thumbRef.current
      if (!thumb) return
      if (scroller.scrollHeight - scroller.clientHeight <= 1) {
        thumb.style.opacity = '0'
      } else if (thumb.style.opacity === '1') {
        revealScrollbar()
      }
    })

    observer.observe(scroller)
    return () => observer.disconnect()
  }, [revealScrollbar])

  const Tag = as

  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${wrapperClassName}`}>
      <Tag
        ref={setScrollEl}
        data-sidebar-scroll={dataSidebarScroll ? '' : undefined}
        aria-label={ariaLabel}
        onScroll={(e) => {
          revealScrollbar()
          onScroll?.(e)
        }}
        onWheel={revealScrollbar}
        onTouchMove={revealScrollbar}
        className={`bs-scrollbar-hidden overscroll-contain min-h-0 flex-1 overflow-y-auto ${className}`}
      >
        {children}
      </Tag>

      <div
        ref={thumbRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          background:
            'linear-gradient(180deg, rgba(40, 69, 139, 0.5) 0%, rgba(240, 138, 24, 0.58) 100%)',
          transitionProperty: 'opacity',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transitionDuration: '360ms',
        }}
        className="pointer-events-none absolute top-0 right-[3px] z-10 w-[4px] rounded-full will-change-[transform,opacity]"
      />
    </div>
  )
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Download,
  Heart,
  MapPin,
  Maximize2,
  MoreHorizontal,
  Play,
  Share2,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import type { GalleryPhotoItem } from '@/apps/gallery/galleryData'

interface FluidMasonryGridProps {
  items: GalleryPhotoItem[]
  savedIds: Set<string>
  copiedId: string | null
  selectedDistrictKey: string
  onOpenItem: (index: number) => void
  onToggleSave: (id: string) => void
  onShareItem: (e: React.MouseEvent, id: string) => void
  onSelectDistrict: (districtKey: string) => void
}

interface MenuPlacement {
  vertical: 'down' | 'up'
  offsetLeft: number
  width: number
  originHorizontal: 'left' | 'right'
}

interface ActiveMenuState {
  id: string
  closing: boolean
  placement: MenuPlacement
}

// Varied natural height/width ratios for a balanced visual masonry rhythm
const ASPECT_SPECS = [
  { ratio: 1.18, className: 'aspect-[4/4.7]' },
  { ratio: 0.72, className: 'aspect-[16/11.5]' },
  { ratio: 1.24, className: 'aspect-[4/5]' },
  { ratio: 0.68, className: 'aspect-[16/10.8]' },
  { ratio: 1.06, className: 'aspect-[4/4.25]' },
  { ratio: 0.8, className: 'aspect-[4/3.2]' },
] as const

const TARGET_COLUMN_WIDTH = 264
const COMPACT_BREAKPOINT = 600
const COMPACT_COLUMN_GAP = 12
const DESKTOP_COLUMN_GAP = 18
const ESTIMATED_MENU_HEIGHT = 336
const MENU_WIDTH = 296
const TOP_CLEARANCE = 96
const EDGE_MARGIN = 12
const CLOSE_DURATION_MS = 145

function computeMenuPlacement(
  triggerEl: HTMLElement,
  menuHeight = ESTIMATED_MENU_HEIGHT
): MenuPlacement {
  const rect = triggerEl.getBoundingClientRect()
  const vh = window.visualViewport?.height ?? window.innerHeight
  const vw = window.visualViewport?.width ?? window.innerWidth

  const spaceBelow = vh - rect.bottom - EDGE_MARGIN
  const spaceAbove = rect.top - TOP_CLEARANCE
  const vertical: 'down' | 'up' =
    spaceBelow < menuHeight && spaceAbove > spaceBelow ? 'up' : 'down'

  // Clamp width and horizontal coordinates so the popover never clips off left/right edges
  const width = Math.min(MENU_WIDTH, Math.max(220, Math.floor(vw - EDGE_MARGIN * 2)))
  const idealLeft = rect.right - width
  const clampedLeft = Math.max(EDGE_MARGIN, Math.min(idealLeft, vw - EDGE_MARGIN - width))
  const offsetLeft = Math.round(clampedLeft - rect.left)
  const originHorizontal: 'left' | 'right' = offsetLeft < -width * 0.4 ? 'right' : 'left'

  return { vertical, offsetLeft, width, originHorizontal }
}

function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const el = e.currentTarget
  if (!el.dataset.fallbackApplied) {
    el.dataset.fallbackApplied = 'true'
    el.src = '/teach.png'
  }
}

export function FluidMasonryGrid({
  items,
  savedIds,
  copiedId,
  selectedDistrictKey,
  onOpenItem,
  onToggleSave,
  onShareItem,
  onSelectDistrict,
}: FluidMasonryGridProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const openMenuElRef = useRef<HTMLDivElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)

  const [containerWidth, setContainerWidth] = useState(1120)
  const [activeMenu, setActiveMenu] = useState<ActiveMenuState | null>(null)

  const dismissMenu = useCallback((immediate = false) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (immediate || prefersReduced) {
      setActiveMenu(null)
      return
    }

    setActiveMenu((prev) => (prev && !prev.closing ? { ...prev, closing: true } : prev))
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMenu(null)
      closeTimerRef.current = null
    }, CLOSE_DURATION_MS)
  }, [])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  // Dynamically observe exact rendered width so zooming in/out or resizing
  // smoothly adds or collapses masonry columns to fill the canvas cleanly.
  useEffect(() => {
    const node = containerRef.current
    if (!node) return

    const updateWidth = () => {
      const next = Math.round(node.getBoundingClientRect().width)
      if (next > 0) {
        setContainerWidth((prev) => (prev === next ? prev : next))
      }
    }

    updateWidth()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.round(entry.contentRect.width)
          if (w > 0) {
            setContainerWidth((prev) => (prev === w ? prev : w))
          }
        }
      })
      observer.observe(node)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', updateWidth, { passive: true })
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  // Refine menu placement using real rendered height right after mount
  useLayoutEffect(() => {
    if (!activeMenu || activeMenu.closing) return
    const triggerEl = triggerRefs.current.get(activeMenu.id)
    const menuEl = openMenuElRef.current
    if (!triggerEl || !menuEl) return

    const measuredHeight = menuEl.getBoundingClientRect().height || ESTIMATED_MENU_HEIGHT
    const nextPlacement = computeMenuPlacement(triggerEl, measuredHeight)

    if (
      nextPlacement.vertical !== activeMenu.placement.vertical ||
      nextPlacement.offsetLeft !== activeMenu.placement.offsetLeft ||
      nextPlacement.width !== activeMenu.placement.width
    ) {
      setActiveMenu((prev) =>
        prev && prev.id === activeMenu.id ? { ...prev, placement: nextPlacement } : prev
      )
    }
  }, [activeMenu])

  // Keep open popover viewport-aware while scrolling/resizing & dismiss on outside click / Escape
  useEffect(() => {
    if (!activeMenu || activeMenu.closing) return
    const currentId = activeMenu.id
    let rafId: number | null = null

    function updatePositionOnViewportChange() {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        const triggerEl = triggerRefs.current.get(currentId)
        if (!triggerEl) return
        const measuredHeight =
          openMenuElRef.current?.getBoundingClientRect().height || ESTIMATED_MENU_HEIGHT
        const nextPlacement = computeMenuPlacement(triggerEl, measuredHeight)
        setActiveMenu((prev) => {
          if (!prev || prev.id !== currentId || prev.closing) return prev
          if (
            prev.placement.vertical === nextPlacement.vertical &&
            prev.placement.offsetLeft === nextPlacement.offsetLeft &&
            prev.placement.width === nextPlacement.width
          ) {
            return prev
          }
          return { ...prev, placement: nextPlacement }
        })
      })
    }

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null
      if (!target?.closest('[data-card-menu-root]')) {
        dismissMenu()
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        dismissMenu()
        triggerRefs.current.get(currentId)?.focus()
      }
    }

    window.addEventListener('scroll', updatePositionOnViewportChange, { passive: true })
    window.addEventListener('resize', updatePositionOnViewportChange, { passive: true })
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', updatePositionOnViewportChange)
      window.removeEventListener('resize', updatePositionOnViewportChange)
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeMenu, dismissMenu])

  function handleToggleMenu(e: React.MouseEvent<HTMLButtonElement>, itemId: string) {
    e.stopPropagation()

    if (activeMenu && activeMenu.id === itemId && !activeMenu.closing) {
      dismissMenu()
      return
    }

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }

    const placement = computeMenuPlacement(e.currentTarget)
    setActiveMenu({ id: itemId, closing: false, placement })
  }

  const isCompact = containerWidth < COMPACT_BREAKPOINT
  const columnGap = isCompact ? COMPACT_COLUMN_GAP : DESKTOP_COLUMN_GAP

  // Compute exact column count from live container width:
  // - Keeps a clean 2-column masonry feed on mobile / narrow windows (>= 250px alongside the icon rail)
  // - Smoothly scales up to 3, 4, 5, 6+ columns on wider screens or zoom-out
  const columnCount = useMemo(() => {
    if (items.length <= 1) return 1
    if (containerWidth < COMPACT_BREAKPOINT) {
      return containerWidth >= 250 ? 2 : 1
    }
    const fitCount = Math.max(
      2,
      Math.floor((containerWidth + DESKTOP_COLUMN_GAP) / (TARGET_COLUMN_WIDTH + DESKTOP_COLUMN_GAP))
    )
    return Math.max(1, Math.min(fitCount, items.length))
  }, [containerWidth, items.length])

  // Shortest-column-first packing for balanced column heights at every zoom level
  const columns = useMemo(() => {
    const cols: { item: GalleryPhotoItem; originalIndex: number; aspectClass: string }[][] =
      Array.from({ length: columnCount }, () => [])
    const colHeights = new Array<number>(columnCount).fill(0)

    items.forEach((item, originalIndex) => {
      let shortestIdx = 0
      for (let i = 1; i < columnCount; i++) {
        if (colHeights[i] < colHeights[shortestIdx]) {
          shortestIdx = i
        }
      }

      const spec = ASPECT_SPECS[originalIndex % ASPECT_SPECS.length]
      cols[shortestIdx].push({
        item,
        originalIndex,
        aspectClass: spec.className,
      })
      // Add normalized image ratio + compact below-card footer/gutter weight
      colHeights[shortestIdx] += spec.ratio + 0.16
    })

    return cols
  }, [columnCount, items])

  // Keep filtered small sets (1-2 schools) comfortably proportioned on desktop
  const constrainedMaxWidth =
    !isCompact && items.length <= 2
      ? `${items.length * 440 + (items.length - 1) * columnGap}px`
      : undefined

  return (
    <div ref={containerRef} className="w-full">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
          gap: `${columnGap}px`,
          maxWidth: constrainedMaxWidth,
        }}
        className="w-full items-start"
      >
        {columns.map((colItems, colIdx) => (
          <div
            key={`col-${columnCount}-${colIdx}`}
            className={`flex flex-col ${isCompact ? 'gap-3.5' : 'gap-5'}`}
          >
            {colItems.map(({ item, originalIndex, aspectClass }) => {
              const isSaved = savedIds.has(item.id)
              const isCopied = copiedId === item.id
              const isMenuRendered = activeMenu?.id === item.id
              const isMenuOpen = isMenuRendered && !activeMenu.closing
              const isFilteredToItemDistrict = selectedDistrictKey === item.districtKey

              const menuPlacement = activeMenu?.placement ?? {
                vertical: 'down' as const,
                offsetLeft: -(MENU_WIDTH - 32),
                width: MENU_WIDTH,
                originHorizontal: 'right' as const,
              }

              const originClass =
                menuPlacement.vertical === 'up'
                  ? menuPlacement.originHorizontal === 'left'
                    ? 'origin-bottom-left'
                    : 'origin-bottom-right'
                  : menuPlacement.originHorizontal === 'left'
                    ? 'origin-top-left'
                    : 'origin-top-right'

              const verticalPositionClass =
                menuPlacement.vertical === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'

              const animationClass = activeMenu?.closing
                ? menuPlacement.vertical === 'up'
                  ? 'bs-popover-up-exit'
                  : 'bs-popover-down-exit'
                : menuPlacement.vertical === 'up'
                  ? 'bs-popover-up'
                  : 'bs-popover-down'

              return (
                <article
                  key={item.id}
                  data-card-menu-root
                  className={`relative flex flex-col ${isMenuRendered ? 'z-[45]' : 'z-0'}`}
                >
                  {/* Rounded Photo Frame */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenItem(originalIndex)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onOpenItem(originalIndex)
                      }
                    }}
                    className={`group relative w-full cursor-pointer overflow-hidden rounded-[16px] bg-[#f1f5f9] shadow-[0_6px_20px_-12px_rgba(23,36,58,0.16)] transition-[box-shadow,transform] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_18px_36px_-16px_rgba(23,36,58,0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3254a0] active:scale-[0.99] ${aspectClass}`}
                  >
                    {item.mediaType === 'video' && item.videoUrl ? (
                      <video
                        src={item.videoUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                      />
                    ) : (
                      <ShimmerImage
                        src={item.img}
                        alt={item.title}
                        toneKey={item.id}
                        onError={handleImageFallback}
                        className="h-full w-full object-cover transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    )}

                    {/* Subtle Hover Scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/38 via-black/10 to-black/15 opacity-0 transition-opacity duration-[200ms] ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100"
                    />

                    {/* Subtle Video Badge (when mediaType === 'video') */}
                    {item.mediaType === 'video' && (
                      <span className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#17243a]/82 px-2.5 py-1 text-[12px] font-bold text-white shadow-sm backdrop-blur-md">
                        <Play className="h-3 w-3 fill-current text-[#f9a21a]" />
                        <span>{item.duration ?? 'Video'}</span>
                      </span>
                    )}

                    {/* Top-Right Save Pill CTA */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleSave(item.id)
                      }}
                      aria-label={isSaved ? 'Remove from saved' : 'Save photo'}
                      className={`bs-tactile absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-heading text-[13.5px] font-bold shadow-md ${
                        isSaved
                          ? 'bg-[#f08a18] text-white opacity-100 hover:bg-[#dc7a10]'
                          : 'bg-[#28458b] text-white opacity-0 group-hover:opacity-100 hover:bg-[#1e3670]'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    {/* Bottom Quick Actions (reveal on hover) */}
                    <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2 opacity-0 transition-opacity duration-[180ms] ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:opacity-100">
                      <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-white/92 px-3.5 py-1.5 text-[13px] font-semibold text-[#17243a] shadow-sm backdrop-blur-md">
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#28458b]" />
                        <span className="truncate">{item.districtShort}</span>
                      </span>

                      <button
                        type="button"
                        onClick={(e) => onShareItem(e, item.id)}
                        aria-label={`Copy link for ${item.title}`}
                        title={isCopied ? 'Link copied!' : 'Copy link'}
                        className="bs-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/92 text-[#17243a] shadow-sm backdrop-blur-md hover:bg-white hover:text-[#28458b]"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-[#0e6b40]" />
                        ) : (
                          <Share2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Clean Below-Card Optional Title & Right-Aligned Overflow Menu Trigger */}
                  <div className="mt-1.5 flex min-h-[30px] items-center justify-between gap-2 px-0.5 sm:mt-2 sm:min-h-[32px]">
                    {item.cardTitle ? (
                      <button
                        type="button"
                        onClick={() => onOpenItem(originalIndex)}
                        className="group/caption min-w-0 flex-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3254a0]"
                      >
                        <h2 className="truncate font-heading text-[13.5px] font-semibold leading-snug text-[#17243a] transition-colors duration-[150ms] group-hover/caption:text-[#28458b] sm:text-[15px]">
                          {item.cardTitle}
                        </h2>
                      </button>
                    ) : (
                      <div aria-hidden="true" className="flex-1" />
                    )}

                    {/* Trigger Container (anchors the viewport-responsive popover directly to ...) */}
                    <div className="relative shrink-0">
                      <button
                        ref={(el) => {
                          if (el) {
                            triggerRefs.current.set(item.id, el)
                          } else {
                            triggerRefs.current.delete(item.id)
                          }
                        }}
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        aria-label={`More options for ${item.title}`}
                        onClick={(e) => handleToggleMenu(e, item.id)}
                        className={`bs-tactile inline-flex h-7 w-7 items-center justify-center rounded-full sm:h-8 sm:w-8 ${
                          isMenuOpen
                            ? 'bg-[#e8edf5] text-[#17243a]'
                            : 'text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]'
                        }`}
                      >
                        <MoreHorizontal className="h-[18px] w-[18px]" />
                      </button>

                      {/* Viewport-Responsive Auto-Flipping Action Popover */}
                      {isMenuRendered && (
                        <div
                          ref={openMenuElRef}
                          role="menu"
                          aria-label={`Actions for ${item.title}`}
                          style={{
                            width: `${menuPlacement.width}px`,
                            left: `${menuPlacement.offsetLeft}px`,
                          }}
                          className={`absolute z-[45] rounded-[20px] border border-[#e2e8f0]/80 bg-white p-2.5 shadow-[0_24px_60px_-14px_rgba(23,36,58,0.28),0_8px_20px_-6px_rgba(23,36,58,0.14)] ring-1 ring-[#17243a]/[0.06] ${verticalPositionClass} ${originClass} ${animationClass}`}
                        >
                          <div className="mb-1.5 flex items-center gap-3 border-b border-[#f1f5f9] px-3.5 py-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f8fafc] p-0.5 ring-1 ring-[#e2e8f0]">
                              <img
                                src={item.districtLogo}
                                alt=""
                                className="h-full w-full object-contain"
                              />
                            </span>
                            <span className="line-clamp-2 text-[13.5px] font-medium leading-snug text-[#64748b]">
                              {item.districtName}
                            </span>
                          </div>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onToggleSave(item.id)
                              dismissMenu()
                            }}
                            className="bs-tactile flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-[16px] font-semibold text-[#17243a] hover:bg-[#f1f5f9]"
                          >
                            <Heart
                              className={`h-[18px] w-[18px] shrink-0 ${
                                isSaved ? 'fill-[#f08a18] text-[#f08a18]' : 'text-[#475569]'
                              }`}
                            />
                            <span>{isSaved ? 'Remove from saved' : 'Save photo'}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onSelectDistrict(isFilteredToItemDistrict ? 'all' : item.districtKey)
                              dismissMenu(true)
                            }}
                            className="bs-tactile flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-[16px] font-semibold text-[#17243a] hover:bg-[#f1f5f9]"
                          >
                            <MapPin className="h-[18px] w-[18px] shrink-0 text-[#28458b]" />
                            <span className="truncate">
                              {isFilteredToItemDistrict
                                ? 'Show all districts'
                                : `More from ${item.districtShort}`}
                            </span>
                          </button>

                          <a
                            href={item.img}
                            download
                            role="menuitem"
                            onClick={() => dismissMenu()}
                            className="bs-tactile flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-[16px] font-semibold text-[#17243a] hover:bg-[#f1f5f9]"
                          >
                            <Download className="h-[18px] w-[18px] shrink-0 text-[#475569]" />
                            <span>Download image</span>
                          </a>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={(e) => {
                              onShareItem(e, item.id)
                              dismissMenu()
                            }}
                            className="bs-tactile flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-[16px] font-semibold text-[#17243a] hover:bg-[#f1f5f9]"
                          >
                            {isCopied ? (
                              <Check className="h-[18px] w-[18px] shrink-0 text-[#0e6b40]" />
                            ) : (
                              <Share2 className="h-[18px] w-[18px] shrink-0 text-[#475569]" />
                            )}
                            <span>{isCopied ? 'Link copied' : 'Copy link'}</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              dismissMenu(true)
                              onOpenItem(originalIndex)
                            }}
                            className="bs-tactile flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-left text-[16px] font-semibold text-[#17243a] hover:bg-[#f1f5f9]"
                          >
                            <Maximize2 className="h-[18px] w-[18px] shrink-0 text-[#475569]" />
                            <span>View full screen</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

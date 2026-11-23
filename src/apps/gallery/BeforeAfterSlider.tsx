import { useCallback, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'

interface BeforeAfterSliderProps {
  beforeImg: string
  afterImg: string
  beforeLabel?: string
  afterLabel?: string
  beforeDate?: string
  afterDate?: string
  altBase: string
  mode?: 'slider' | 'split'
  aspectClassName?: string
  roundedClassName?: string
  labelPlacement?: 'top' | 'middle' | 'none'
  initialPosition?: number
}

function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const el = e.currentTarget
  if (!el.dataset.fallbackApplied) {
    el.dataset.fallbackApplied = 'true'
    el.src = '/teach.png'
  }
}

export function BeforeAfterSlider({
  beforeImg,
  afterImg,
  beforeLabel = 'Before',
  afterLabel = 'After',
  beforeDate,
  afterDate,
  altBase,
  mode = 'slider',
  aspectClassName = 'aspect-[16/10]',
  roundedClassName = 'rounded-[16px]',
  labelPlacement = 'top',
  initialPosition = 50,
}: BeforeAfterSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(initialPosition)
  const [dragging, setDragging] = useState(false)

  const updatePositionFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setPosition(Math.max(4, Math.min(96, Math.round(pct * 10) / 10)))
  }, [])

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    updatePositionFromClientX(e.clientX)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return
    updatePositionFromClientX(e.clientX)
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId)
      setDragging(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setPosition((p) => Math.max(4, p - 5))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setPosition((p) => Math.min(96, p + 5))
    }
  }

  if (mode === 'split') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className={`relative overflow-hidden rounded-[16px] bg-[#f1f5f9] ${aspectClassName}`}>
          <ShimmerImage
            src={beforeImg}
            alt={`${altBase} — ${beforeLabel}`}
            toneKey={`split-before-${altBase}-${beforeImg}`}
            onError={handleImageFallback}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#17243a]/88 px-3 py-1 text-[12px] font-bold text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#f9a21a]" />
            <span>{beforeLabel}</span>
            {beforeDate && <span className="font-medium text-white/75">• {beforeDate}</span>}
          </div>
        </div>

        <div className={`relative overflow-hidden rounded-[16px] bg-[#f1f5f9] ${aspectClassName}`}>
          <ShimmerImage
            src={afterImg}
            alt={`${altBase} — ${afterLabel}`}
            toneKey={`split-after-${altBase}-${afterImg}`}
            onError={handleImageFallback}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#0e6b40]/92 px-3 py-1 text-[12px] font-bold text-white backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
            <span>{afterLabel}</span>
            {afterDate && <span className="font-medium text-white/80">• {afterDate}</span>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label={`Compare ${beforeLabel} and ${afterLabel} for ${altBase}`}
      aria-valuemin={4}
      aria-valuemax={96}
      aria-valuenow={Math.round(position)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`group relative w-full touch-none select-none overflow-hidden bg-[#f1f5f9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b] ${
        dragging ? 'cursor-grabbing' : 'cursor-ew-resize'
      } ${roundedClassName} ${aspectClassName}`}
    >
      {/* Full Base Layer: AFTER Image */}
      <ShimmerImage
        src={afterImg}
        alt={`${altBase} — ${afterLabel}`}
        toneKey={`slider-after-${altBase}-${afterImg}`}
        onError={handleImageFallback}
        draggable={false}
        className="pointer-events-none h-full w-full object-cover"
        loading="lazy"
      />

      {/* Clipped Top Layer: BEFORE Image */}
      <div
        aria-hidden="true"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        className="pointer-events-none absolute inset-0"
      >
        <ShimmerImage
          src={beforeImg}
          alt=""
          toneKey={`slider-before-${altBase}-${beforeImg}`}
          onError={handleImageFallback}
          draggable={false}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>

      {/* Optional Before / After Pills */}
      {labelPlacement !== 'none' && (
        <>
          <div
            className={`pointer-events-none absolute left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#17243a]/82 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md ${
              labelPlacement === 'middle' ? 'top-14' : 'top-3'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#f9a21a]" />
            <span>{beforeLabel}</span>
            {beforeDate && labelPlacement === 'top' && (
              <span className="hidden font-medium text-white/75 sm:inline">• {beforeDate}</span>
            )}
          </div>

          <div
            className={`pointer-events-none absolute right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#0e6b40]/88 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md ${
              labelPlacement === 'middle' ? 'top-14' : 'top-3'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
            <span>{afterLabel}</span>
            {afterDate && labelPlacement === 'top' && (
              <span className="hidden font-medium text-white/80 sm:inline">• {afterDate}</span>
            )}
          </div>
        </>
      )}

      {/* Subtle Translucent Vertical Divider Line + Frosted Drag Handle */}
      <div
        aria-hidden="true"
        style={{ left: `${position}%` }}
        className={`pointer-events-none absolute inset-y-0 z-20 w-[1.5px] -translate-x-1/2 transition-[background-color,opacity] duration-200 ${
          dragging
            ? 'bg-white/85 shadow-[0_0_12px_rgba(15,23,42,0.35)]'
            : 'bg-white/45 group-hover:bg-white/70'
        }`}
      >
        <div
          className={`absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 backdrop-blur-sm transition-[transform,background-color,opacity,color] duration-200 ${
            dragging
              ? 'scale-105 bg-white/85 text-[#28458b] opacity-100 shadow-[0_8px_22px_-6px_rgba(15,23,42,0.38)]'
              : 'bg-white/45 text-[#17243a]/85 opacity-70 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.28)] group-hover:scale-105 group-hover:bg-white/75 group-hover:opacity-95'
          }`}
        >
          <MoveHorizontal className="h-4 w-4" />
        </div>
      </div>
    </div>
  )
}

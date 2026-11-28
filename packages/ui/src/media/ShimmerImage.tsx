import { useEffect, useRef, useState, type ImgHTMLAttributes, type SyntheticEvent } from 'react'

/**
 * Curated Pinterest-style varied tonal placeholder palette.
 * Avoids uniform monotonous gray by cycling across soft mineral, slate, taupe,
 * sage, and alabaster washes that harmonize with BrightStart's photography.
 */
const SHIMMER_TONES = [
  '#b8c5cf', // Dusty slate blue
  '#b3a9a1', // Warm taupe clay
  '#e5e7eb', // Cool pale mist
  '#c5d1c8', // Soft sage wash
  '#d6c6b8', // Warm sand linen
  '#c4ccdd', // Muted periwinkle slate
  '#d8c2bb', // Soft terracotta blush
  '#edece8', // Warm bright alabaster
  '#b9c8d0', // Pale coastal steel
  '#cbc7be', // Mineral stone
  '#cfd6cc', // Eucalyptus mist
  '#d7cbb8', // Warm ochre cream
] as const

function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export interface ShimmerImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Optional custom seed to vary placeholder tint & stagger across duplicate URLs. */
  toneKey?: string
  /** Optional override for the minimum shimmer duration in ms (defaults to deterministic 500–1000ms). */
  minDelayMs?: number
  /** Classes applied to the outer wrapper span (defaults to `relative block h-full w-full overflow-hidden`). */
  wrapperClassName?: string
  /** Explicit placeholder hex color override if desired. */
  toneColor?: string
  /** Fallback appearance when src is missing or fails to load: 'cover' (white bg + centered BrightStart logo) or 'logo' (BrightStart logo). */
  fallbackVariant?: 'cover' | 'logo'
}

const DEFAULT_BRIGHTSTART_LOGO = '/logo.PNG'

/**
 * Progressive Pinterest-style image component with varied tonal shimmer placeholders.
 * Displays a colored shimmer surface for 500ms–1000ms (or until the image finishes loading,
 * whichever is later) and cross-fades smoothly into the real photograph.
 * Falls back to a white surface with centered BrightStart logo (cover) or BrightStart logo (logo)
 * when `src` is missing or fails to load.
 */
export function ShimmerImage({
  src,
  alt = '',
  toneKey,
  minDelayMs,
  wrapperClassName,
  toneColor,
  fallbackVariant = 'cover',
  ...imgProps
}: ShimmerImageProps) {
  const seed = toneKey ?? `${src ?? ''}|${alt}`
  const hash = hashString(seed)
  const resolvedTone = toneColor ?? SHIMMER_TONES[hash % SHIMMER_TONES.length]
  const resolvedDelay = minDelayMs !== undefined ? minDelayMs : 500 + (hash % 501)

  return (
    <ShimmerImageInner
      key={src ?? ''}
      src={src}
      alt={alt}
      tone={resolvedTone}
      delayMs={resolvedDelay}
      wrapperClassName={wrapperClassName}
      fallbackVariant={fallbackVariant}
      {...imgProps}
    />
  )
}

interface ShimmerImageInnerProps extends ImgHTMLAttributes<HTMLImageElement> {
  tone: string
  delayMs: number
  wrapperClassName?: string
  fallbackVariant: 'cover' | 'logo'
}

function ShimmerImageInner({
  tone,
  delayMs,
  wrapperClassName = 'relative block h-full w-full overflow-hidden',
  className = 'h-full w-full object-cover',
  fallbackVariant,
  src,
  alt = '',
  onLoad,
  onError,
  ...imgProps
}: ShimmerImageInnerProps) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [imgReady, setImgReady] = useState(false)
  const [hasError, setHasError] = useState(!src)
  const [delayDone, setDelayDone] = useState(delayMs <= 0)

  // Enforce the staggered 500ms–1000ms shimmer window
  useEffect(() => {
    if (delayMs <= 0) return
    const timer = window.setTimeout(() => {
      setDelayDone(true)
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [delayMs])

  // Handle already-cached images immediately (skip artificial shimmer hold) + safety reveal timeout
  useEffect(() => {
    if (!src) return
    const el = imgRef.current
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        const raf = window.requestAnimationFrame(() => {
          setImgReady(true)
          setDelayDone(true)
        })
        return () => window.cancelAnimationFrame(raf)
      }
      const raf = window.requestAnimationFrame(() => {
        setHasError(true)
        setImgReady(true)
        setDelayDone(true)
      })
      return () => window.cancelAnimationFrame(raf)
    }

    const fallbackTimer = window.setTimeout(() => {
      setImgReady(true)
    }, 3500)
    return () => window.clearTimeout(fallbackTimer)
  }, [src])

  const isRevealed = imgReady && delayDone

  function handleLoad(e: SyntheticEvent<HTMLImageElement>) {
    setImgReady(true)
    onLoad?.(e)
  }

  function handleError(e: SyntheticEvent<HTMLImageElement>) {
    setHasError(true)
    setImgReady(true)
    onError?.(e)
  }

  return (
    <span className={wrapperClassName}>
      {/* Varied Pinterest-style Tinted Shimmer Placeholder */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: tone }}
        className={`bs-shimmer-layer ${isRevealed || hasError ? 'opacity-0' : 'opacity-100'}`}
      />

      {hasError ? (
        fallbackVariant === 'logo' ? (
          <img
            src={DEFAULT_BRIGHTSTART_LOGO}
            alt={alt}
            className="h-full w-full object-contain bg-white"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-white p-6">
            <img
              src={DEFAULT_BRIGHTSTART_LOGO}
              alt={alt}
              className="max-h-[48%] max-w-[52%] h-auto w-auto object-contain"
            />
          </span>
        )
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          decoding="async"
          {...imgProps}
          onLoad={handleLoad}
          onError={handleError}
          className={`${className} transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRevealed ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </span>
  )
}

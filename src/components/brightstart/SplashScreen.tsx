import { useEffect, useState } from 'react'

export interface SplashScreenProps {
  /** Minimum display duration in milliseconds before the curtain can lift. */
  minDurationMs?: number
  /** Critical homepage image URLs that must finish loading before reveal. */
  assets: string[]
  /** Fired right when the elliptical curtain starts lifting so the hero can animate in. */
  onRevealStart?: () => void
  /** Fired once the curtain has fully exited and the splash is unmounted. */
  onComplete?: () => void
}

const MAX_WAIT_SAFETY_MS = 8000
const TENS_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const ONES_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => undefined).finally(resolve)
      } else {
        resolve()
      }
    }
    img.onerror = () => resolve()
    img.src = src
  })
}

export function SplashScreen({
  minDurationMs = 2000,
  assets,
  onRevealStart,
  onComplete,
}: SplashScreenProps) {
  const [progress, setProgress] = useState(0)
  const [isLifting, setIsLifting] = useState(false)
  const [isDone, setIsDone] = useState(false)

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let cancelled = false
    let lifted = false
    let rafId = 0
    let liftTimeoutId = 0
    let unmountTimeoutId = 0

    const startTime = performance.now()
    const totalTasks = assets.length + 1 // images + document.fonts
    let completedTasks = 0
    let allAssetsReady = false

    const markTaskComplete = () => {
      completedTasks += 1
      if (completedTasks >= totalTasks) {
        allAssetsReady = true
      }
    }

    assets.forEach((src) => {
      void preloadImage(src).then(markTaskComplete)
    })

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.catch(() => undefined).finally(markTaskComplete)
    } else {
      markTaskComplete()
    }

    const triggerLift = () => {
      if (lifted || cancelled) return
      lifted = true
      setProgress(100)

      liftTimeoutId = window.setTimeout(() => {
        if (cancelled) return
        setIsLifting(true)
        document.body.style.overflow = prevOverflow
        onRevealStart?.()

        unmountTimeoutId = window.setTimeout(() => {
          if (cancelled) return
          setIsDone(true)
          onComplete?.()
        }, 1150)
      }, 180)
    }

    const tick = (now: number) => {
      if (cancelled || lifted) return

      const elapsed = now - startTime
      const timeFraction = Math.min(elapsed / minDurationMs, 1)
      // Smooth ease-out curve for deliberate mechanical counter feel
      const easedTime = 1 - Math.pow(1 - timeFraction, 2.2)
      const assetFraction = totalTasks > 0 ? completedTasks / totalTasks : 1

      if ((elapsed >= minDurationMs && allAssetsReady) || elapsed >= MAX_WAIT_SAFETY_MS) {
        triggerLift()
        return
      }

      // Blend elapsed time & real asset readiness; hold at 94% if waiting on slow assets
      const blended = Math.min(easedTime * 100, 20 + assetFraction * 80)
      const nextValue = Math.min(94, Math.floor(blended))
      setProgress((prev) => (nextValue > prev ? nextValue : prev))

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(liftTimeoutId)
      window.clearTimeout(unmountTimeoutId)
      document.body.style.overflow = prevOverflow
    }
  }, [assets, minDurationMs, onComplete, onRevealStart])

  if (isDone) {
    return null
  }

  const clamped = Math.max(0, Math.min(100, Math.round(progress)))
  const hundredsIdx = clamped === 100 ? 1 : 0
  const tensIdx = clamped === 100 ? 10 : Math.floor((clamped % 100) / 10)
  const onesIdx = clamped === 100 ? 10 : clamped % 10

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading BrightStart (${clamped}%)`}
      className={`splash-curtain ${isLifting ? 'is-lifting' : ''}`}
    >
      <div className="flex flex-col items-center px-6">
        {/* BrightStart Brand Lockup */}
        <div className="mb-6 flex items-center gap-3.5">
          <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/95 shadow-lg shadow-black/25 sm:h-16 sm:w-16">
            <img
              src="/logo.PNG"
              alt="BrightStart Logo"
              className="h-full w-full scale-[2.15] object-contain"
            />
          </span>
          <span className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Bright<span className="text-[#f9a21a]">Start</span>
          </span>
        </div>

        {/* BrightStart Amber Progress Track */}
        <div className="splash-progress-track mb-3.5">
          <div
            className="splash-progress-fill"
            style={{ width: `${clamped}%` }}
          />
        </div>

        {/* Mechanical Rolling Odometer Counter (000 -> 100) */}
        <div
          aria-hidden="true"
          className="flex items-center font-heading text-xs font-semibold tracking-[0.22em] text-white/90"
        >
          <span className="splash-odometer-window">
            <span
              className="splash-odometer-reel"
              style={{ transform: `translateY(-${hundredsIdx * 1.35}em)` }}
            >
              <span>0</span>
              <span>1</span>
            </span>
          </span>
          <span className="splash-odometer-window">
            <span
              className="splash-odometer-reel"
              style={{ transform: `translateY(-${tensIdx * 1.35}em)` }}
            >
              {TENS_DIGITS.map((digit, i) => (
                <span key={`t-${i}`}>{digit}</span>
              ))}
            </span>
          </span>
          <span className="splash-odometer-window">
            <span
              className="splash-odometer-reel"
              style={{ transform: `translateY(-${onesIdx * 1.35}em)` }}
            >
              {ONES_DIGITS.map((digit, i) => (
                <span key={`o-${i}`}>{digit}</span>
              ))}
            </span>
          </span>
        </div>

        {/* Subtle STCCI / Western Region Tag */}
        <p className="mt-4 text-[11px] font-semibold tracking-[0.14em] text-[#94a3b8] uppercase">
          Western Region STEM Initiative
        </p>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import type { GalleryPhotoItem } from '@/apps/gallery/galleryData'

interface GalleryViewerModalProps {
  items: GalleryPhotoItem[]
  activeIndex: number | null
  autoPlayInitial?: boolean
  savedIds: Set<string>
  onToggleSave: (id: string) => void
  onChangeIndex: (idx: number) => void
  onClose: () => void
}

function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const el = e.currentTarget
  if (!el.dataset.fallbackApplied) {
    el.dataset.fallbackApplied = 'true'
    el.src = '/teach.png'
  }
}

export function GalleryViewerModal({
  items,
  activeIndex,
  autoPlayInitial = false,
  savedIds,
  onToggleSave,
  onChangeIndex,
  onClose,
}: GalleryViewerModalProps) {
  if (activeIndex === null || items.length === 0) return null
  const safeIndex = Math.max(0, Math.min(activeIndex, items.length - 1))

  return (
    <GalleryViewerContent
      key={autoPlayInitial ? 'tour' : 'inspect'}
      items={items}
      activeIndex={safeIndex}
      autoPlayInitial={autoPlayInitial}
      savedIds={savedIds}
      onToggleSave={onToggleSave}
      onChangeIndex={onChangeIndex}
      onClose={onClose}
    />
  )
}

interface GalleryViewerContentProps {
  items: GalleryPhotoItem[]
  activeIndex: number
  autoPlayInitial: boolean
  savedIds: Set<string>
  onToggleSave: (id: string) => void
  onChangeIndex: (idx: number) => void
  onClose: () => void
}

function GalleryViewerContent({
  items,
  activeIndex,
  autoPlayInitial,
  savedIds,
  onToggleSave,
  onChangeIndex,
  onClose,
}: GalleryViewerContentProps) {
  const viewerRootRef = useRef<HTMLDivElement>(null)
  const [isPlaying, setIsPlaying] = useState(autoPlayInitial)
  const [zoomed, setZoomed] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [copied, setCopied] = useState(false)

  const current = items[activeIndex] ?? items[0]
  const isSaved = savedIds.has(current.id)

  // Sync state if the user exits native browser fullscreen via Esc / browser controls
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined)
      }
    }
  }, [])

  function toggleFullscreen(e?: React.MouseEvent) {
    e?.stopPropagation()
    setZoomed(false)

    if (!isFullscreen) {
      setIsFullscreen(true)
      const rootEl = viewerRootRef.current
      if (rootEl?.requestFullscreen) {
        void rootEl.requestFullscreen().catch(() => undefined)
      }
      return
    }

    setIsFullscreen(false)
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }

  // Auto-advance during slideshow mode
  useEffect(() => {
    if (!isPlaying || items.length <= 1) return
    const id = window.setTimeout(() => {
      onChangeIndex((activeIndex + 1) % items.length)
    }, 4500)
    return () => window.clearTimeout(id)
  }, [activeIndex, isPlaying, items.length, onChangeIndex])

  // Keyboard shortcuts (Escape, Left/Right, Space for Play/Pause, F for Fullscreen)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false)
          if (document.fullscreenElement && document.exitFullscreen) {
            void document.exitFullscreen().catch(() => undefined)
          }
        } else {
          onClose()
        }
      } else if (e.key === 'ArrowRight') {
        setZoomed(false)
        onChangeIndex((activeIndex + 1) % items.length)
      } else if (e.key === 'ArrowLeft') {
        setZoomed(false)
        onChangeIndex((activeIndex - 1 + items.length) % items.length)
      } else if (e.key === ' ') {
        e.preventDefault()
        setIsPlaying((v) => !v)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [activeIndex, isFullscreen, items.length, onChangeIndex, onClose])

  function handleShare() {
    const url = `${window.location.origin}${window.location.pathname}#/gallery`
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).catch(() => undefined)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      ref={viewerRootRef}
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      onClick={isFullscreen ? undefined : onClose}
      className={`bs-overlay-enter fixed inset-0 z-50 flex flex-col justify-between backdrop-blur-xl ${
        isFullscreen ? 'bg-[#f8fafc]' : 'bg-[#f8fafc]/97'
      }`}
    >
      {/* Top Light-Mode Viewer Toolbar (hidden in full-screen image mode for edge-to-edge view) */}
      {!isFullscreen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-between gap-4 border-b border-[#e6e9ef] bg-white/95 px-4 py-3.5 shadow-[0_6px_20px_-14px_rgba(23,36,58,0.12)] sm:px-7"
        >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f8fafc] p-1 ring-1 ring-[#e2e8f0]">
            <img
              src={current.districtLogo}
              alt={current.districtShort}
              className="h-full w-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate font-heading text-[16.5px] font-bold text-[#17243a]">
              {current.title}
            </p>
            <p className="flex items-center gap-1.5 truncate text-[14px] text-[#64748b]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f08a18]" />
              <span className="truncate">
                {current.districtName} • {current.community}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="mr-2 hidden font-mono text-[14px] font-semibold text-[#64748b] sm:inline">
            {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            title={isPlaying ? 'Pause slideshow (Space)' : 'Play slideshow (Space)'}
            className={`bs-tactile inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold ${
              isPlaying
                ? 'border-[#f08a18] bg-[#f08a18] text-white shadow-[0_8px_20px_-8px_rgba(240,138,24,0.6)]'
                : 'border-[#dce3ee] bg-white text-[#17243a] hover:border-[#28458b] hover:bg-[#eff4fb] hover:text-[#28458b]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Playing</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Tour</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Zoom out' : 'Zoom in'}
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            className={`bs-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border ${
              zoomed
                ? 'border-[#28458b] bg-[#eff4fb] text-[#28458b]'
                : 'border-[#dce3ee] bg-white text-[#334155] hover:border-[#28458b] hover:bg-[#eff4fb] hover:text-[#28458b]'
            }`}
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(current.id)}
            title={isSaved ? 'Remove from saved' : 'Save photo'}
            aria-label={isSaved ? 'Remove from saved' : 'Save photo'}
            className={`bs-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border ${
              isSaved
                ? 'border-[#cc2222] bg-[#fef2f2] text-[#cc2222]'
                : 'border-[#dce3ee] bg-white text-[#334155] hover:border-[#cc2222]/40 hover:bg-[#fef2f2] hover:text-[#cc2222]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          <a
            href={current.img}
            download={`${current.id}.jpg`}
            title="Download photo"
            aria-label="Download photo"
            className="bs-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce3ee] bg-white text-[#334155] hover:border-[#28458b] hover:bg-[#eff4fb] hover:text-[#28458b]"
          >
            <Download className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={handleShare}
            title="Copy gallery link"
            aria-label="Copy gallery link"
            className="bs-tactile inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce3ee] bg-white text-[#334155] hover:border-[#28458b] hover:bg-[#eff4fb] hover:text-[#28458b]"
          >
            {copied ? <Check className="h-4 w-4 text-[#0e6b40]" /> : <Share2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="bs-tactile ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#17243a] text-white shadow-sm hover:bg-[#28458b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      )}

      {/* Main Photo Stage */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden ${
          isFullscreen ? 'p-3 sm:p-5' : 'px-4 py-3 sm:px-18 sm:py-4'
        }`}
      >
        {/* Previous Photo Button */}
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setZoomed(false)
              onChangeIndex((activeIndex - 1 + items.length) % items.length)
            }}
            aria-label="Previous photo"
            className="bs-tactile absolute left-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dce3ee] bg-white/95 text-[#17243a] shadow-[0_12px_28px_-8px_rgba(23,36,58,0.22)] backdrop-blur-md hover:border-[#28458b] hover:bg-[#28458b] hover:text-white sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <figure
          className={`bs-surface-enter flex h-full w-full flex-col items-center justify-center ${
            isFullscreen ? 'max-w-none' : 'max-w-[1360px]'
          }`}
        >
          {/* Visible Carousel Dot Indicators right at the top of the image */}
          {items.length > 1 && (
            <div
              role="tablist"
              aria-label="Gallery slide indicators"
              className="mb-3 flex max-w-full shrink-0 flex-wrap items-center justify-center gap-2 rounded-full border border-[#dce3ee] bg-white/95 px-4 py-2 shadow-[0_8px_22px_-10px_rgba(23,36,58,0.18)]"
            >
              {items.map((item, idx) => {
                const isCurrent = idx === activeIndex
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`View ${item.title} (${idx + 1} of ${items.length})`}
                    onClick={() => {
                      setZoomed(false)
                      onChangeIndex(idx)
                    }}
                    className={`h-2.5 rounded-full transition-[width,background-color,transform] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isCurrent
                        ? isPlaying
                          ? 'w-7 bg-[#f08a18]'
                          : 'w-7 bg-[#28458b]'
                        : 'w-2.5 bg-[#cbd5e1] hover:scale-125 hover:bg-[#64748b]'
                    }`}
                  />
                )
              })}
            </div>
          )}

          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
            <div className="relative flex h-full max-h-full max-w-full items-center justify-center overflow-hidden rounded-[22px] bg-white p-1.5 shadow-[0_28px_72px_-20px_rgba(23,36,58,0.22)] ring-1 ring-[#e2e8f0]">
              {current.mediaType === 'video' && current.videoUrl ? (
                <video
                  key={current.id}
                  src={current.videoUrl}
                  controls
                  playsInline
                  className="h-full max-h-[76dvh] w-auto max-w-full rounded-[17px] bg-[#0f172a] object-contain"
                />
              ) : (
                <ShimmerImage
                  key={current.id}
                  src={current.img}
                  alt={current.title}
                  toneKey={`viewer-${current.id}`}
                  onError={handleImageFallback}
                  onClick={() => setZoomed((z) => !z)}
                  wrapperClassName="relative flex h-full min-h-[260px] min-w-[280px] max-h-full max-w-full items-center justify-center overflow-hidden rounded-[17px]"
                  className={`h-full w-auto max-w-full cursor-zoom-in rounded-[17px] object-contain transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                  }`}
                />
              )}

              {/* Floating Full Screen / Exit Full Screen Button directly on the image */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit full screen' : 'View image in full screen'}
                title={isFullscreen ? 'Exit full screen' : 'Full screen'}
                className="bs-tactile absolute right-4 bottom-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/92 px-3.5 py-2 font-heading text-[13.5px] font-bold text-[#17243a] shadow-[0_12px_28px_-8px_rgba(15,23,42,0.4)] backdrop-blur-md hover:border-[#28458b] hover:bg-[#28458b] hover:text-white"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-4 w-4" />
                    <span>Exit Full Screen</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" />
                    <span>Full Screen</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!isFullscreen && (
            <figcaption className="mt-3.5 max-w-[780px] shrink-0 pb-2 text-center text-[14.5px] leading-relaxed font-medium text-[#475569] sm:text-[15.5px]">
              {current.caption}
            </figcaption>
          )}
        </figure>

        {/* Next Photo Button */}
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setZoomed(false)
              onChangeIndex((activeIndex + 1) % items.length)
            }}
            aria-label="Next photo"
            className="bs-tactile absolute right-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dce3ee] bg-white text-[#17243a] shadow-[0_12px_28px_-8px_rgba(23,36,58,0.22)] hover:border-[#28458b] hover:bg-[#28458b] hover:text-white sm:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  )
}

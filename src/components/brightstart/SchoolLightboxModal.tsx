import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Images, MapPin, X } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { useDirectory } from '@/data/useDirectory'

export interface SchoolLightboxTarget {
  districtIdx: number
  schoolIdx: number
}

interface SchoolLightboxModalProps {
  target: SchoolLightboxTarget | null
  onClose: () => void
  onOpenGallery?: () => void
}

export function SchoolLightboxModal({
  target,
  onClose,
  onOpenGallery,
}: SchoolLightboxModalProps) {
  if (!target) return null
  return (
    <SchoolLightboxContent
      key={`${target.districtIdx}-${target.schoolIdx}`}
      initialDistrictIdx={target.districtIdx}
      initialSchoolIdx={target.schoolIdx}
      onClose={onClose}
      onOpenGallery={onOpenGallery}
    />
  )
}

interface SchoolLightboxContentProps {
  initialDistrictIdx: number
  initialSchoolIdx: number
  onClose: () => void
  onOpenGallery?: () => void
}

function SchoolLightboxContent({
  initialDistrictIdx,
  initialSchoolIdx,
  onClose,
  onOpenGallery,
}: SchoolLightboxContentProps) {
  const { districts } = useDirectory()
  const [activeDistrictIdx, setActiveDistrictIdx] = useState(initialDistrictIdx)
  const [activeSchoolIdx, setActiveSchoolIdx] = useState(initialSchoolIdx)

  // Keyboard navigation (Escape to close, Left/Right arrows to switch schools within the active district)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowRight') {
        const count = (districts[activeDistrictIdx] ?? districts[0]).schools.length
        setActiveSchoolIdx((prev) => (prev + 1) % count)
      } else if (e.key === 'ArrowLeft') {
        const count = (districts[activeDistrictIdx] ?? districts[0]).schools.length
        setActiveSchoolIdx((prev) => (prev - 1 + count) % count)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [activeDistrictIdx, districts, onClose])

  const activeDistrict = districts[activeDistrictIdx] ?? districts[0]
  const activeSchool = activeDistrict.schools[activeSchoolIdx] ?? activeDistrict.schools[0]

  function handlePrevSchool(e: React.MouseEvent) {
    e.stopPropagation()
    const count = activeDistrict.schools.length
    setActiveSchoolIdx((prev) => (prev - 1 + count) % count)
  }

  function handleNextSchool(e: React.MouseEvent) {
    e.stopPropagation()
    const count = activeDistrict.schools.length
    setActiveSchoolIdx((prev) => (prev + 1) % count)
  }

  function handleSwitchDistrict(idx: number) {
    if (idx === activeDistrictIdx) return
    setActiveDistrictIdx(idx)
    setActiveSchoolIdx(0)
  }

  function handleExploreGallery() {
    onClose()
    onOpenGallery?.()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeSchool.name} — ${activeDistrict.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1829]/82 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:p-5 lg:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[1320px]"
      >
        {/* Top-Right Controls: Close Button + Explore Gallery Button on its right */}
        <div className="mb-3 flex items-center justify-end gap-2.5 px-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close school preview"
            title="Close"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-all duration-200 hover:bg-white hover:text-[#17243a]"
          >
            <X className="h-5 w-5" />
          </button>

          {onOpenGallery && (
            <button
              type="button"
              onClick={handleExploreGallery}
              className="group inline-flex items-center gap-2 rounded-full bg-[#f08a18] py-2 pr-3 pl-4 font-heading text-xs font-bold text-white shadow-lg shadow-[#f08a18]/25 transition-all duration-200 hover:bg-[#f9a21a] hover:text-[#17243a]"
            >
              <Images className="h-3.5 w-3.5" />
              <span>Explore Gallery</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          )}
        </div>

        {/* Desktop & Tablet Persistent-Node Liquid Accordion Stage */}
        <div className="hidden h-[580px] w-full items-center gap-2.5 md:flex lg:h-[645px] lg:gap-3">
          {districts.map((district, idx) => {
            const isExpanded = idx === activeDistrictIdx
            const distFromActive = Math.abs(idx - activeDistrictIdx)
            const targetHeight = isExpanded
              ? '100%'
              : distFromActive === 1
                ? '86%'
                : distFromActive === 2
                  ? '81%'
                  : '77%'

            return (
              <div
                key={district.key}
                role={isExpanded ? undefined : 'button'}
                tabIndex={isExpanded ? undefined : 0}
                aria-label={isExpanded ? undefined : `Switch to ${district.name}`}
                title={isExpanded ? undefined : `Switch to ${district.name}`}
                onClick={() => {
                  if (!isExpanded) handleSwitchDistrict(idx)
                }}
                onKeyDown={(e) => {
                  if (!isExpanded && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault()
                    handleSwitchDistrict(idx)
                  }
                }}
                style={{
                  flexGrow: isExpanded ? 1 : 0,
                  flexShrink: isExpanded ? 1 : 0,
                  flexBasis: isExpanded ? '0%' : '48px',
                  height: targetHeight,
                  borderRadius: isExpanded ? '30px' : '9999px',
                  transition:
                    'flex-grow 680ms cubic-bezier(0.22, 1, 0.36, 1), flex-basis 680ms cubic-bezier(0.22, 1, 0.36, 1), height 680ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 680ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 500ms ease',
                }}
                className={`group relative min-w-0 overflow-hidden bg-[#17243a] ring-1 ring-white/15 will-change-[flex-grow,flex-basis,height,border-radius] ${
                  isExpanded
                    ? 'shadow-[0_32px_90px_-24px_rgba(0,0,0,0.68)]'
                    : 'cursor-pointer shadow-lg hover:ring-white/40'
                }`}
              >
                {/* School Photo Layer (smoothly crossfades between schools when expanded) */}
                {district.schools.map((school, sIdx) => {
                  const isVisible = isExpanded ? sIdx === activeSchoolIdx : sIdx === 0
                  return (
                    <div
                      key={school.name}
                      aria-hidden={!isVisible}
                      className={`absolute inset-0 transition-all duration-700 ease-out ${
                        isVisible
                          ? 'z-10 scale-100 opacity-100'
                          : 'z-0 scale-[1.04] opacity-0'
                      }`}
                    >
                      <ShimmerImage
                        src={school.img}
                        alt={`${school.name} — ${district.name}`}
                        toneKey={`lightbox-desktop-${district.key}-${school.name}`}
                        onError={undefined}
                        className={`h-full w-full object-cover transition-all duration-700 ease-out ${
                          isExpanded
                            ? 'brightness-100'
                            : 'brightness-75 group-hover:scale-105 group-hover:brightness-95'
                        }`}
                      />
                    </div>
                  )
                })}

                {/* Bottom Gradient Scrim */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/35 to-transparent transition-all duration-500 ${
                    isExpanded ? 'h-48 opacity-100' : 'h-32 opacity-90'
                  }`}
                />

                {/* Expanded-Only Top-Right School Progress Dots */}
                <div
                  className={`absolute top-5 right-6 z-20 flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur-md transition-all duration-500 ${
                    isExpanded
                      ? 'translate-y-0 opacity-100 delay-200'
                      : 'pointer-events-none -translate-y-2 opacity-0'
                  }`}
                >
                  {district.schools.map((school, sIdx) => {
                    const isCurrentSchool = sIdx === activeSchoolIdx
                    return (
                      <button
                        key={school.name}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveSchoolIdx(sIdx)
                        }}
                        aria-label={`View ${school.name}`}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          isCurrentSchool ? 'w-7 bg-[#f9a21a]' : 'w-2 bg-white/50 hover:bg-white'
                        }`}
                      />
                    )
                  })}
                </div>

                {/* Expanded-Only Bottom Bar: School Details (Left) + School Switch Arrows (Right) */}
                <div
                  className={`absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-6 p-6 transition-all duration-500 lg:p-8 ${
                    isExpanded
                      ? 'translate-y-0 opacity-100 delay-200'
                      : 'pointer-events-none translate-y-4 opacity-0'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-lg ring-2 ring-white/30">
                      <ShimmerImage
                        src={district.logo}
                        alt={`${district.name} logo`}
                        fallbackVariant="logo"
                        minDelayMs={0}
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-editorial text-xl font-semibold text-white drop-shadow-sm lg:text-[26px]">
                        {activeSchool.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-white/85 lg:text-[14px]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f9a21a]" />
                        <span className="truncate">
                          {district.name} • {activeSchool.community}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Bottom-Right Arrows to Switch Between Schools Within This District */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handlePrevSchool}
                      aria-label="Previous school in this district"
                      title="Previous school in this district"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#17243a] shadow-lg transition-all duration-200 hover:scale-105 hover:bg-[#f08a18] hover:text-white active:scale-95"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextSchool}
                      aria-label="Next school in this district"
                      title="Next school in this district"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#17243a] shadow-lg transition-all duration-200 hover:scale-105 hover:bg-[#f08a18] hover:text-white active:scale-95"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* Collapsed-Only Vertical District Label on Hover + Bottom Compact Logo Medallion */}
                <div
                  className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 ${
                    isExpanded ? 'opacity-0' : 'opacity-100 delay-150'
                  }`}
                >
                  <span className="writing-vertical absolute top-5 left-1/2 -translate-x-1/2 font-heading text-[10px] font-bold tracking-[0.14em] text-white/0 uppercase transition-all duration-300 group-hover:text-white/95">
                    {district.short}
                  </span>

                  <span
                    className="absolute bottom-2.5 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-white p-1 shadow-lg transition-transform duration-300 group-hover:scale-110"
                    style={{
                      boxShadow: '0 0 0 2px #ffffff, 0 4px 12px rgba(0,0,0,0.45)',
                    }}
                  >
                    <ShimmerImage
                      src={district.logo}
                      alt={`${district.short} logo`}
                      fallbackVariant="logo"
                      minDelayMs={0}
                      className="h-full w-full object-contain"
                    />
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Mobile Layout (< md): Large Expanded Card + Compact District Crest Strip */}
        <div className="md:hidden">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[26px] bg-[#17243a] shadow-2xl ring-1 ring-white/15">
            {activeDistrict.schools.map((school, sIdx) => {
              const isCurrent = sIdx === activeSchoolIdx
              return (
                <div
                  key={school.name}
                  className={`absolute inset-0 transition-all duration-500 ease-out ${
                    isCurrent ? 'z-10 opacity-100' : 'z-0 opacity-0'
                  }`}
                >
                  <ShimmerImage
                    src={school.img}
                    alt={`${school.name} — ${activeDistrict.name}`}
                    toneKey={`lightbox-mobile-${activeDistrict.key}-${school.name}`}
                    onError={undefined}
                    className="h-full w-full object-cover"
                  />
                </div>
              )
            })}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-md">
                  <img
                    src={activeDistrict.logo}
                    alt={activeDistrict.short}
                    className="h-full w-full object-contain"
                  />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-editorial text-base font-semibold text-white">
                    {activeSchool.name}
                  </h3>
                  <p className="truncate text-[11.5px] text-white/80">
                    {activeDistrict.short} • {activeSchool.community}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevSchool}
                  aria-label="Previous school"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17243a] shadow-md"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSchool}
                  aria-label="Next school"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17243a] shadow-md"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-1">
            {districts.map((district, idx) => {
              const isExpanded = idx === activeDistrictIdx
              return (
                <button
                  key={district.key}
                  type="button"
                  onClick={() => handleSwitchDistrict(idx)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-semibold transition-all ${
                    isExpanded
                      ? 'border-white bg-white text-[#17243a]'
                      : 'border-white/20 bg-white/10 text-white/85'
                  }`}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white p-0.5">
                    <ShimmerImage
                      src={district.logo}
                      alt={district.short}
                      fallbackVariant="logo"
                      minDelayMs={0}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span>{district.short}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

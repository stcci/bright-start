import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, MapPin, Pause, Play } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { useDirectory } from '@/data/useDirectory'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'
import type { SchoolLightboxTarget } from '@/components/brightstart/SchoolLightboxModal'

interface CoastalDistrictsSectionProps {
  onOpenLightbox: (target: SchoolLightboxTarget) => void
}

const SLIDE_INTERVAL_MS = 4500

export function CoastalDistrictsSection({ onOpenLightbox }: CoastalDistrictsSectionProps) {
  const { districts } = useDirectory()
  const [cursor, setCursor] = useState({ districtIdx: 0, schoolIdx: 0 })
  const [isPlaying, setIsPlaying] = useState(true)
  const mobileStripRef = useRef<HTMLDivElement>(null)
  const mobilePillRefs = useRef<(HTMLButtonElement | null)[]>([])

  const activeDistrictIdx = cursor.districtIdx
  const activeSchoolIdx = cursor.schoolIdx
  const activeDistrict = districts[activeDistrictIdx] ?? districts[0]
  const activeSchool = activeDistrict.schools[activeSchoolIdx] ?? activeDistrict.schools[0]

  useEffect(() => {
    const container = mobileStripRef.current
    const activePill = mobilePillRefs.current[activeDistrictIdx]
    if (!container || !activePill || container.offsetParent === null) return

    const targetLeft =
      activePill.offsetLeft - container.clientWidth / 2 + activePill.clientWidth / 2
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }, [activeDistrictIdx])

  useEffect(() => {
    if (!isPlaying) return

    const timer = window.setTimeout(() => {
      setCursor((prev) => {
        const currentDistrict = districts[prev.districtIdx] ?? districts[0]
        const nextSchoolIdx = prev.schoolIdx + 1

        if (nextSchoolIdx < currentDistrict.schools.length) {
          return { districtIdx: prev.districtIdx, schoolIdx: nextSchoolIdx }
        }

        // Finished all schools in this district -> advance to the next district (looping back to 0)
        return {
          districtIdx: (prev.districtIdx + 1) % districts.length,
          schoolIdx: 0,
        }
      })
    }, SLIDE_INTERVAL_MS)

    return () => window.clearTimeout(timer)
  }, [cursor, isPlaying, districts])

  function handleSelectDistrict(idx: number) {
    setCursor({ districtIdx: idx, schoolIdx: 0 })
  }

  function handleSelectSchoolIdx(idx: number) {
    setCursor((prev) => ({ districtIdx: prev.districtIdx, schoolIdx: idx }))
  }

  function handlePrevSlide() {
    setCursor((prev) => {
      if (prev.schoolIdx > 0) {
        return { districtIdx: prev.districtIdx, schoolIdx: prev.schoolIdx - 1 }
      }
      const prevDistrictIdx = (prev.districtIdx - 1 + districts.length) % districts.length
      const prevDistrict = districts[prevDistrictIdx] ?? districts[0]
      return {
        districtIdx: prevDistrictIdx,
        schoolIdx: Math.max(0, prevDistrict.schools.length - 1),
      }
    })
  }

  function handleNextSlide() {
    setCursor((prev) => {
      const currentDistrict = districts[prev.districtIdx] ?? districts[0]
      if (prev.schoolIdx + 1 < currentDistrict.schools.length) {
        return { districtIdx: prev.districtIdx, schoolIdx: prev.schoolIdx + 1 }
      }
      return {
        districtIdx: (prev.districtIdx + 1) % districts.length,
        schoolIdx: 0,
      }
    })
  }

  // Percentage height for the animated vertical progress spine on the left list
  const spineProgressPct =
    districts.length > 1 ? Math.round((activeDistrictIdx / (districts.length - 1)) * 100) : 100

  return (
    <>
      {/* Mobile Showcase (< md): Compact District Rail + Unified Photo & School Card */}
      <div className="md:hidden">
        {/* Horizontal Scrollable District Pill Strip */}
        <div
          ref={mobileStripRef}
          role="group"
          aria-label="Coastal districts"
          className="bs-scrollbar-hidden -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-2"
        >
          {districts.map((district, idx) => {
            const isActive = idx === activeDistrictIdx
            return (
              <button
                key={district.key}
                ref={(el) => {
                  mobilePillRefs.current[idx] = el
                }}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectDistrict(idx)}
                className={`bs-tactile flex shrink-0 items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-[13px] ${
                  isActive
                    ? 'border-[#17243a] bg-[#17243a] font-bold text-white shadow-[0_10px_22px_-10px_rgba(23,36,58,0.45)]'
                    : 'border-[#e5e3dc] bg-white font-semibold text-[#334155] hover:border-[#cbd5e1] hover:text-[#17243a]'
                }`}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-xs"
                  style={
                    isActive
                      ? { boxShadow: `0 0 0 2px ${district.accent}` }
                      : undefined
                  }
                >
                  <ShimmerImage
                    src={district.logo}
                    alt={`${district.name} official logo`}
                    fallbackVariant="logo"
                    minDelayMs={0}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </span>
                <span className="whitespace-nowrap">{district.short}</span>
              </button>
            )
          })}
        </div>

        {/* Unified Photo Showcase Card with Integrated School & District Overlay */}
        <div className="relative mt-2.5 overflow-hidden rounded-[22px] bg-[#17243a] shadow-[0_24px_56px_-22px_rgba(23,36,58,0.34)] aspect-[6/5]">
          {activeDistrict.schools.map((school, idx) => {
            const isCurrent = idx === activeSchoolIdx
            return (
              <div
                key={`${activeDistrict.key}-${school.name}`}
                aria-hidden={!isCurrent}
                onClick={() =>
                  onOpenLightbox({ districtIdx: activeDistrictIdx, schoolIdx: activeSchoolIdx })
                }
                className={`absolute inset-0 cursor-zoom-in transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-opacity motion-reduce:duration-200 ${
                  isCurrent
                    ? 'z-10 scale-100 opacity-100'
                    : 'z-0 scale-[1.04] opacity-0 motion-reduce:scale-100'
                }`}
              >
                <ShimmerImage
                  src={school.img}
                  alt={`${school.name} in ${activeDistrict.name}`}
                  toneKey={`mobile-${activeDistrict.key}-${school.name}`}
                  className="h-full w-full object-cover"
                />
              </div>
            )
          })}

          {/* Top Bar inside Photo: Active Counter + Play/Pause & Expand */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#17243a]/78 px-3 py-1.5 text-[12px] font-bold text-white backdrop-blur-md">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeDistrict.accent }}
              />
              <span className="tabular-nums">
                {String(activeSchoolIdx + 1).padStart(2, '0')} /{' '}
                {String(activeDistrict.schools.length).padStart(2, '0')}
              </span>
              <span className="text-white/50">•</span>
              <span className="truncate">{activeDistrict.short}</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? 'Pause school slideshow' : 'Play school slideshow'}
                className="bs-tactile flex h-9 w-9 items-center justify-center rounded-full bg-[#17243a]/78 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a]"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({ districtIdx: activeDistrictIdx, schoolIdx: activeSchoolIdx })
                }
                aria-label={`Inspect ${activeSchool.name} photo`}
                className="bs-tactile flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17243a] shadow-md hover:bg-[#f08a18] hover:text-white"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom Readability Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-[#0f172a]/92 via-[#0f172a]/52 to-transparent"
          />

          {/* Bottom School Title + School Switcher Controls */}
          <div className="absolute inset-x-0 bottom-0 z-20 p-4">
            <p className="flex items-center gap-1.5 text-[11.5px] font-bold tracking-[0.08em] text-white/85 uppercase">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f9a21a]" />
              <span className="truncate">{activeSchool.community}</span>
            </p>
            <h4 className="mt-1 line-clamp-2 font-editorial text-[19px] leading-snug font-semibold text-white">
              {activeSchool.name}
            </h4>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeDistrict.schools.map((school, idx) => {
                  const isCurrent = idx === activeSchoolIdx
                  return (
                    <button
                      key={school.name}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => handleSelectSchoolIdx(idx)}
                      className={`bs-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold backdrop-blur-md ${
                        isCurrent
                          ? 'bg-white text-[#17243a] shadow-sm'
                          : 'bg-white/18 text-white hover:bg-white/30'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: isCurrent
                            ? activeDistrict.accent
                            : 'rgba(255,255,255,0.65)',
                        }}
                      />
                      <span>School 0{idx + 1}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous school"
                  className="bs-tactile flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next school"
                  className="bs-tactile flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Active District Context Bar below Card */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-[18px] border border-[#e5e3dc] bg-white px-3.5 py-2.5 shadow-[0_10px_26px_-18px_rgba(23,36,58,0.22)]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white p-1"
              style={{
                boxShadow: `0 0 0 1.5px ${activeDistrict.accent}`,
              }}
            >
              <ShimmerImage
                src={activeDistrict.logo}
                alt={`${activeDistrict.name} official logo`}
                fallbackVariant="logo"
                minDelayMs={0}
                className="h-full w-full object-contain"
                loading="lazy"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-[13.5px] font-bold text-[#17243a]">
                {activeDistrict.name}
              </p>
              <p className="truncate text-[12px] text-[#64748b]">
                {activeDistrict.capital} • {activeDistrict.schools.length} Partner Schools
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[11.5px] font-semibold text-[#334155] tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${isPlaying ? 'animate-pulse motion-reduce:animate-none' : ''}`}
              style={{ backgroundColor: isPlaying ? activeDistrict.accent : '#94a3b8' }}
            />
            <span>
              {isPlaying
                ? `${String(activeDistrictIdx + 1).padStart(2, '0')}/${String(districts.length).padStart(2, '0')}`
                : 'Paused'}
            </span>
          </span>
        </div>
      </div>

      {/* Tablet & Desktop Layout (md+): Preserved Vertical Timeline + Overlapping Showcase */}
      <div className="hidden grid-cols-1 items-center gap-12 md:grid lg:grid-cols-12 lg:gap-10">
      {/* Left Column: Vertical Coastal District Timeline with Official Assembly Logos */}
      <ScrollReveal className="lg:col-span-5" distance={24}>
        <div className="relative space-y-2.5">
          {/* Vertical Dashed Connector Spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 bottom-7 left-[31px] border-l border-dashed border-[#cbd5e1]"
          />
          {/* Animated Colored Active Progress Spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 left-[31px] w-[2px] rounded-full transition-all duration-500 ease-out"
            style={{
              height: `calc((100% - 56px) * ${spineProgressPct / 100})`,
              backgroundColor: activeDistrict.accent,
            }}
          />

          {districts.map((district, idx) => {
            const isActive = idx === activeDistrictIdx
            return (
              <button
                key={district.key}
                type="button"
                onClick={() => handleSelectDistrict(idx)}
                className={`bs-tactile group relative flex w-full items-center gap-4 rounded-[20px] px-2.5 py-2.5 text-left ${
                  isActive
                    ? 'bg-white shadow-[0_14px_34px_-16px_rgba(23,36,58,0.18)] ring-1 ring-[#e7e5df]'
                    : 'hover:bg-white/65'
                }`}
              >
                {/* Circular District Official Crest Medallion */}
                <span
                  className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-1.5 transition-all duration-300 ${
                    isActive
                      ? 'scale-105 shadow-md'
                      : 'border border-[#e5e3dc] shadow-xs group-hover:scale-105'
                  }`}
                  style={
                    isActive
                      ? {
                          boxShadow: `0 0 0 2px #ffffff, 0 0 0 4px ${district.accent}, 0 10px 22px -8px ${district.accent}66`,
                        }
                      : undefined
                  }
                >
                  <ShimmerImage
                    src={district.logo}
                    alt={`${district.name} official logo`}
                    fallbackVariant="logo"
                    minDelayMs={0}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </span>

                {/* District Name + Capital & Partner School Count */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`truncate font-heading text-[16.5px] tracking-[-0.01em] transition-colors ${
                        isActive
                          ? 'font-extrabold text-[#17243a]'
                          : 'font-bold text-[#334155] group-hover:text-[#17243a]'
                      }`}
                    >
                      {district.name}
                    </h3>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[14px] text-[#64748b]">
                    <span className="truncate">{district.capital}</span>
                    <span className="text-[#cbd5e1]">•</span>
                    <span
                      className="shrink-0 font-semibold"
                      style={isActive ? { color: district.accent } : undefined}
                    >
                      {district.schools.length} Schools
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </ScrollReveal>

      {/* Right Column: Overlapping Floating School Info Ribbon + Auto-Transitioning Showcase */}
      <ScrollReveal className="relative lg:col-span-7 lg:pt-8" delayMs={120} scale>
        {/* Top Overlapping Colored School Details Overlay Banner */}
        <div
          className="relative z-20 mb-4 flex flex-col gap-3 rounded-[20px] px-5 py-4 text-white shadow-[0_22px_48px_-14px_rgba(23,36,58,0.34)] transition-colors duration-500 sm:absolute sm:top-0 sm:right-8 sm:left-8 sm:mb-0 sm:flex-row sm:items-center sm:gap-6 sm:px-7 sm:py-5"
          style={{ backgroundColor: activeDistrict.accent }}
        >
          {/* Left Numeric School Index Block */}
          <div className="flex shrink-0 items-center gap-3 pr-2 sm:border-r sm:border-white/25 sm:pr-6">
            <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.03em] tabular-nums sm:text-[40px]">
              0{activeSchoolIdx + 1}
            </span>
            <div className="text-[12px] leading-[1.35] font-bold tracking-[0.1em] text-white/90 uppercase">
              <span className="block">OF 0{activeDistrict.schools.length}</span>
              <span className="block">SCHOOLS</span>
            </div>
          </div>

          {/* Right Active School Details */}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold tracking-[0.1em] text-white/90 uppercase">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {activeDistrict.short} • {activeSchool.community}
              </span>
            </p>
            <h4 className="mt-1 line-clamp-1 font-editorial text-[20px] leading-snug font-semibold text-white sm:text-[22px]">
              {activeSchool.name}
            </h4>
          </div>
        </div>

        {/* Large Rounded School Photo Transition Frame (click image or View Full to enlarge) */}
        <div className="relative overflow-hidden rounded-[26px] bg-[#17243a] shadow-[0_26px_64px_-24px_rgba(23,36,58,0.28)] aspect-[4/3] sm:mt-6 sm:aspect-[16/10.5]">
          {activeDistrict.schools.map((school, idx) => {
            const isCurrent = idx === activeSchoolIdx
            return (
              <div
                key={`${activeDistrict.key}-${school.name}`}
                aria-hidden={!isCurrent}
                onClick={() =>
                  onOpenLightbox({ districtIdx: activeDistrictIdx, schoolIdx: activeSchoolIdx })
                }
                className={`absolute inset-0 cursor-zoom-in transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-opacity motion-reduce:duration-200 ${
                  isCurrent
                    ? 'z-10 scale-100 opacity-100'
                    : 'z-0 scale-[1.04] opacity-0 motion-reduce:scale-100'
                }`}
              >
                <ShimmerImage
                  src={school.img}
                  alt={`${school.name} in ${activeDistrict.name}`}
                  toneKey={`${activeDistrict.key}-${school.name}`}
                  className="h-full w-full object-cover"
                />
              </div>
            )
          })}

          {/* Subtle Bottom Readability Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#17243a]/75 via-[#17243a]/25 to-transparent"
          />

          {/* Bottom-Left School Switcher Pills + Playback Status */}
          <div className="absolute right-18 bottom-5 left-5 z-20 flex flex-wrap items-center gap-2">
            {activeDistrict.schools.map((school, idx) => {
              const isCurrent = idx === activeSchoolIdx
              return (
                <button
                  key={school.name}
                  type="button"
                  onClick={() => handleSelectSchoolIdx(idx)}
                  className={`bs-tactile inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-semibold backdrop-blur-md ${
                    isCurrent
                      ? 'bg-white text-[#17243a] shadow-md'
                      : 'bg-[#17243a]/60 text-white/95 hover:bg-[#17243a]/85'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: isCurrent ? activeDistrict.accent : 'rgba(255,255,255,0.6)',
                    }}
                  />
                  <span className="max-w-[160px] truncate sm:max-w-[200px]">
                    School 0{idx + 1}
                  </span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() =>
                onOpenLightbox({ districtIdx: activeDistrictIdx, schoolIdx: activeSchoolIdx })
              }
              aria-label={`Inspect ${activeSchool.name} photo`}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#17243a]/60 px-4 py-2 text-[13.5px] font-semibold text-white/95 backdrop-blur-md hover:bg-white hover:text-[#17243a]"
            >
              <Maximize2 className="h-4 w-4" />
              <span className="hidden sm:inline">View Full</span>
            </button>
          </div>

          {/* Bottom-Right Circular White Pause / Play Toggle Button */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Pause school slideshow' : 'Play school slideshow'}
            title={isPlaying ? 'Pause transitioning between schools' : 'Resume transitioning between schools'}
            className="bs-tactile absolute right-5 bottom-5 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#17243a] shadow-lg hover:scale-105 hover:bg-[#f08a18] hover:text-white"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>
        </div>

        {/* Subtle District Footer Caption below the Showcase Frame */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[14px] text-[#64748b]">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${isPlaying ? 'animate-pulse' : ''}`}
              style={{ backgroundColor: isPlaying ? activeDistrict.accent : '#94a3b8' }}
            />
            <span className="font-semibold text-[#334155]">
              {isPlaying
                ? `District 0${activeDistrictIdx + 1} of 0${districts.length} • Auto-touring all 7 coastal districts`
                : `Paused on ${activeSchool.name}`}
            </span>
          </div>
          <span className="font-medium text-[#94a3b8]">
            Western Region • Ghana
          </span>
        </div>
      </ScrollReveal>
      </div>
    </>
  )
}

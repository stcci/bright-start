import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, MapPin, Pause, Play } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import type { District } from '@/data/brightstart'
import { useDirectory } from '@/data/useDirectory'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'
import type { SchoolLightboxTarget } from '@/components/brightstart/SchoolLightboxModal'

interface CoastalDistrictsSectionProps {
  onOpenLightbox: (target: SchoolLightboxTarget) => void
}

interface SchoolShowcaseCardProps {
  activeDistrict: District
  activeDistrictIdx: number
  activeSchoolIdx: number
  isPlaying: boolean
  variant: 'mobile' | 'desktop'
  onTogglePlay: () => void
  onSelectSchool: (idx: number) => void
  onPrevSlide: () => void
  onNextSlide: () => void
  onOpenLightbox: (target: SchoolLightboxTarget) => void
}

const SLIDE_INTERVAL_MS = 4500

function SchoolShowcaseCard({
  activeDistrict,
  activeDistrictIdx,
  activeSchoolIdx,
  isPlaying,
  variant,
  onTogglePlay,
  onSelectSchool,
  onPrevSlide,
  onNextSlide,
  onOpenLightbox,
}: SchoolShowcaseCardProps) {
  const activeSchool = activeDistrict.schools[activeSchoolIdx] ?? activeDistrict.schools[0]
  const isDesktop = variant === 'desktop'

  return (
    <div
      className={`relative overflow-hidden bg-[#17243a] ${
        isDesktop
          ? 'aspect-[4/3] rounded-[26px] shadow-[0_26px_64px_-24px_rgba(23,36,58,0.28)] sm:aspect-[16/10.5]'
          : 'mt-2.5 aspect-[6/5] rounded-[22px] shadow-[0_24px_56px_-22px_rgba(23,36,58,0.34)]'
      }`}
    >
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
              toneKey={`${variant}-${activeDistrict.key}-${school.name}`}
              className="h-full w-full object-cover"
            />
          </div>
        )
      })}

      {/* Top Bar inside Photo: Active Counter + Play/Pause & Expand */}
      <div
        className={`pointer-events-none absolute z-20 flex items-center justify-between gap-2 ${
          isDesktop ? 'inset-x-5 top-5' : 'inset-x-3 top-3'
        }`}
      >
        <div
          className={`inline-flex items-center gap-2 rounded-full bg-[#17243a]/78 font-bold text-white backdrop-blur-md ${
            isDesktop ? 'px-3.5 py-1.5 text-[12.5px]' : 'px-3 py-1.5 text-[12px]'
          }`}
        >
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
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause school slideshow' : 'Play school slideshow'}
            title={
              isPlaying
                ? 'Pause transitioning between schools'
                : 'Resume transitioning between schools'
            }
            className={`bs-tactile flex items-center justify-center rounded-full bg-[#17243a]/78 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a] ${
              isDesktop ? 'h-10 w-10' : 'h-9 w-9'
            }`}
          >
            {isPlaying ? (
              <Pause className={isDesktop ? 'h-4 w-4 fill-current' : 'h-3.5 w-3.5 fill-current'} />
            ) : (
              <Play
                className={
                  isDesktop ? 'ml-0.5 h-4 w-4 fill-current' : 'ml-0.5 h-3.5 w-3.5 fill-current'
                }
              />
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenLightbox({ districtIdx: activeDistrictIdx, schoolIdx: activeSchoolIdx })
            }
            aria-label={`Inspect ${activeSchool.name} photo`}
            className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-full bg-white font-semibold text-[#17243a] shadow-md hover:bg-[#f08a18] hover:text-white ${
              isDesktop ? 'h-10 px-4 text-[13px]' : 'h-9 w-9'
            }`}
          >
            <Maximize2 className={isDesktop ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
            {isDesktop && <span>View Full</span>}
          </button>
        </div>
      </div>

      {/* Bottom Readability Gradient */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0f172a]/92 via-[#0f172a]/52 to-transparent ${
          isDesktop ? 'h-52' : 'h-44'
        }`}
      />

      {/* Bottom School Title + School Switcher Controls */}
      <div className={`absolute inset-x-0 bottom-0 z-20 ${isDesktop ? 'p-6' : 'p-4'}`}>
        <p
          className={`flex items-center gap-1.5 font-bold tracking-[0.08em] text-white/85 uppercase ${
            isDesktop ? 'text-[12px]' : 'text-[11.5px]'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f9a21a]" />
          <span className="truncate">{activeSchool.community}</span>
        </p>
        <h4
          className={`mt-1 line-clamp-2 font-editorial leading-snug font-semibold text-white ${
            isDesktop ? 'text-[23px] lg:text-[26px]' : 'text-[19px]'
          }`}
        >
          {activeSchool.name}
        </h4>

        <div className={`flex items-center justify-between gap-2 ${isDesktop ? 'mt-4' : 'mt-3'}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeDistrict.schools.map((school, idx) => {
              const isCurrent = idx === activeSchoolIdx
              return (
                <button
                  key={school.name}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => onSelectSchool(idx)}
                  className={`bs-tactile inline-flex items-center gap-1.5 rounded-full font-semibold backdrop-blur-md ${
                    isDesktop ? 'px-4 py-2 text-[13px]' : 'px-3 py-1.5 text-[12px]'
                  } ${
                    isCurrent
                      ? 'bg-white text-[#17243a] shadow-sm'
                      : 'bg-white/18 text-white hover:bg-white/30'
                  }`}
                >
                  <span
                    className={`rounded-full ${isDesktop ? 'h-2 w-2' : 'h-1.5 w-1.5'}`}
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
              onClick={onPrevSlide}
              aria-label="Previous school"
              className={`bs-tactile flex items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a] ${
                isDesktop ? 'h-9 w-9' : 'h-8 w-8'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNextSlide}
              aria-label="Next school"
              className={`bs-tactile flex items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-md hover:bg-white hover:text-[#17243a] ${
                isDesktop ? 'h-9 w-9' : 'h-8 w-8'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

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
        <SchoolShowcaseCard
          activeDistrict={activeDistrict}
          activeDistrictIdx={activeDistrictIdx}
          activeSchoolIdx={activeSchoolIdx}
          isPlaying={isPlaying}
          variant="mobile"
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onSelectSchool={handleSelectSchoolIdx}
          onPrevSlide={handlePrevSlide}
          onNextSlide={handleNextSlide}
          onOpenLightbox={onOpenLightbox}
        />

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

      {/* Right Column: Auto-Transitioning Showcase with Integrated School Details */}
      <ScrollReveal className="relative lg:col-span-7" delayMs={120} scale>
        <SchoolShowcaseCard
          activeDistrict={activeDistrict}
          activeDistrictIdx={activeDistrictIdx}
          activeSchoolIdx={activeSchoolIdx}
          isPlaying={isPlaying}
          variant="desktop"
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onSelectSchool={handleSelectSchoolIdx}
          onPrevSlide={handlePrevSlide}
          onNextSlide={handleNextSlide}
          onOpenLightbox={onOpenLightbox}
        />

        {/* Subtle District Footer Caption below the Showcase Frame */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[14px] text-[#64748b]">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${isPlaying ? 'animate-pulse motion-reduce:animate-none' : ''}`}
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

import { useEffect, useState } from 'react'
import { Maximize2, MapPin, Pause, Play } from 'lucide-react'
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

  const activeDistrictIdx = cursor.districtIdx
  const activeSchoolIdx = cursor.schoolIdx
  const activeDistrict = districts[activeDistrictIdx] ?? districts[0]
  const activeSchool = activeDistrict.schools[activeSchoolIdx] ?? activeDistrict.schools[0]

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

  function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement>) {
    const target = e.currentTarget
    if (!target.dataset.fallbackApplied) {
      target.dataset.fallbackApplied = 'true'
      target.src = '/teach.png'
    }
  }

  // Percentage height for the animated vertical progress spine on the left list
  const spineProgressPct =
    districts.length > 1 ? Math.round((activeDistrictIdx / (districts.length - 1)) * 100) : 100

  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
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
                  <img
                    src={district.logo}
                    alt={`${district.name} official logo`}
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
                className={`absolute inset-0 cursor-zoom-in transition-all duration-700 ease-out ${
                  isCurrent ? 'z-10 scale-100 opacity-100' : 'z-0 scale-[1.04] opacity-0'
                }`}
              >
                <ShimmerImage
                  src={school.img}
                  alt={`${school.name} in ${activeDistrict.name}`}
                  toneKey={`${activeDistrict.key}-${school.name}`}
                  onError={handleImageFallback}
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
  )
}

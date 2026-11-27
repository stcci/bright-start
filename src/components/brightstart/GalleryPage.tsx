import { useMemo, useState } from 'react'
import { MapPin, Maximize2 } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { useDirectory } from '@/data/useDirectory'
import type { SchoolLightboxTarget } from '@/components/brightstart/SchoolLightboxModal'

interface GalleryPageProps {
  onOpenLightbox: (target: SchoolLightboxTarget) => void
}

function handleImageFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const target = e.currentTarget
  if (!target.dataset.fallbackApplied) {
    target.dataset.fallbackApplied = 'true'
    target.src = '/teach.png'
  }
}

export function GalleryPage({ onOpenLightbox }: GalleryPageProps) {
  const { districts } = useDirectory()
  const [selectedDistrictKey, setSelectedDistrictKey] = useState<string>('all')

  const totalSchools = useMemo(
    () => districts.reduce((sum, district) => sum + district.schools.length, 0),
    [districts]
  )

  const visibleSchools = useMemo(
    () =>
      districts.flatMap((district, districtIdx) => {
        if (selectedDistrictKey !== 'all' && district.key !== selectedDistrictKey) {
          return []
        }
        return district.schools.map((school, schoolIdx) => ({
          district,
          districtIdx,
          school,
          schoolIdx,
        }))
      }),
    [districts, selectedDistrictKey]
  )

  return (
    <section
      aria-labelledby="gallery-page-title"
      className="min-h-[calc(100vh-140px)] bg-[#f6f6f3] px-4 pt-10 pb-20 sm:px-6 sm:pt-14 sm:pb-24 lg:px-8 lg:pt-16"
    >
      <div className="mx-auto max-w-[1380px]">
        {/* Clean Editorial Gallery Header */}
        <header className="mb-10 flex flex-col justify-between gap-6 border-b border-[#e5e3dc] pb-9 lg:flex-row lg:items-end">
          <div>
            <h1
              id="gallery-page-title"
              className="font-heading text-[36px] leading-[1.08] font-bold tracking-[-0.03em] text-[#17243a] sm:text-[46px] lg:text-[54px]"
            >
              Partner Schools <span className="text-[#f08a18]">Gallery</span>
            </h1>
          </div>
          <p className="max-w-[440px] text-[15px] leading-[1.7] text-[#475569]">
            Explore every participating public school across the seven coastal districts supported by
            the Bright Start Project. Click any photo to inspect in full screen.
          </p>
        </header>

        {/* District Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter gallery by coastal district"
          className="mb-9 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedDistrictKey === 'all'}
            onClick={() => setSelectedDistrictKey('all')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              selectedDistrictKey === 'all'
                ? 'bg-[#17243a] text-white shadow-sm'
                : 'border border-[#e5e3dc] bg-white text-[#475569] hover:border-[#17243a]/30 hover:text-[#17243a]'
            }`}
          >
            <span>All Districts</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                selectedDistrictKey === 'all'
                  ? 'bg-white/15 text-white'
                  : 'bg-[#f4f2ec] text-[#64748b]'
              }`}
            >
              {totalSchools}
            </span>
          </button>

          {districts.map((district) => {
            const isActive = selectedDistrictKey === district.key
            return (
              <button
                key={district.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedDistrictKey(district.key)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#17243a] text-white shadow-sm'
                    : 'border border-[#e5e3dc] bg-white text-[#475569] hover:border-[#17243a]/30 hover:text-[#17243a]'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5">
                  <img
                    src={district.logo}
                    alt=""
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </span>
                <span>{district.short}</span>
              </button>
            )
          })}
        </div>

        {/* Partner Schools Photo Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSchools.map(({ district, districtIdx, school, schoolIdx }) => (
            <button
              key={`${district.key}-${school.name}`}
              type="button"
              onClick={() => onOpenLightbox({ districtIdx, schoolIdx })}
              className="group flex flex-col overflow-hidden rounded-[24px] border border-[#e7e5df] bg-white text-left shadow-[0_14px_40px_-28px_rgba(23,36,58,0.14)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_54px_-24px_rgba(23,36,58,0.2)]"
            >
              <div className="relative aspect-[16/10.5] w-full overflow-hidden bg-[#ebe8e0]">
                <ShimmerImage
                  src={school.img}
                  alt={`${school.name} — ${district.name}`}
                  toneKey={`gallerypage-${district.key}-${school.name}`}
                  onError={handleImageFallback}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#17243a]/55 via-[#17243a]/10 to-transparent opacity-80 transition-opacity group-hover:opacity-100"
                />

                {/* Top-Left District Crest Pill */}
                <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-white/95 py-1 pr-3 pl-1.5 text-[11px] font-bold text-[#17243a] shadow-sm backdrop-blur-md">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5">
                    <img
                      src={district.logo}
                      alt=""
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </span>
                  <span>{district.short}</span>
                </span>

                {/* Bottom-Right Inspect Icon */}
                <span className="absolute right-3.5 bottom-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#17243a] shadow-md transition-all duration-200 group-hover:bg-[#f08a18] group-hover:text-white">
                  <Maximize2 className="h-4 w-4" />
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#f08a18] uppercase">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{school.community}</span>
                  </p>
                  <h2 className="mt-1.5 font-heading text-[16px] leading-snug font-bold text-[#17243a] transition-colors group-hover:text-[#28458b]">
                    {school.name}
                  </h2>
                </div>
                <p className="mt-3 text-xs font-medium text-[#64748b]">{district.name}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

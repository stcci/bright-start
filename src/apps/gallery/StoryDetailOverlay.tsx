import { useRef, useState } from 'react'
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns2,
  FileText,
  Maximize2,
  Quote,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ShimmerImage, SplitTabOverlay, type SplitTabItem } from '@brightstart/ui'
import { BeforeAfterSlider } from '@/apps/gallery/BeforeAfterSlider'
import type { JourneyStoryItem, StoryMediaPhoto } from '@/apps/gallery/galleryData'

interface StoryDetailOverlayProps {
  story: JourneyStoryItem | null
  onClose: () => void
}

type StoryTabKey = 'overview' | 'before' | 'after' | 'compare' | 'narrative' | 'voices'

interface LightboxState {
  stage: 'Before' | 'After'
  photos: StoryMediaPhoto[]
  index: number
}

export function StoryDetailOverlay({ story, onClose }: StoryDetailOverlayProps) {
  if (!story) return null
  return <StoryDetailContent key={story.id} story={story} onClose={onClose} />
}

function StoryDetailContent({
  story,
  onClose,
}: {
  story: JourneyStoryItem
  onClose: () => void
}) {
  const [activeTab, setActiveTab] = useState<StoryTabKey>('overview')
  const [compareMode, setCompareMode] = useState<'slider' | 'split'>('slider')
  const [compareBeforeIdx, setCompareBeforeIdx] = useState(0)
  const [compareAfterIdx, setCompareAfterIdx] = useState(0)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)

  const beforePhotos: StoryMediaPhoto[] =
    story.beforeImages.length > 0
      ? story.beforeImages
      : [{ img: story.beforeImg, caption: story.beforeSummary, date: story.beforeDate }]

  const afterPhotos: StoryMediaPhoto[] =
    story.afterImages.length > 0
      ? story.afterImages
      : [{ img: story.afterImg, caption: story.afterSummary, date: story.afterDate }]

  const safeBeforeIdx = compareBeforeIdx % beforePhotos.length
  const safeAfterIdx = compareAfterIdx % afterPhotos.length
  const activeBeforePhoto = beforePhotos[safeBeforeIdx]
  const activeAfterPhoto = afterPhotos[safeAfterIdx]

  function stepBefore(direction: -1 | 1) {
    setCompareBeforeIdx((prev) => (prev + direction + beforePhotos.length) % beforePhotos.length)
  }

  function stepAfter(direction: -1 | 1) {
    setCompareAfterIdx((prev) => (prev + direction + afterPhotos.length) % afterPhotos.length)
  }

  const tabs: SplitTabItem<StoryTabKey>[] = [
    { key: 'overview', label: 'Overview', icon: FileText, activeIconClass: 'text-[#28458b]' },
    {
      key: 'before',
      label: 'Before',
      icon: Clock,
      badge: String(beforePhotos.length),
      activeIconClass: 'text-[#e58d0b]',
    },
    {
      key: 'after',
      label: 'After',
      icon: CheckCircle2,
      badge: String(afterPhotos.length),
      activeIconClass: 'text-[#0e6b40]',
    },
    { key: 'compare', label: 'Compare', icon: ArrowLeftRight, activeIconClass: 'text-[#28458b]' },
    {
      key: 'narrative',
      label: 'Full Story',
      icon: BookOpen,
      badge: '3',
      activeIconClass: 'text-[#28458b]',
    },
    {
      key: 'voices',
      label: story.quote ? 'Field Voice' : 'Impact Credits',
      icon: Quote,
      activeIconClass: 'text-[#e58d0b]',
    },
  ]

  const overviewRows: { label: string; value: string }[] = [
    { label: 'Partner school', value: story.schoolName },
    { label: 'District', value: story.districtName },
    { label: 'Community', value: story.community },
    { label: 'Category', value: story.storyCategory },
    { label: 'Project pillar', value: story.pillar },
    { label: 'Timeline', value: `${story.beforeDate} → ${story.afterDate}` },
    ...(story.impactMetric ? [{ label: 'Key impact', value: story.impactMetric }] : []),
    {
      label: 'Media uploaded',
      value: `${beforePhotos.length} before ${beforePhotos.length === 1 ? 'photo' : 'photos'} · ${afterPhotos.length} after ${afterPhotos.length === 1 ? 'photo' : 'photos'}`,
    },
    { label: 'Before snapshot', value: story.beforeSummary },
    { label: 'After snapshot', value: story.afterSummary },
  ]

  function stepLightbox(direction: -1 | 1) {
    setLightbox((prev) => {
      if (!prev) return null
      const nextIdx = (prev.index + direction + prev.photos.length) % prev.photos.length
      return { ...prev, index: nextIdx }
    })
  }

  return (
    <SplitTabOverlay
      kicker={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>{story.storyCategory}</span>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f08a18]" />
          <span className="text-[#28458b]/80">
            {story.beforeDate} – {story.afterDate}
          </span>
        </span>
      }
      title={story.title}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onClose={onClose}
      closeAriaLabel="Close story details"
      tabListAriaLabel="Story sections"
      headerActions={
        <>
          <span className="hidden items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-[#fafbfc] py-1.5 pr-3.5 pl-2.5 text-[13.5px] font-semibold text-[#334155] lg:inline-flex">
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white">
              <img src={story.districtLogo} alt="" className="h-full w-full object-contain" />
            </span>
            <span>{story.districtShort}</span>
          </span>

          {story.impactMetric && (
            <span className="hidden items-center gap-2 rounded-full border border-[#e5e7eb] bg-[#fafbfc] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#17243a] xl:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[#0e6b40]" />
              <span>{story.impactMetric}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`bs-tactile hidden items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-semibold sm:inline-flex ${
              activeTab === 'compare'
                ? 'border-[#28458b] bg-[#28458b] text-white shadow-[0_8px_18px_-8px_rgba(40,69,139,0.55)]'
                : 'border-[#dbe3f4] bg-[#f4f7fd] text-[#28458b] hover:border-[#28458b] hover:bg-[#28458b] hover:text-white'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Compare</span>
          </button>
        </>
      }
      portalOverlay={
        lightbox ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${lightbox.stage} photo preview`}
            className="bs-overlay-enter fixed inset-0 z-[60] flex items-center justify-center bg-[#0b1220]/75 p-4 backdrop-blur-sm sm:p-8"
          >
            <div className="bs-surface-enter flex max-h-[92dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[22px] border border-[#e5e7eb] bg-white shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-[#eff1f5] px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-3 py-1 text-[12px] font-extrabold tracking-[0.08em] uppercase ${
                      lightbox.stage === 'After'
                        ? 'bg-[#eaf7f0] text-[#0e6b40]'
                        : 'bg-[#fef3dc] text-[#e58d0b]'
                    }`}
                  >
                    {lightbox.stage}
                  </span>
                  <span className="text-[14px] font-semibold text-[#475569]">
                    {lightbox.index + 1} / {lightbox.photos.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  aria-label="Close photo preview"
                  className="bs-tactile inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#17243a] hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#dc2626]"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#f8fafc] p-4 sm:p-6">
                <ShimmerImage
                  src={lightbox.photos[lightbox.index]?.img}
                  alt={lightbox.photos[lightbox.index]?.caption ?? `${lightbox.stage} photo`}
                  toneKey={`story-lightbox-${lightbox.stage}-${lightbox.index}`}
                  wrapperClassName="relative flex max-h-[68dvh] min-h-[240px] w-full items-center justify-center overflow-hidden rounded-xl"
                  className="max-h-[68dvh] w-auto max-w-full rounded-xl object-contain shadow-sm"
                />

                {lightbox.photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepLightbox(-1)}
                      aria-label="Previous photo"
                      className="bs-tactile absolute top-1/2 left-4 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#e2e8f0] bg-white/95 text-[#17243a] shadow-md hover:bg-[#28458b] hover:text-white"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepLightbox(1)}
                      aria-label="Next photo"
                      className="bs-tactile absolute top-1/2 right-4 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#e2e8f0] bg-white/95 text-[#17243a] shadow-md hover:bg-[#28458b] hover:text-white"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="border-t border-[#eff1f5] bg-white px-6 py-4 text-[14.5px] text-[#334155]">
                {lightbox.photos[lightbox.index]?.caption}
              </div>
            </div>
          </div>
        ) : undefined
      }
    >
      {activeTab === 'overview' && (
        <div key="tab-overview" className="bs-page-enter">
          <p className="text-[16px] leading-[1.75] text-[#475569]">{story.afterSummary}</p>

          <dl className="mt-6 divide-y divide-[#f1f3f6] border-t border-[#f1f3f6]">
            {overviewRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10"
              >
                <dt className="shrink-0 text-[15px] font-medium text-[#64748b]">{row.label}</dt>
                <dd className="text-[15.5px] font-semibold text-[#17243a] sm:max-w-[68%] sm:text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {activeTab === 'before' && (
        <div key="tab-before" className="bs-page-enter space-y-6">
          <div className="rounded-2xl border border-[#f5e3cc] bg-[#fffaf3] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.1em] text-[#e58d0b] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#f08a18]" />
                Before · {story.beforeDate}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-[#64748b] ring-1 ring-[#f0dec6]">
                  {beforePhotos.length} {beforePhotos.length === 1 ? 'Photo' : 'Photos'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('compare')}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-3.5 py-1 text-[12.5px] font-semibold text-white hover:bg-[#1f3770]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>Compare with After</span>
                </button>
              </div>
            </div>
            <p className="mt-3 text-[15.5px] leading-[1.7] font-medium text-[#17243a]">
              {story.beforeSummary}
            </p>
            <p className="mt-2 text-[15px] leading-[1.7] text-[#475569]">{story.beforeStory}</p>
          </div>

          <div
            className={`grid gap-5 ${
              beforePhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {beforePhotos.map((photo, idx) => (
              <figure
                key={`${photo.img}-${idx}`}
                className="group overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_10px_28px_-16px_rgba(15,23,42,0.18)]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f1f5f9]">
                  <ShimmerImage
                    src={photo.img}
                    alt={`${story.schoolName} before photo ${idx + 1}`}
                    toneKey={`${story.id}-before-${idx}-${photo.img}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute right-3 bottom-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCompareBeforeIdx(idx)
                        setActiveTab('compare')
                      }}
                      className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-semibold text-[#28458b] shadow-md backdrop-blur-sm hover:bg-[#28458b] hover:text-white"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      <span>Compare</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({ stage: 'Before', photos: beforePhotos, index: idx })
                      }
                      aria-label={`View before photo ${idx + 1} full size`}
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#17243a] shadow-md backdrop-blur-sm hover:bg-[#17243a] hover:text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {photo.date && (
                    <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11.5px] font-semibold text-white backdrop-blur-sm">
                      {photo.date}
                    </span>
                  )}
                </div>
                <figcaption className="px-4 py-3.5 text-[14.5px] leading-relaxed text-[#475569]">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'after' && (
        <div key="tab-after" className="bs-page-enter space-y-6">
          <div className="rounded-2xl border border-[#cbead8] bg-[#f2fbf6] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.1em] text-[#0e6b40] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#0e6b40]" />
                After · {story.afterDate}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-[#0e6b40] ring-1 ring-[#cbead8]">
                  {afterPhotos.length} {afterPhotos.length === 1 ? 'Photo' : 'Photos'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('compare')}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-3.5 py-1 text-[12.5px] font-semibold text-white hover:bg-[#1f3770]"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>Compare with Before</span>
                </button>
              </div>
            </div>
            <p className="mt-3 text-[15.5px] leading-[1.7] font-medium text-[#163a2a]">
              {story.afterSummary}
            </p>
            <p className="mt-2 text-[15px] leading-[1.7] text-[#28523f]">{story.afterStory}</p>
          </div>

          <div
            className={`grid gap-5 ${
              afterPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {afterPhotos.map((photo, idx) => (
              <figure
                key={`${photo.img}-${idx}`}
                className="group overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_10px_28px_-16px_rgba(15,23,42,0.18)]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f1f5f9]">
                  <ShimmerImage
                    src={photo.img}
                    alt={`${story.schoolName} after photo ${idx + 1}`}
                    toneKey={`${story.id}-after-${idx}-${photo.img}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute right-3 bottom-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCompareAfterIdx(idx)
                        setActiveTab('compare')
                      }}
                      className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-semibold text-[#0e6b40] shadow-md backdrop-blur-sm hover:bg-[#0e6b40] hover:text-white"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      <span>Compare</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({ stage: 'After', photos: afterPhotos, index: idx })
                      }
                      aria-label={`View after photo ${idx + 1} full size`}
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#17243a] shadow-md backdrop-blur-sm hover:bg-[#17243a] hover:text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {photo.date && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#0e6b40]/85 px-2.5 py-1 text-[11.5px] font-semibold text-white backdrop-blur-sm">
                      {photo.date}
                    </span>
                  )}
                </div>
                <figcaption className="px-4 py-3.5 text-[14.5px] leading-relaxed text-[#475569]">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'compare' && (
        <div key="tab-compare" className="bs-page-enter space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14.5px] font-medium text-[#64748b]">
              Switch photos independently on either side to compare any Before &amp; After view.
            </p>

            <div
              role="group"
              aria-label="Comparison view mode"
              className="inline-flex items-center rounded-full border border-[#e2e8f0] bg-[#f8fafc] p-1"
            >
              <button
                type="button"
                onClick={() => setCompareMode('slider')}
                className={`bs-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold ${
                  compareMode === 'slider'
                    ? 'bg-[#28458b] text-white shadow-xs'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Slider</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('split')}
                className={`bs-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold ${
                  compareMode === 'split'
                    ? 'bg-[#28458b] text-white shadow-xs'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Side by Side</span>
              </button>
            </div>
          </div>

          {compareMode === 'slider' ? (
            <>
              <BeforeAfterSlider
                beforeImg={activeBeforePhoto.img}
                afterImg={activeAfterPhoto.img}
                beforeLabel={`Before (${safeBeforeIdx + 1}/${beforePhotos.length})`}
                afterLabel={`After (${safeAfterIdx + 1}/${afterPhotos.length})`}
                beforeDate={activeBeforePhoto.date ?? story.beforeDate}
                afterDate={activeAfterPhoto.date ?? story.afterDate}
                altBase={story.schoolName}
                mode="slider"
                aspectClassName="aspect-[16/9]"
                roundedClassName="rounded-[20px]"
              />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <SideSwitcherCard
                  stage="Before"
                  photos={beforePhotos}
                  activeIndex={safeBeforeIdx}
                  onSelect={setCompareBeforeIdx}
                  onStep={stepBefore}
                  onEnlarge={() =>
                    setLightbox({ stage: 'Before', photos: beforePhotos, index: safeBeforeIdx })
                  }
                />

                <SideSwitcherCard
                  stage="After"
                  photos={afterPhotos}
                  activeIndex={safeAfterIdx}
                  onSelect={setCompareAfterIdx}
                  onStep={stepAfter}
                  onEnlarge={() =>
                    setLightbox({ stage: 'After', photos: afterPhotos, index: safeAfterIdx })
                  }
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <IndependentComparePane
                stage="Before"
                schoolName={story.schoolName}
                fallbackDate={story.beforeDate}
                photos={beforePhotos}
                activeIndex={safeBeforeIdx}
                onSelect={setCompareBeforeIdx}
                onStep={stepBefore}
                onEnlarge={() =>
                  setLightbox({ stage: 'Before', photos: beforePhotos, index: safeBeforeIdx })
                }
              />

              <IndependentComparePane
                stage="After"
                schoolName={story.schoolName}
                fallbackDate={story.afterDate}
                photos={afterPhotos}
                activeIndex={safeAfterIdx}
                onSelect={setCompareAfterIdx}
                onStep={stepAfter}
                onEnlarge={() =>
                  setLightbox({ stage: 'After', photos: afterPhotos, index: safeAfterIdx })
                }
              />
            </div>
          )}
        </div>
      )}

      {activeTab === 'narrative' && (
        <div key="tab-narrative" className="bs-page-enter space-y-5">
          <div className="rounded-2xl border border-[#eff1f5] bg-[#f8fafc] p-6">
            <span className="inline-flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.1em] text-[#64748b] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#f08a18]" />
              01 · Before (Initial Challenge)
            </span>
            <p className="mt-3 text-[16px] leading-[1.78] text-[#334155]">{story.beforeStory}</p>
          </div>

          <div className="rounded-2xl border border-[#dbe6fa] bg-[#f4f7fd] p-6">
            <span className="inline-flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.1em] text-[#28458b] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#28458b]" />
              02 · What Changed (BrightStart Action)
            </span>
            <p className="mt-3 text-[16px] leading-[1.78] text-[#1e293b]">{story.intervention}</p>
          </div>

          <div className="rounded-2xl border border-[#cbead8] bg-[#f2fbf6] p-6">
            <span className="inline-flex items-center gap-2 text-[12.5px] font-extrabold tracking-[0.1em] text-[#0e6b40] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#0e6b40]" />
              03 · After (Impact Today)
            </span>
            <p className="mt-3 text-[16px] leading-[1.78] text-[#163a2a]">{story.afterStory}</p>
          </div>
        </div>
      )}

      {activeTab === 'voices' && (
        <div key="tab-voices" className="bs-page-enter space-y-6">
          {story.quote ? (
            <blockquote className="rounded-2xl border border-[#e6e9ef] bg-[#fafaf8] p-7">
              <Quote className="h-8 w-8 text-[#f08a18]" />
              <p className="mt-3.5 font-editorial text-[24px] leading-relaxed font-medium italic text-[#17243a]">
                &ldquo;{story.quote.text}&rdquo;
              </p>
              <footer className="mt-5 text-[15px] font-semibold text-[#17243a]">
                — {story.quote.author}
                <span className="block text-[14px] font-medium text-[#64748b]">
                  {story.quote.role}
                </span>
              </footer>
            </blockquote>
          ) : (
            <div className="rounded-2xl border border-[#eff1f5] bg-[#f8fafc] p-6">
              <p className="font-heading text-[17px] font-bold text-[#17243a]">
                Community &amp; School Impact
              </p>
              <p className="mt-2.5 text-[15.5px] leading-[1.75] text-[#475569]">
                {story.afterStory}
              </p>
            </div>
          )}

          <dl className="divide-y divide-[#f1f3f6] border-t border-[#f1f3f6]">
            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
              <dt className="text-[15px] font-medium text-[#64748b]">Sponsored by</dt>
              <dd className="text-[15.5px] font-semibold text-[#17243a]">
                Jubilee &amp; TEN Partners
              </dd>
            </div>
            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
              <dt className="text-[15px] font-medium text-[#64748b]">Implementing partner</dt>
              <dd className="text-[15.5px] font-semibold text-[#0e6b40]">
                Sekondi-Takoradi Chamber of Commerce &amp; Industry (STCCI)
              </dd>
            </div>
            <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between">
              <dt className="text-[15px] font-medium text-[#64748b]">District assembly</dt>
              <dd className="text-[15.5px] font-semibold text-[#17243a]">{story.districtName}</dd>
            </div>
          </dl>
        </div>
      )}
    </SplitTabOverlay>
  )
}

function SideSwitcherCard({
  stage,
  photos,
  activeIndex,
  onSelect,
  onStep,
  onEnlarge,
}: {
  stage: 'Before' | 'After'
  photos: StoryMediaPhoto[]
  activeIndex: number
  onSelect: (index: number) => void
  onStep: (direction: -1 | 1) => void
  onEnlarge: () => void
}) {
  const swipeStartXRef = useRef<number | null>(null)
  const isAfter = stage === 'After'
  const current = photos[activeIndex]

  function handleTouchStart(e: React.TouchEvent) {
    swipeStartXRef.current = e.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (swipeStartXRef.current === null || photos.length <= 1) return
    const endX = e.changedTouches[0]?.clientX ?? swipeStartXRef.current
    const delta = endX - swipeStartXRef.current
    swipeStartXRef.current = null
    if (Math.abs(delta) >= 36) {
      onStep(delta < 0 ? 1 : -1)
    }
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`rounded-2xl border p-4 ${
        isAfter ? 'border-[#cbead8] bg-[#f4fcf7]' : 'border-[#f3dfC5] bg-[#fffaf3]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${isAfter ? 'bg-[#0e6b40]' : 'bg-[#f08a18]'}`}
          />
          <span
            className={`text-[12.5px] font-extrabold tracking-[0.08em] uppercase ${
              isAfter ? 'text-[#0e6b40]' : 'text-[#e58d0b]'
            }`}
          >
            {stage} Photo
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[#475569] ring-1 ring-black/6">
            {activeIndex + 1} / {photos.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onStep(-1)}
                aria-label={`Previous ${stage.toLowerCase()} photo`}
                className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#17243a] hover:border-[#28458b] hover:text-[#28458b]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onStep(1)}
                aria-label={`Next ${stage.toLowerCase()} photo`}
                className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#17243a] hover:border-[#28458b] hover:text-[#28458b]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onEnlarge}
            aria-label={`Enlarge ${stage.toLowerCase()} photo`}
            className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#17243a] hover:text-[#17243a]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {photos.length > 1 && (
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5">
          {photos.map((photo, idx) => {
            const selected = idx === activeIndex
            return (
              <button
                key={`${stage}-${photo.img}-${idx}`}
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={`Select ${stage.toLowerCase()} photo ${idx + 1}`}
                aria-pressed={selected}
                className={`bs-tactile relative h-12 w-18 shrink-0 overflow-hidden rounded-lg border-2 ${
                  selected
                    ? isAfter
                      ? 'border-[#0e6b40] ring-2 ring-[#0e6b40]/20'
                      : 'border-[#f08a18] ring-2 ring-[#f08a18]/20'
                    : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                <ShimmerImage
                  src={photo.img}
                  alt=""
                  toneKey={`compare-thumb-${stage}-${idx}-${photo.img}`}
                  className="h-full w-full object-cover"
                />
              </button>
            )
          })}
        </div>
      )}

      <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#475569]">{current.caption}</p>
    </div>
  )
}

function IndependentComparePane({
  stage,
  schoolName,
  fallbackDate,
  photos,
  activeIndex,
  onSelect,
  onStep,
  onEnlarge,
}: {
  stage: 'Before' | 'After'
  schoolName: string
  fallbackDate: string
  photos: StoryMediaPhoto[]
  activeIndex: number
  onSelect: (index: number) => void
  onStep: (direction: -1 | 1) => void
  onEnlarge: () => void
}) {
  const pointerStartXRef = useRef<number | null>(null)
  const isAfter = stage === 'After'
  const current = photos[activeIndex]

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (photos.length <= 1) return
    pointerStartXRef.current = e.clientX
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (pointerStartXRef.current === null || photos.length <= 1) return
    const delta = e.clientX - pointerStartXRef.current
    pointerStartXRef.current = null
    if (Math.abs(delta) >= 36) {
      onStep(delta < 0 ? 1 : -1)
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-[20px] border border-[#e5e7eb] bg-white shadow-[0_12px_32px_-18px_rgba(15,23,42,0.18)]">
      <div
        className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${
          isAfter ? 'border-[#dff2e7] bg-[#f4fcf7]' : 'border-[#f5e6d3] bg-[#fffaf3]'
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-extrabold tracking-[0.06em] uppercase ${
              isAfter ? 'bg-[#0e6b40] text-white' : 'bg-[#17243a] text-white'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${isAfter ? 'bg-[#4ade80]' : 'bg-[#f9a21a]'}`}
            />
            {stage}
          </span>
          <span className="text-[13px] font-semibold text-[#64748b]">
            {current.date ?? fallbackDate}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {photos.length > 1 && (
            <div className="flex items-center gap-1.5" aria-label={`${stage} image indicators`}>
              {photos.map((_, idx) => (
                <button
                  key={`${stage}-dot-${idx}`}
                  type="button"
                  onClick={() => onSelect(idx)}
                  aria-label={`View ${stage.toLowerCase()} photo ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === activeIndex
                      ? isAfter
                        ? 'w-5 bg-[#0e6b40]'
                        : 'w-5 bg-[#f08a18]'
                      : 'w-2 bg-[#cbd5e1] hover:bg-[#94a3b8]'
                  }`}
                />
              ))}
            </div>
          )}
          <span className="text-[12.5px] font-bold text-[#475569]">
            {activeIndex + 1}/{photos.length}
          </span>
        </div>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStartXRef.current = null
        }}
        className={`group relative aspect-[4/3] w-full touch-pan-y select-none overflow-hidden bg-[#f1f5f9] ${
          photos.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <ShimmerImage
          key={current.img}
          src={current.img}
          alt={`${schoolName} ${stage.toLowerCase()} photo ${activeIndex + 1}`}
          toneKey={`compare-pane-${stage}-${activeIndex}-${current.img}`}
          draggable={false}
          className="h-full w-full object-cover"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onStep(-1)
              }}
              aria-label={`Previous ${stage.toLowerCase()} photo`}
              className="bs-tactile absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#17243a] shadow-md backdrop-blur-sm hover:bg-[#28458b] hover:text-white"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onStep(1)
              }}
              aria-label={`Next ${stage.toLowerCase()} photo`}
              className="bs-tactile absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-[#17243a] shadow-md backdrop-blur-sm hover:bg-[#28458b] hover:text-white"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onEnlarge()
          }}
          aria-label={`Enlarge ${stage.toLowerCase()} photo`}
          className="bs-tactile absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1.5 text-[12px] font-semibold text-[#17243a] shadow-md backdrop-blur-sm hover:bg-[#17243a] hover:text-white"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span>Enlarge</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {photos.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {photos.map((photo, idx) => {
              const selected = idx === activeIndex
              return (
                <button
                  key={`split-${stage}-${photo.img}-${idx}`}
                  type="button"
                  onClick={() => onSelect(idx)}
                  aria-label={`Switch ${stage.toLowerCase()} to photo ${idx + 1}`}
                  aria-pressed={selected}
                  className={`bs-tactile h-11 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                    selected
                      ? isAfter
                        ? 'border-[#0e6b40] ring-2 ring-[#0e6b40]/20'
                        : 'border-[#f08a18] ring-2 ring-[#f08a18]/20'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <ShimmerImage
                  src={photo.img}
                  alt=""
                  toneKey={`compare-thumb-${stage}-${idx}-${photo.img}`}
                  className="h-full w-full object-cover"
                />
                </button>
              )
            })}
          </div>
        )}
        <p className="text-[14px] leading-relaxed text-[#475569]">{current.caption}</p>
      </div>
    </div>
  )
}

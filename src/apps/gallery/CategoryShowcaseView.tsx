import { useState, type MouseEvent } from 'react'
import { ArrowRight, GalleryHorizontalEnd, Images } from 'lucide-react'
import { FluidMasonryGrid } from '@/apps/gallery/FluidMasonryGrid'
import { StoryCard } from '@/apps/gallery/StoryCard'
import { StoryDetailOverlay } from '@/apps/gallery/StoryDetailOverlay'
import type { GalleryPhotoItem, JourneyStoryItem } from '@/apps/gallery/galleryData'

type ShowcaseContentTab = 'all' | 'stories' | 'media'

interface CategoryShowcaseViewProps {
  title: string
  subtitle?: string
  accentColor: string
  /** Optional emblem/logo URL (used for District views). */
  logo?: string
  /** Hide top header row when a parent toolbar already acts as the page header (e.g. Partner Schools). */
  hideHeader?: boolean
  stories: JourneyStoryItem[]
  items: GalleryPhotoItem[]
  savedIds: Set<string>
  copiedId: string | null
  selectedDistrictKey: string
  onOpenItem: (index: number) => void
  onToggleSave: (id: string) => void
  onShareItem: (e: MouseEvent, id: string) => void
  onSelectDistrict: (districtKey: string) => void
  onClearFilters: () => void
}

const PREVIEW_STORY_LIMIT = 3

export function CategoryShowcaseView({
  title,
  subtitle,
  accentColor,
  logo,
  hideHeader = false,
  stories,
  items,
  savedIds,
  copiedId,
  selectedDistrictKey,
  onOpenItem,
  onToggleSave,
  onShareItem,
  onSelectDistrict,
  onClearFilters,
}: CategoryShowcaseViewProps) {
  const [selectedTab, setSelectedTab] = useState<ShowcaseContentTab>('all')
  const [activeStory, setActiveStory] = useState<JourneyStoryItem | null>(null)

  const hasStories = stories.length > 0
  const hasMedia = items.length > 0
  const hasBoth = hasStories && hasMedia

  const effectiveTab: ShowcaseContentTab =
    selectedTab === 'stories' && !hasStories
      ? 'all'
      : selectedTab === 'media' && !hasMedia
        ? 'all'
        : selectedTab

  if (!hasStories && !hasMedia) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#e2e8f0] bg-[#fafbfc] px-6 py-24 text-center">
        <p className="font-editorial text-3xl font-semibold text-[#17243a]">
          No matching items in {title}
        </p>
        <p className="mt-2.5 max-w-md text-base text-[#64748b]">
          Try another search term or switch back to All Districts.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="bs-tactile mt-6 rounded-full bg-[#28458b] px-6 py-3 font-heading text-sm font-bold text-white hover:bg-[#f08a18]"
        >
          Show All Photos
        </button>
      </div>
    )
  }

  const storiesToRender =
    effectiveTab === 'all' && hasMedia ? stories.slice(0, PREVIEW_STORY_LIMIT) : stories
  const hiddenStoryCount =
    effectiveTab === 'all' && hasMedia ? Math.max(0, stories.length - PREVIEW_STORY_LIMIT) : 0

  return (
    <div className="bs-page-enter space-y-7">
      {/* Compact Header + Optional All / Stories / Photos Switcher */}
      {!hideHeader && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f1f3f6] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            {logo ? (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-1 ring-1 ring-[#e2e8f0] shadow-xs">
                <img src={logo} alt="" className="h-full w-full object-contain" loading="lazy" />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-full ring-4 ring-[#f8fafc]"
                style={{ backgroundColor: accentColor }}
              />
            )}
            <div className="min-w-0">
              <h1 className="truncate font-heading text-xl font-extrabold tracking-[-0.02em] text-[#17243a] sm:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[13px] font-medium text-[#64748b]">{subtitle}</p>
              )}
            </div>
          </div>

          {hasBoth ? (
            <div
              role="tablist"
              aria-label={`View ${title} content`}
              className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#e6eaf0] bg-[#f8fafc] p-1"
            >
              {(
                [
                  { key: 'all', label: 'All', count: stories.length + items.length },
                  { key: 'stories', label: 'Stories', count: stories.length },
                  { key: 'media', label: 'Photos & Videos', count: items.length },
                ] as const
              ).map((tab) => {
                const isActive = effectiveTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedTab(tab.key)}
                    className={`bs-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-heading text-[13px] font-semibold ${
                      isActive
                        ? 'bg-[#28458b] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#17243a]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.25 text-[11px] font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#e9eef5] text-[#64748b]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4 py-1.5 text-[13.5px] font-semibold text-[#475569]">
              {hasStories
                ? `${stories.length} ${stories.length === 1 ? 'Story' : 'Stories'}`
                : `${items.length} ${items.length === 1 ? 'Item' : 'Items'}`}
            </span>
          )}
        </div>
      )}

      {/* Impact Stories Section */}
      {hasStories && (effectiveTab === 'all' || effectiveTab === 'stories') && (
        <section aria-label={`${title} impact stories`} className="space-y-4">
          {hasBoth && effectiveTab === 'all' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GalleryHorizontalEnd className="h-4 w-4 text-[#7e22ce]" />
                <h2 className="font-heading text-[15px] font-bold tracking-[-0.01em] text-[#17243a]">
                  Impact Stories
                </h2>
                <span className="rounded-full bg-[#f5f0ff] px-2.5 py-0.5 text-[12px] font-bold text-[#7e22ce]">
                  {stories.length}
                </span>
              </div>

              {hiddenStoryCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTab('stories')}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-heading text-[13px] font-bold text-[#28458b] hover:bg-[#eff4fb]"
                >
                  <span>View all {stories.length} stories</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div
            className={
              effectiveTab === 'stories' || !hasMedia
                ? 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'
                : 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
            }
          >
            {storiesToRender.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                aspectClassName={
                  effectiveTab === 'stories' || !hasMedia ? 'aspect-[4/5]' : 'aspect-[16/10]'
                }
                onOpen={setActiveStory}
                onSelectDistrict={onSelectDistrict}
              />
            ))}
          </div>
        </section>
      )}

      {/* Photos & Videos Section */}
      {hasMedia && (effectiveTab === 'all' || effectiveTab === 'media') && (
        <section
          aria-label={`${title} photos and videos`}
          className={
            hasBoth && effectiveTab === 'all'
              ? 'space-y-4 border-t border-[#f1f3f6] pt-6'
              : 'space-y-4'
          }
        >
          {hasBoth && effectiveTab === 'all' && (
            <div className="flex items-center gap-2">
              <Images className="h-4 w-4 text-[#28458b]" />
              <h2 className="font-heading text-[15px] font-bold tracking-[-0.01em] text-[#17243a]">
                Photos &amp; Videos
              </h2>
              <span className="rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[12px] font-bold text-[#28458b]">
                {items.length}
              </span>
            </div>
          )}

          <FluidMasonryGrid
            items={items}
            savedIds={savedIds}
            copiedId={copiedId}
            selectedDistrictKey={selectedDistrictKey}
            onOpenItem={onOpenItem}
            onToggleSave={onToggleSave}
            onShareItem={onShareItem}
            onSelectDistrict={onSelectDistrict}
          />
        </section>
      )}

      <StoryDetailOverlay story={activeStory} onClose={() => setActiveStory(null)} />
    </div>
  )
}

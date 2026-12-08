import { useMemo, useState } from 'react'
import { StoryCard } from '@/apps/gallery/StoryCard'
import { StoryDetailOverlay } from '@/apps/gallery/StoryDetailOverlay'
import type { JourneyStoryItem } from '@/apps/gallery/galleryData'

interface JourneyStoriesViewProps {
  stories: JourneyStoryItem[]
  onSelectDistrict: (districtKey: string) => void
  onResetFilters: () => void
}

export function JourneyStoriesView({
  stories,
  onSelectDistrict,
  onResetFilters,
}: JourneyStoriesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [activeStory, setActiveStory] = useState<JourneyStoryItem | null>(null)

  // Admin-defined story categories derived dynamically from published stories
  const storyCategories = useMemo(() => {
    const unique = Array.from(new Set(stories.map((s) => s.storyCategory)))
    return ['All', ...unique]
  }, [stories])

  const effectiveCategory = storyCategories.includes(selectedCategory) ? selectedCategory : 'All'

  const visibleStories = useMemo(() => {
    if (effectiveCategory === 'All') return stories
    return stories.filter((s) => s.storyCategory === effectiveCategory)
  }, [effectiveCategory, stories])

  if (stories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#e2e8f0] bg-[#fafbfc] px-6 py-24 text-center">
        <p className="font-editorial text-3xl font-semibold text-[#17243a]">
          No stories match this filter
        </p>
        <p className="mt-2.5 max-w-md text-base text-[#64748b]">
          Clear your search or filter to view all Before &amp; After school journeys.
        </p>
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('All')
            onResetFilters()
          }}
          className="bs-tactile mt-6 rounded-full bg-[#28458b] px-6 py-3 font-heading text-sm font-bold text-white hover:bg-[#f08a18]"
        >
          Show All Stories
        </button>
      </div>
    )
  }

  return (
    <div className="bs-page-enter space-y-6">
      {/* Compact Header + On-Page Admin Category Filter Pills */}
      <div className="flex flex-col gap-4 border-b border-[#f1f3f6] pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-extrabold tracking-[-0.025em] text-[#17243a] sm:text-3xl">
              Before &amp; After Impact Stories
            </h1>
            <span className="mt-2.5 inline-flex items-center rounded-full bg-[#eff4fb] px-3.5 py-1 text-[12.5px] font-bold tracking-[0.08em] text-[#28458b] uppercase">
              The BrightStart Journey
            </span>
          </div>

          <span className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4 py-1.5 text-[13.5px] font-semibold text-[#475569]">
            {visibleStories.length} {visibleStories.length === 1 ? 'Story' : 'Stories'}
          </span>
        </div>

        {/* Admin-Defined Story Category Bar (lives on the Stories page, not in generic filter) */}
        <div
          role="tablist"
          aria-label="Filter stories by category"
          className="flex flex-wrap items-center gap-2"
        >
          {storyCategories.map((category) => {
            const isActive = effectiveCategory === category
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(category)}
                className={`bs-tactile rounded-full border px-4 py-2 font-heading text-[14px] font-semibold ${
                  isActive
                    ? 'border-[#28458b] bg-[#28458b] text-white shadow-[0_8px_18px_-8px_rgba(40,69,139,0.5)]'
                    : 'border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b]/40 hover:text-[#17243a]'
                }`}
              >
                {category}
              </button>
            )
          })}
        </div>
      </div>

      {/* Vertical Responsive Portrait Story Grid (1 -> 2 -> 3 -> 4 columns) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {visibleStories.map((story) => (
          <StoryCard
            key={story.id}
            story={story}
            aspectClassName="aspect-[4/5]"
            onOpen={setActiveStory}
            onSelectDistrict={onSelectDistrict}
          />
        ))}
      </div>

      {/* Desktop Tabbed Editorial Modal / Mobile Bottom Sheet */}
      <StoryDetailOverlay story={activeStory} onClose={() => setActiveStory(null)} />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { BeforeAfterSlider } from '@/apps/gallery/BeforeAfterSlider'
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
          <article
            key={story.id}
            className="group relative overflow-hidden rounded-[22px] bg-[#17243a] shadow-[0_14px_38px_-18px_rgba(23,36,58,0.28)] transition-shadow duration-300 hover:shadow-[0_24px_52px_-20px_rgba(23,36,58,0.38)]"
          >
            {/* Interactive Before / After Photo Slider */}
            <BeforeAfterSlider
              beforeImg={story.beforeImg}
              afterImg={story.afterImg}
              altBase={story.schoolName}
              aspectClassName="aspect-[4/5]"
              roundedClassName="rounded-[22px]"
              labelPlacement="middle"
            />

            {/* Soft Top Scrim so Category & District Pills stay crisp over any photo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#09111f]/68 via-[#09111f]/24 to-transparent"
            />

            {/* Rich Smooth Bottom-to-Top Fade Scrim guaranteeing text readability over any image */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[52%] bg-gradient-to-t from-[#09111f]/95 via-[#09111f]/68 via-45% to-transparent"
            />

            {/* Top Overlay Row: Category Pill (Left) + District Badge (Right) */}
            <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-20 flex items-center justify-between gap-2">
              <span className="truncate rounded-full bg-white/95 px-3 py-1 font-heading text-[11px] font-extrabold tracking-[0.06em] text-[#17243a] uppercase shadow-sm backdrop-blur-md">
                {story.storyCategory}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectDistrict(story.districtKey)
                }}
                className="pointer-events-auto bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/40 py-1 pr-2.5 pl-1.5 text-[11.5px] font-bold text-white backdrop-blur-md hover:bg-white hover:text-[#17243a]"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white p-0.5">
                  <img
                    src={story.districtLogo}
                    alt=""
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </span>
                <span>{story.districtShort}</span>
              </button>
            </div>

            {/* Bottom Overlay Row: Story Title + School Name (Left) & Explore Icon Button (Bottom-Right) */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-end justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveStory(story)}
                className="pointer-events-auto min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <h2 className="line-clamp-2 font-heading text-[18px] leading-snug font-bold tracking-[-0.015em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                  {story.title}
                </h2>
                <p className="mt-1 truncate text-[12.5px] font-medium text-white/85">
                  {story.schoolName}
                </p>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveStory(story)
                }}
                aria-label={`Read story: ${story.title}`}
                className="pointer-events-auto bs-tactile group/btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] shadow-[0_10px_24px_-6px_rgba(9,17,31,0.55)] hover:bg-[#f08a18] hover:text-white"
              >
                <ArrowUpRight className="h-[19px] w-[19px] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop Tabbed Editorial Modal / Mobile Bottom Sheet */}
      <StoryDetailOverlay story={activeStory} onClose={() => setActiveStory(null)} />
    </div>
  )
}

import { ArrowUpRight } from 'lucide-react'
import { BeforeAfterSlider } from '@/apps/gallery/BeforeAfterSlider'
import type { JourneyStoryItem } from '@/apps/gallery/galleryData'

interface StoryCardProps {
  story: JourneyStoryItem
  aspectClassName?: string
  onOpen: (story: JourneyStoryItem) => void
  onSelectDistrict: (districtKey: string) => void
}

export function StoryCard({
  story,
  aspectClassName = 'aspect-[4/5]',
  onOpen,
  onSelectDistrict,
}: StoryCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-[22px] bg-[#17243a] shadow-[0_14px_38px_-18px_rgba(23,36,58,0.28)] transition-shadow duration-300 hover:shadow-[0_24px_52px_-20px_rgba(23,36,58,0.38)]">
      {/* Interactive Before / After Photo Slider */}
      <BeforeAfterSlider
        beforeImg={story.beforeImg}
        afterImg={story.afterImg}
        altBase={story.schoolName}
        aspectClassName={aspectClassName}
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
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[56%] bg-gradient-to-t from-[#09111f]/95 via-[#09111f]/70 via-45% to-transparent"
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
          onClick={() => onOpen(story)}
          className="pointer-events-auto min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <h2 className="line-clamp-2 font-heading text-[17.5px] leading-snug font-bold tracking-[-0.015em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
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
            onOpen(story)
          }}
          aria-label={`Read story: ${story.title}`}
          className="pointer-events-auto bs-tactile group/btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] shadow-[0_10px_24px_-6px_rgba(9,17,31,0.55)] hover:bg-[#f08a18] hover:text-white"
        >
          <ArrowUpRight className="h-[19px] w-[19px] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
        </button>
      </div>
    </article>
  )
}

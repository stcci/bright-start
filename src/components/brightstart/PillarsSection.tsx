import { PILLARS } from '@/data/brightstart'
import {
  CapacityMasteryIcon,
  ModernCampusIcon,
  StemCurriculumIcon,
} from '@/components/brightstart/BrightStartIcons'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'

const PILLAR_ICONS = {
  users: CapacityMasteryIcon,
  book: StemCurriculumIcon,
  building: ModernCampusIcon,
}

const PILLAR_THEMES = [
  {
    /* Pillar 01: TEN Crimson Red */
    stroke: '#cc2222',
    tileClass:
      'border-[#fee2e2] bg-gradient-to-b from-white to-[#fff5f5] text-[#cc2222] shadow-[0_14px_28px_-10px_rgba(204,34,34,0.28),0_2px_6px_rgba(44,29,21,0.06)]',
    pillClass: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
    numClass: 'text-[#cc2222]/20',
  },
  {
    /* Pillar 02: Warm Chestnut Brown */
    stroke: '#7c3f1d',
    tileClass:
      'border-[#f1e1d0] bg-gradient-to-b from-white to-[#fbf5ee] text-[#7c3f1d] shadow-[0_14px_28px_-10px_rgba(124,63,29,0.28),0_2px_6px_rgba(44,29,21,0.06)]',
    pillClass: 'bg-[#f8efe6] text-[#7c3f1d] border-[#e7d1bc]',
    numClass: 'text-[#7c3f1d]/20',
  },
  {
    /* Pillar 03: BrightStart Royal Blue */
    stroke: '#28458b',
    tileClass:
      'border-[#dbe6fa] bg-gradient-to-b from-white to-[#f2f6fd] text-[#28458b] shadow-[0_14px_28px_-10px_rgba(40,69,139,0.28),0_2px_6px_rgba(44,29,21,0.06)]',
    pillClass: 'bg-[#e8edf8] text-[#28458b] border-[#c7d6f5]',
    numClass: 'text-[#28458b]/20',
  },
] as const

export function PillarsSection() {
  return (
    <div className="grid gap-8 md:grid-cols-3 lg:gap-9">
      {PILLARS.map((pillar, idx) => {
        const Icon = PILLAR_ICONS[pillar.icon]
        const theme = PILLAR_THEMES[idx % PILLAR_THEMES.length]
        const shortTag = pillar.tag.split('•')[1]?.trim() ?? pillar.tag

        return (
          <ScrollReveal key={pillar.title} delayMs={idx * 110} scale className="h-full">
            <article className="group relative flex h-full flex-col rounded-[24px] bg-white p-8 pb-9 shadow-[0_22px_54px_-28px_rgba(44,29,21,0.2)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_68px_-26px_rgba(44,29,21,0.28)] sm:p-9 sm:pb-10">
              {/* Top-Right Curved Corner Bracket */}
              <svg
                aria-hidden="true"
                viewBox="0 0 112 112"
                className="pointer-events-none absolute -top-[1.5px] -right-[1.5px] h-[104px] w-[104px] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[112px] sm:w-[112px]"
              >
                <path
                  d="M 10,2 L 86,2 A 24,24 0 0 1 110,26 L 110,102"
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>

              {/* Bottom-Left Curved Corner Bracket */}
              <svg
                aria-hidden="true"
                viewBox="0 0 112 112"
                className="pointer-events-none absolute -bottom-[1.5px] -left-[1.5px] h-[104px] w-[104px] transition-transform duration-300 group-hover:scale-[1.03] sm:h-[112px] sm:w-[112px]"
              >
                <path
                  d="M 2,10 L 2,86 A 24,24 0 0 0 26,110 L 102,110"
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>

              {/* Top Row: Tactile Soft-Porcelain Squircle Tile with Uniform-Stroke Geometric Icon */}
              <div className="flex items-start justify-between">
                <div
                  className={`inline-flex h-16 w-16 items-center justify-center rounded-[20px] border transition-transform duration-300 group-hover:-translate-y-0.5 ${theme.tileClass}`}
                >
                  <Icon className="h-7 w-7" />
                </div>

                <span
                  className={`font-editorial text-2xl font-bold italic select-none ${theme.numClass}`}
                >
                  0{idx + 1}
                </span>
              </div>

              {/* Tinted Micro Tag Pill */}
              <span
                className={`mt-7 inline-block w-fit rounded-full border px-3.5 py-1.5 font-heading text-[12.5px] font-extrabold tracking-[0.11em] uppercase ${theme.pillClass}`}
              >
                {shortTag}
              </span>

              {/* Editorial Card Title */}
              <h3 className="mt-3.5 font-editorial text-[24px] leading-[1.22] font-semibold tracking-[-0.015em] text-[#2c1d15]">
                {pillar.title}
              </h3>

              {/* High-Readability Description */}
              <p className="mt-3 text-[16px] leading-[1.72] text-[#475569]">
                {pillar.description}
              </p>
            </article>
          </ScrollReveal>
        )
      })}
    </div>
  )
}

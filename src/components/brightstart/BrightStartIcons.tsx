import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const BASE_PROPS: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.65,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

/**
 * Clean minimalist educator & coaching board icon
 * (About Step 01 — Teacher Capacity Building)
 */
export function EducatorCoachingIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <circle cx="8" cy="7.5" r="2.75" />
      <path d="M3.5 18.5c.4-2.8 2.1-4.5 4.5-4.5s4.1 1.7 4.5 4.5" />
      <rect x="13.5" y="4.5" width="7" height="7" rx="2" />
      <path d="M15.8 8h2.4" />
      <path d="M17 6.8v2.4" />
      <path d="M15 15.5h5.5" />
      <path d="M15 18.5h3.5" />
    </svg>
  )
}

/**
 * Clean minimalist STEM flask & discovery icon
 * (About Step 02 — Teaching & Learning Materials)
 */
export function StemDiscoveryIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M9.5 3.5h5" />
      <path d="M10.5 3.5v4.8L5.7 16.4A2.5 2.5 0 0 0 7.8 20h8.4a2.5 2.5 0 0 0 2.1-3.6l-4.8-8.1V3.5" />
      <path d="M7.8 14.5h8.4" />
      <circle cx="11" cy="17.2" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.2" cy="16.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

/**
 * Clean minimalist modern school / lab pavilion icon
 * (About Step 03 — Classroom & Lab Infrastructure)
 */
export function LearningPavilionIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M3.5 10.5 12 4.5l8.5 6" />
      <path d="M5.5 9.2V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.2" />
      <path d="M10 20.5v-5a2 2 0 0 1 4 0v5" />
      <circle cx="12" cy="9.75" r="1.25" />
    </svg>
  )
}

/**
 * Clean minimalist educator mastery & mentorship badge icon
 * (Pillar 01 — Teacher Capacity Building)
 */
export function CapacityMasteryIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <path d="M12 4.5 3.5 8.75 12 13l8.5-4.25L12 4.5Z" />
      <path d="M6.5 10.5v4.4c0 1.3 2.5 2.85 5.5 2.85s5.5-1.55 5.5-2.85v-4.4" />
      <path d="M20.5 9.2v5.3" />
      <circle cx="20.5" cy="15.75" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  )
}

/**
 * Clean minimalist digital STEM toolkit & curriculum icon
 * (Pillar 02 — Teaching & Learning Materials)
 */
export function StemCurriculumIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <rect x="4" y="3.5" width="16" height="17" rx="3" />
      <path d="M8 8.5h8" />
      <path d="M8 12.25h5.5" />
      <path d="M8 16h3.5" />
      <circle cx="15.5" cy="15.5" r="1.5" />
    </svg>
  )
}

/**
 * Clean minimalist architectural classroom & lab infrastructure icon
 * (Pillar 03 — Infrastructural Support)
 */
export function ModernCampusIcon(props: IconProps) {
  return (
    <svg {...BASE_PROPS} {...props}>
      <rect x="3.5" y="4.5" width="10.5" height="15.5" rx="2.2" />
      <path d="M14 9.5h4.3a2.2 2.2 0 0 1 2.2 2.2V20H14" />
      <path d="M7 8.5h3.5" />
      <path d="M7 12h3.5" />
      <path d="M7 15.5h3.5" />
      <path d="M17 13.5h.5" />
      <path d="M17 16.5h.5" />
    </svg>
  )
}

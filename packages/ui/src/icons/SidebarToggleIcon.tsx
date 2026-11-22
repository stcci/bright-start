import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface SidebarToggleIconProps {
  direction: 'expand' | 'collapse'
}

export function SidebarToggleIcon({ direction }: SidebarToggleIconProps) {
  if (direction === 'expand') {
    return (
      <ChevronRight
        aria-hidden="true"
        strokeWidth={2.5}
        className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover/toggle:translate-x-0.5"
      />
    )
  }

  return (
    <ChevronLeft
      aria-hidden="true"
      strokeWidth={2.5}
      className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover/toggle:-translate-x-0.5"
    />
  )
}

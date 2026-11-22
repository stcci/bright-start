import type { ReactNode } from 'react'

interface CollapsibleStatsPanelProps {
  open: boolean
  children: ReactNode
}

/**
 * Smooth vertical reveal drawer for admin page stat card strips.
 * Keeps pages uncluttered by default and pulls the stats cards cleanly into view on demand.
 */
export function CollapsibleStatsPanel({ open, children }: CollapsibleStatsPanelProps) {
  return (
    <div
      aria-hidden={!open}
      className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        open
          ? 'grid-rows-[1fr] opacity-100'
          : 'pointer-events-none !mt-0 grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={open ? 'pb-1' : ''}>{children}</div>
      </div>
    </div>
  )
}

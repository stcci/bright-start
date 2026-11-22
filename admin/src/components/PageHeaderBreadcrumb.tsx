import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronRight, CircleAlert } from 'lucide-react'
import { NoticeCallout, SmartPopover } from '@brightstart/ui'

interface PageHeaderBreadcrumbProps {
  moduleLabel: string
  pageLabel: string
  infoTitle: string
  infoSummary: string
  capabilities?: string[]
  trailing?: ReactNode
}

/**
 * Compact admin breadcrumb header (`Module › Page  !`) that keeps pages uncluttered
 * by revealing module guidance inside a dimmed-backdrop NoticeCallout on click.
 */
export function PageHeaderBreadcrumb({
  moduleLabel,
  pageLabel,
  infoTitle,
  infoSummary,
  capabilities = [],
  trailing,
}: PageHeaderBreadcrumbProps) {
  const [infoOpen, setInfoOpen] = useState(false)
  const infoButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!infoOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInfoOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [infoOpen])

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-[14.5px] font-semibold">
        <span className="text-[#94a3b8]">{moduleLabel}</span>
        <ChevronRight className="h-4 w-4 text-[#cbd5e1]" />
        <span className="font-heading text-[15.5px] font-bold text-[#17243a]">{pageLabel}</span>

        {/* Exclamation Info Trigger + Dimmed Backdrop + Smart NoticeCallout */}
        <div className="relative ml-2 inline-flex items-center">
          <button
            ref={infoButtonRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={infoOpen}
            aria-label={`About ${pageLabel}`}
            title={`About ${pageLabel}`}
            onClick={() => setInfoOpen((prev) => !prev)}
            className={`bs-tactile relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
              infoOpen
                ? 'z-50 border-[#cc2222] bg-[#cc2222] text-white ring-4 ring-white/55'
                : 'border-[#fecaca] bg-[#fef2f2] text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white'
            }`}
          >
            <CircleAlert className="h-4 w-4 stroke-[2.25]" />
          </button>

          {infoOpen && (
            <div
              aria-hidden="true"
              onClick={() => setInfoOpen(false)}
              className="bs-overlay-enter fixed inset-0 z-[45] bg-[#0b1220]/35 backdrop-blur-[1.5px]"
            />
          )}

          <SmartPopover
            open={infoOpen}
            anchorRef={infoButtonRef}
            width={410}
            align="start"
            preferredSide="bottom"
            offset={6}
            ariaLabel={infoTitle}
            className="!overflow-visible bg-transparent pt-1.5"
          >
            <NoticeCallout
              title={infoTitle}
              arrowPosition="top-left"
              tone="blue"
              onDismiss={() => setInfoOpen(false)}
            >
              <p className="text-[15px] leading-relaxed font-medium text-white/95">
                {infoSummary}
              </p>

              {capabilities.length > 0 && (
                <ul className="mt-4 space-y-3 border-t border-white/20 pt-4 text-[14.5px] leading-relaxed text-white/95">
                  {capabilities.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f9a21a]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </NoticeCallout>
          </SmartPopover>
        </div>
      </div>

      {trailing}
    </div>
  )
}

import { useEffect, useRef, type ReactNode } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { SmartPopover } from '../overlay/SmartPopover'

export interface SearchTopbarShellProps {
  searchQuery: string
  searchPlaceholder: string
  searchAriaLabel?: string
  onSearchChange: (q: string) => void
  filterOpen: boolean
  activeFilterCount: number
  filterDialogLabel?: string
  onToggleFilter: () => void
  onCloseFilter: () => void
  /** Body rendered inside the elevated filter popover card when open. */
  filterPopoverContent: ReactNode
  /** Optional leading action controls rendered to the left of the pill search bar. */
  leadingActions?: ReactNode
  /** Trailing action buttons rendered to the right of the circular filter button. */
  trailingActions?: ReactNode
  /** Elevate header stacking context (z-50) when a trailing action popover is open. */
  elevated?: boolean
  /** Optional active filter chips bar rendered beneath the search row. */
  activeChips?: ReactNode
  /** Sticky header backdrop gradient tone to match the host app canvas. */
  surfaceTone?: 'white' | 'cool'
}

/**
 * Shared BrightStart soft-fade sticky top app bar:
 * - Long elevated 50px pill search field with '/' shortcut
 * - Circular 50px Royal Blue filter trigger with dimmed backdrop & staged popover
 * - Trailing actions slot + active filter chips row
 */
export function SearchTopbarShell({
  searchQuery,
  searchPlaceholder,
  searchAriaLabel = 'Search',
  onSearchChange,
  filterOpen,
  activeFilterCount,
  filterDialogLabel = 'Filters',
  onToggleFilter,
  onCloseFilter,
  filterPopoverContent,
  leadingActions,
  trailingActions,
  elevated = false,
  activeChips,
  surfaceTone = 'white',
}: SearchTopbarShellProps) {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const filterButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === 'Escape' && filterOpen) {
        onCloseFilter()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [filterOpen, onCloseFilter])

  useEffect(() => {
    if (!filterOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [filterOpen])

  const headerBackdropClass =
    surfaceTone === 'cool'
      ? 'bg-gradient-to-b from-[#f4f7fc] via-[#f4f7fc]/96 to-[#f4f7fc]/85 after:from-[#f4f7fc]/85 after:via-[#f4f7fc]/35 after:to-transparent'
      : 'bg-gradient-to-b from-white via-white/96 to-white/85 after:from-white/85 after:via-white/35 after:to-transparent'

  return (
    <header
      className={`sticky top-0 ${headerBackdropClass} px-3 pt-4 pb-3 sm:px-6 lg:px-9 lg:pt-5 lg:pb-3.5 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-7 after:bg-gradient-to-b ${
        filterOpen || elevated ? 'z-50' : 'z-30'
      }`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Optional Leading Action Controls */}
        {leadingActions}

        {/* Long Prominent Elevated Pill Search Bar */}
        <div className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-4.5 h-5 w-5 text-[#475569]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchAriaLabel}
            className="h-[50px] w-full rounded-full border border-[#d9e1ec] bg-white pr-12 pl-12 text-[16px] font-medium text-[#17243a] shadow-[0_6px_22px_-10px_rgba(23,36,58,0.16),0_1px_3px_rgba(23,36,58,0.06)] placeholder:text-[#7a8799] transition-[border-color,box-shadow,background-color] duration-[180ms] hover:border-[#b9c6d8] focus:border-[#28458b] focus:ring-4 focus:ring-[#28458b]/12 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="bs-tactile absolute right-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#eef2f7] text-[#475569] hover:bg-[#e2e8f0] hover:text-[#17243a]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-4 hidden rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#94a3b8] lg:inline-block">
              /
            </kbd>
          )}
        </div>

        {/* Circular Royal Blue Filter Button + Dimmed Screen Backdrop + Smart Filter Popover */}
        <div className="relative shrink-0">
          <button
            ref={filterButtonRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={filterOpen}
            aria-label="Open filters"
            title="Filters"
            onClick={onToggleFilter}
            className={`bs-tactile relative inline-flex h-[50px] w-[50px] items-center justify-center rounded-full text-white shadow-[0_10px_24px_-8px_rgba(40,69,139,0.58)] ${
              filterOpen
                ? 'z-50 bg-[#17243a] ring-4 ring-white/40'
                : activeFilterCount > 0
                  ? 'bg-[#17243a] ring-4 ring-[#28458b]/15'
                  : 'bg-[#28458b] hover:bg-[#1e3670]'
            }`}
          >
            <SlidersHorizontal className="h-[20px] w-[20px]" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f08a18] px-1 font-heading text-[11px] font-extrabold text-white ring-2 ring-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {filterOpen && (
            <div
              aria-hidden="true"
              onClick={onCloseFilter}
              className="bs-overlay-enter fixed inset-0 z-40 bg-[#0b1220]/35 backdrop-blur-[1.5px]"
            />
          )}

          <SmartPopover
            open={filterOpen}
            anchorRef={filterButtonRef}
            width={368}
            align="end"
            preferredSide="bottom"
            offset={12}
            ariaLabel={filterDialogLabel}
            className="rounded-[22px] border border-[#e2e8f0] bg-white p-5 shadow-[0_28px_70px_-16px_rgba(23,36,58,0.34),0_10px_24px_-8px_rgba(23,36,58,0.16)]"
          >
            {filterPopoverContent}
          </SmartPopover>
        </div>

        {/* Trailing Action Buttons */}
        {trailingActions}
      </div>

      {/* Active Filter Chips Row */}
      {activeChips}
    </header>
  )
}

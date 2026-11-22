import { useState } from 'react'
import { Calendar, Film, Image as ImageIcon, Play, X } from 'lucide-react'
import { SearchTopbarShell } from '@brightstart/ui'
import { DISTRICTS } from '@/data/brightstart'
import {
  CUSTOM_GALLERY_CATEGORIES,
  DEFAULT_GALLERY_FILTERS,
  type GalleryCategory,
  type GalleryDateMode,
  type GalleryFilterState,
  type GallerySortBy,
} from '@/apps/gallery/galleryData'

interface GalleryTopbarProps {
  activeCategory: GalleryCategory
  selectedDistrictKey: string
  searchQuery: string
  filters: GalleryFilterState
  hideMediaTypeFilter?: boolean
  getDraftResultCount: (draft: GalleryFilterState) => number
  onSearchChange: (q: string) => void
  onApplyFilters: (next: GalleryFilterState) => void
  onQuickPatchFilters: (next: GalleryFilterState) => void
  onResetAllFilters: () => void
  onClearDistrict: () => void
  onStartTour: () => void
}

const CORE_CATEGORY_LABELS: Record<string, string> = {
  all: 'all showcase items',
  schools: 'partner schools',
  workshop: 'workshops',
  stories: 'transformation stories',
  saved: 'saved items',
}

function getCategorySearchLabel(category: GalleryCategory): string {
  if (CORE_CATEGORY_LABELS[category]) return CORE_CATEGORY_LABELS[category]
  const custom = CUSTOM_GALLERY_CATEGORIES.find((c) => c.slug === category)
  return custom ? custom.label.toLowerCase() : 'gallery items'
}

const YEAR_OPTIONS = ['all', '2026', '2025', '2024'] as const

const DATE_MODE_OPTIONS: { key: GalleryDateMode; label: string }[] = [
  { key: 'before', label: 'Before' },
  { key: 'on', label: 'On' },
  { key: 'after', label: 'After' },
]

const SORT_OPTIONS: { key: GallerySortBy; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
  { key: 'title', label: 'A–Z' },
]

function countFilters(f: GalleryFilterState, hideMediaType: boolean): number {
  return (
    (f.year !== 'all' ? 1 : 0) +
    (f.date ? 1 : 0) +
    (!hideMediaType && f.mediaType !== 'all' ? 1 : 0) +
    (f.sortBy !== 'newest' ? 1 : 0)
  )
}

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function GalleryTopbar({
  activeCategory,
  selectedDistrictKey,
  searchQuery,
  filters,
  hideMediaTypeFilter = false,
  getDraftResultCount,
  onSearchChange,
  onApplyFilters,
  onQuickPatchFilters,
  onResetAllFilters,
  onClearDistrict,
  onStartTour,
}: GalleryTopbarProps) {
  const [filterOpen, setFilterOpen] = useState(false)
  const [draftFilters, setDraftFilters] = useState<GalleryFilterState>(filters)

  const activeDistrict =
    selectedDistrictKey !== 'all'
      ? DISTRICTS.find((d) => d.key === selectedDistrictKey) ?? null
      : null

  const activeFilterCount = countFilters(filters, hideMediaTypeFilter)
  const draftFilterCount = countFilters(draftFilters, hideMediaTypeFilter)
  const draftResultCount = filterOpen ? getDraftResultCount(draftFilters) : 0
  const hasAnyActiveChip = activeFilterCount > 0 || Boolean(activeDistrict)

  function openFilterPopover() {
    setDraftFilters(filters)
    setFilterOpen(true)
  }

  function patchDraft(patch: Partial<GalleryFilterState>) {
    setDraftFilters((prev) => ({ ...prev, ...patch }))
  }

  function handleCommitFilters() {
    setFilterOpen(false)
    onApplyFilters(draftFilters)
  }

  return (
    <SearchTopbarShell
      searchQuery={searchQuery}
      searchPlaceholder={`Search ${getCategorySearchLabel(activeCategory)}...`}
      searchAriaLabel="Search gallery"
      onSearchChange={onSearchChange}
      filterOpen={filterOpen}
      activeFilterCount={activeFilterCount}
      filterDialogLabel="Gallery filters"
      onToggleFilter={() => (filterOpen ? setFilterOpen(false) : openFilterPopover())}
      onCloseFilter={() => setFilterOpen(false)}
      filterPopoverContent={
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[18px] font-bold text-[#17243a]">Filters</h2>
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              aria-label="Close filters"
              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-5">
            {/* 1. Type (hidden on Stories where stories blend photos & video) */}
            {!hideMediaTypeFilter && (
              <div>
                <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Type</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'image', label: 'Photos' },
                      { key: 'video', label: 'Videos' },
                    ] as const
                  ).map((opt) => {
                    const isActive = draftFilters.mediaType === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => patchDraft({ mediaType: opt.key })}
                        className={`bs-tactile rounded-lg py-2 text-[14px] font-semibold ${
                          isActive
                            ? 'bg-[#28458b] text-white shadow-xs'
                            : 'text-[#475569] hover:text-[#17243a]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* 2. Year (mutually clean with specific Date) */}
            <div>
              <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Year</p>
              <div className="grid grid-cols-4 gap-1.5">
                {YEAR_OPTIONS.map((yr) => {
                  const isActive = draftFilters.year === yr
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() =>
                        patchDraft({
                          year: yr,
                          date: yr === 'all' ? draftFilters.date : '',
                        })
                      }
                      className={`bs-tactile rounded-xl border py-2 text-[14px] font-semibold ${
                        isActive
                          ? 'border-[#28458b] bg-[#28458b] text-white'
                          : 'border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cbd5e1] hover:text-[#17243a]'
                      }`}
                    >
                      {yr === 'all' ? 'Any' : yr}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 3. Specific Date (Before / On / After) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="gallery-date-filter"
                  className="text-[14px] font-semibold text-[#17243a]"
                >
                  Date
                </label>
                {draftFilters.date && (
                  <button
                    type="button"
                    onClick={() => patchDraft({ date: '' })}
                    className="text-[13px] font-semibold text-[#cc2222] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              <input
                id="gallery-date-filter"
                type="date"
                value={draftFilters.date}
                onChange={(e) =>
                  patchDraft({
                    date: e.target.value,
                    year: e.target.value ? 'all' : draftFilters.year,
                  })
                }
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14.5px] font-medium text-[#17243a] transition-colors focus:border-[#28458b] focus:bg-white focus:outline-none"
              />

              <div
                className={`mt-2 grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1 transition-opacity duration-150 ${
                  draftFilters.date ? 'opacity-100' : 'opacity-55'
                }`}
              >
                {DATE_MODE_OPTIONS.map((mode) => {
                  const isActive = draftFilters.dateMode === mode.key
                  return (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => patchDraft({ dateMode: mode.key })}
                      className={`bs-tactile rounded-lg py-1.5 text-[13.5px] font-semibold ${
                        isActive
                          ? draftFilters.date
                            ? 'bg-[#28458b] text-white shadow-xs'
                            : 'bg-white text-[#17243a] shadow-xs'
                          : 'text-[#64748b] hover:text-[#17243a]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 4. Sort */}
            <div>
              <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Sort</p>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                {SORT_OPTIONS.map((opt) => {
                  const isActive = draftFilters.sortBy === opt.key
                  const label =
                    opt.key === 'title' && activeCategory === 'schools' ? 'School A–Z' : opt.label
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => patchDraft({ sortBy: opt.key })}
                      className={`bs-tactile rounded-lg py-2 text-[14px] font-semibold ${
                        isActive
                          ? 'bg-[#28458b] text-white shadow-xs'
                          : 'text-[#475569] hover:text-[#17243a]'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#f1f3f6] pt-4">
            <button
              type="button"
              onClick={() => setDraftFilters(DEFAULT_GALLERY_FILTERS)}
              disabled={draftFilterCount === 0}
              className="bs-tactile rounded-full px-3.5 py-2 text-[14px] font-bold text-[#cc2222] hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear all
            </button>

            <button
              type="button"
              onClick={handleCommitFilters}
              className="bs-tactile rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14.5px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a]"
            >
              Show {draftResultCount} {draftResultCount === 1 ? 'item' : 'items'}
            </button>
          </div>
        </>
      }
      trailingActions={
        <button
          type="button"
          onClick={onStartTour}
          title="Play fullscreen slideshow"
          className="bs-tactile inline-flex h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#dce3ee] bg-white px-4 font-heading text-[14.5px] font-bold text-[#17243a] shadow-[0_6px_18px_-10px_rgba(23,36,58,0.16)] hover:border-[#f08a18] hover:bg-[#f08a18] hover:text-white sm:px-5"
        >
          <Play className="h-4 w-4 fill-current" />
          <span className="hidden md:inline">Slideshow</span>
        </button>
      }
      activeChips={
        hasAnyActiveChip ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {activeDistrict && (
              <button
                type="button"
                onClick={onClearDistrict}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] py-1.5 pr-3 pl-2 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5 ring-1 ring-[#dbe6fa]">
                  <img src={activeDistrict.logo} alt="" className="h-full w-full object-contain" />
                </span>
                <span>{activeDistrict.short}</span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {!hideMediaTypeFilter && filters.mediaType !== 'all' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, mediaType: 'all' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                {filters.mediaType === 'video' ? (
                  <Film className="h-4 w-4 text-[#28458b]" />
                ) : (
                  <ImageIcon className="h-4 w-4 text-[#28458b]" />
                )}
                <span>{filters.mediaType === 'video' ? 'Videos' : 'Photos'}</span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {filters.year !== 'all' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, year: 'all' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <Calendar className="h-4 w-4 text-[#28458b]" />
                <span>{filters.year}</span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {filters.date && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, date: '' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <Calendar className="h-4 w-4 text-[#28458b]" />
                <span>
                  {filters.dateMode === 'before'
                    ? 'Before'
                    : filters.dateMode === 'on'
                      ? 'On'
                      : 'After'}{' '}
                  {formatReadableDate(filters.date)}
                </span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {filters.sortBy !== 'newest' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, sortBy: 'newest' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <span>
                  Sort: {SORT_OPTIONS.find((s) => s.key === filters.sortBy)?.label ?? filters.sortBy}
                </span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            <button
              type="button"
              onClick={onResetAllFilters}
              className="bs-tactile inline-flex items-center rounded-full border border-[#fecaca] bg-[#fef2f2] px-3.5 py-1.5 text-[14px] font-bold text-[#cc2222] shadow-[0_6px_16px_-6px_rgba(204,34,34,0.18)] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
            >
              Clear all
            </button>
          </div>
        ) : undefined
      }
    />
  )
}

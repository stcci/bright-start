import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Calendar, Check, Download, Loader2, Plus, Tag, X } from 'lucide-react'
import { SearchTopbarShell, SmartPopover } from '@brightstart/ui'
import {
  CATEGORY_ACCENT_PALETTE,
  toCategorySlug,
  type CategoryRecord,
  type CategoryScope,
} from '@/modules/gallery/galleryCategoriesData'
import {
  DEFAULT_ADMIN_FILTERS,
  type AdminDateMode,
  type AdminFilterState,
  type AdminSortBy,
  type AdminStatusFilter,
} from '@/types'

interface AddCategoryPopoverConfig {
  scope: CategoryScope
  existingCategories: CategoryRecord[]
  onCreateCategory: (payload: { name: string; color: string; scope: CategoryScope }) => void
}

export interface TopbarFilterCapabilities {
  showVisibility?: boolean
  showYear?: boolean
  showDate?: boolean
  sortOptions?: { key: AdminSortBy; label: string }[]
}

interface AdminTopbarProps {
  placeholder: string
  searchQuery: string
  filters: AdminFilterState
  filterCapabilities?: TopbarFilterCapabilities
  actionLabel: string
  actionIcon?: 'plus' | 'download'
  userInitials: string
  userAvatarUrl?: string | null
  userLabel: string
  isPreviewMode: boolean
  statsOpen: boolean
  addCategoryConfig?: AddCategoryPopoverConfig
  onToggleStats: () => void
  onSearchChange: (q: string) => void
  onApplyFilters: (next: AdminFilterState) => void
  onQuickPatchFilters: (next: AdminFilterState) => void
  onResetAllFilters: () => void
  onPrimaryAction: () => void
}

const YEAR_OPTIONS = ['all', '2026', '2025', '2024'] as const

const VISIBILITY_OPTIONS: { key: AdminStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'public', label: 'Public' },
  { key: 'private', label: 'Private' },
]

const DATE_MODE_OPTIONS: { key: AdminDateMode; label: string }[] = [
  { key: 'before', label: 'Before' },
  { key: 'on', label: 'On' },
  { key: 'after', label: 'After' },
]

const SORT_OPTIONS: { key: AdminSortBy; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
  { key: 'title', label: 'A–Z' },
]

function countFilters(
  f: AdminFilterState,
  caps: {
    showVisibility: boolean
    showYear: boolean
    showDate: boolean
    allowedSorts: Set<AdminSortBy>
  },
): number {
  return (
    (caps.showVisibility && f.status !== 'all' ? 1 : 0) +
    (caps.showYear && f.year !== 'all' ? 1 : 0) +
    (caps.showDate && f.date ? 1 : 0) +
    (f.sortBy !== 'newest' && caps.allowedSorts.has(f.sortBy) ? 1 : 0)
  )
}

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function AdminTopbar({
  placeholder,
  searchQuery,
  filters,
  filterCapabilities,
  actionLabel,
  actionIcon = 'plus',
  userInitials,
  userAvatarUrl = null,
  userLabel,
  isPreviewMode,
  statsOpen,
  addCategoryConfig,
  onToggleStats,
  onSearchChange,
  onApplyFilters,
  onQuickPatchFilters,
  onResetAllFilters,
  onPrimaryAction,
}: AdminTopbarProps) {
  const [filterOpen, setFilterOpen] = useState(false)
  const [draftFilters, setDraftFilters] = useState<AdminFilterState>(filters)

  // Add Category Topbar Dropdown state
  const [addDropdownOpen, setAddDropdownOpen] = useState(false)
  const [categoryTitle, setCategoryTitle] = useState('')
  const [categoryColor, setCategoryColor] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const createTimerRef = useRef<number | null>(null)
  const categoryInputRef = useRef<HTMLInputElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)

  const statusOptions = VISIBILITY_OPTIONS
  const statusHeading = 'Visibility'
  const showVisibility = filterCapabilities?.showVisibility ?? true
  const showYear = filterCapabilities?.showYear ?? true
  const showDate = filterCapabilities?.showDate ?? true
  const sortOptions = filterCapabilities?.sortOptions ?? SORT_OPTIONS
  const caps = {
    showVisibility,
    showYear,
    showDate,
    allowedSorts: new Set(sortOptions.map((s) => s.key)),
  }
  const activeFilterCount = countFilters(filters, caps)
  const draftFilterCount = countFilters(draftFilters, caps)

  useEffect(() => {
    return () => {
      if (createTimerRef.current !== null) {
        window.clearTimeout(createTimerRef.current)
      }
    }
  }, [])

  // Lock background scroll & allow Escape to close the Add Category dropdown (when not submitting)
  useEffect(() => {
    if (!addDropdownOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => {
      categoryInputRef.current?.focus()
    }, 60)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCreatingCategory) {
        setAddDropdownOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [addDropdownOpen, isCreatingCategory])

  function openFilterPopover() {
    setAddDropdownOpen(false)
    setDraftFilters(filters)
    setFilterOpen(true)
  }

  function patchDraft(patch: Partial<AdminFilterState>) {
    setDraftFilters((prev) => ({ ...prev, ...patch }))
  }

  function handleCommitFilters() {
    setFilterOpen(false)
    onApplyFilters(draftFilters)
  }

  function handleOpenAddDropdown() {
    if (!addCategoryConfig) {
      onPrimaryAction()
      return
    }
    setFilterOpen(false)
    setCategoryTitle('')
    setCategoryColor('')
    setCategoryError('')
    setAddDropdownOpen(true)
  }

  function handleCloseAddDropdown() {
    if (isCreatingCategory) return
    setAddDropdownOpen(false)
    setCategoryError('')
  }

  const trimmedTitle = categoryTitle.trim()
  const isDuplicateCategory =
    Boolean(addCategoryConfig && trimmedTitle) &&
    addCategoryConfig!.existingCategories.some(
      (c) =>
        c.slug === toCategorySlug(trimmedTitle) ||
        c.name.toLowerCase() === trimmedTitle.toLowerCase(),
    )

  const canSubmitCategory =
    Boolean(addCategoryConfig) &&
    trimmedTitle.length > 0 &&
    categoryColor.length > 0 &&
    !isDuplicateCategory &&
    !isCreatingCategory

  function handleSubmitCategory(e: FormEvent) {
    e.preventDefault()
    if (!addCategoryConfig || !canSubmitCategory) return

    setCategoryError('')
    setIsCreatingCategory(true)

    createTimerRef.current = window.setTimeout(() => {
      addCategoryConfig.onCreateCategory({
        name: trimmedTitle,
        color: categoryColor,
        scope: addCategoryConfig.scope,
      })
      setIsCreatingCategory(false)
      setAddDropdownOpen(false)
      setCategoryTitle('')
      setCategoryColor('')
      createTimerRef.current = null
    }, 1450)
  }

  const showAddDropdown = Boolean(addCategoryConfig) && addDropdownOpen

  return (
    <SearchTopbarShell
      surfaceTone="cool"
      searchQuery={searchQuery}
      searchPlaceholder={placeholder}
      searchAriaLabel="Search admin workspace"
      onSearchChange={onSearchChange}
      filterOpen={filterOpen}
      elevated={showAddDropdown}
      activeFilterCount={activeFilterCount}
      filterDialogLabel="Admin filters"
      onToggleFilter={() => (filterOpen ? setFilterOpen(false) : openFilterPopover())}
      onCloseFilter={() => setFilterOpen(false)}
      leadingActions={
        <button
          type="button"
          aria-pressed={statsOpen}
          aria-label={statsOpen ? 'Hide stats' : 'Show stats'}
          title={statsOpen ? 'Hide stats' : 'Show stats'}
          onClick={onToggleStats}
          className={`bs-tactile inline-flex h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-colors ${
            statsOpen
              ? 'border-[#28458b]/30 bg-[#eff4fb] text-[#28458b] hover:bg-[#e3ecfa]'
              : 'border-[#d9e1ec] bg-white text-[#17243a] shadow-[0_6px_22px_-10px_rgba(23,36,58,0.16),0_1px_3px_rgba(23,36,58,0.06)] hover:border-[#28458b] hover:text-[#28458b]'
          }`}
        >
          <BarChart3 className="h-[18px] w-[18px] shrink-0" />
          <span className="hidden sm:inline">{statsOpen ? 'Hide Stats' : 'Show Stats'}</span>
        </button>
      }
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
            {/* 1. Visibility / Status */}
            {showVisibility && (
              <div>
                <p className="mb-2 text-[14px] font-semibold text-[#17243a]">{statusHeading}</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                  {statusOptions.map((opt) => {
                    const isActive = draftFilters.status === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => patchDraft({ status: opt.key })}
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

            {/* 2. Year */}
            {showYear && (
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
            )}

            {/* 3. Specific Date (Before / On / After) */}
            {showDate && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="admin-date-filter"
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
                  id="admin-date-filter"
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
            )}

            {/* 4. Sort */}
            <div>
              <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Sort</p>
              <div
                className={`grid gap-1 rounded-xl bg-[#f3f5f9] p-1 ${
                  sortOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {sortOptions.map((opt) => {
                  const isActive = draftFilters.sortBy === opt.key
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
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#f1f3f6] pt-4">
            <button
              type="button"
              onClick={() => setDraftFilters(DEFAULT_ADMIN_FILTERS)}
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
              Apply filters
            </button>
          </div>
        </>
      }
      trailingActions={
        <>
          <div className="relative shrink-0">
            <button
              ref={addButtonRef}
              type="button"
              disabled={showAddDropdown}
              aria-haspopup={addCategoryConfig ? 'dialog' : undefined}
              aria-expanded={addCategoryConfig ? showAddDropdown : undefined}
              onClick={handleOpenAddDropdown}
              title={actionLabel}
              className={`bs-tactile relative inline-flex h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 font-heading text-[14.5px] font-bold shadow-[0_6px_18px_-10px_rgba(23,36,58,0.16)] sm:px-5 ${
                showAddDropdown
                  ? 'z-50 cursor-default border-[#28458b]/30 bg-[#f1f5fb] text-[#28458b]/70 ring-4 ring-white/45'
                  : 'border-[#dce3ee] bg-white text-[#17243a] hover:border-[#f08a18] hover:bg-[#f08a18] hover:text-white'
              }`}
            >
              {actionIcon === 'download' ? (
                <Download className="h-4.5 w-4.5" />
              ) : (
                <Plus className="h-4.5 w-4.5" />
              )}
              <span className="hidden md:inline">{actionLabel}</span>
            </button>

            {/* Dimmed Backdrop & Smart Elevated Add Category Popover */}
            {showAddDropdown && addCategoryConfig && (
              <div
                aria-hidden="true"
                onClick={handleCloseAddDropdown}
                className="bs-overlay-enter fixed inset-0 z-40 bg-[#0b1220]/35 backdrop-blur-[1.5px]"
              />
            )}

            <SmartPopover
              open={Boolean(showAddDropdown && addCategoryConfig)}
              anchorRef={addButtonRef}
              width={410}
              align="end"
              preferredSide="bottom"
              offset={12}
              ariaLabel="Add custom category"
              className="rounded-[22px] border border-[#e2e8f0] bg-white p-5 shadow-[0_28px_70px_-16px_rgba(23,36,58,0.34),0_10px_24px_-8px_rgba(23,36,58,0.16)]"
            >
              {addCategoryConfig && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-heading text-[11.5px] font-extrabold tracking-[0.11em] text-[#28458b] uppercase">
                        {addCategoryConfig.scope === 'gallery'
                          ? 'Gallery Category'
                          : 'Story Category'}
                      </p>
                      <h2 className="mt-0.5 font-heading text-[18px] font-bold text-[#17243a]">
                        New Category
                      </h2>
                    </div>

                    <button
                      type="button"
                      disabled={isCreatingCategory}
                      onClick={handleCloseAddDropdown}
                      aria-label="Close add category dropdown"
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSubmitCategory} className="mt-5 space-y-5" noValidate>
                    {/* Category Name / Title */}
                    <div>
                      <label
                        htmlFor="topbar-category-title"
                        className="mb-2 block text-[14px] font-semibold text-[#17243a]"
                      >
                        Category name
                      </label>
                      <input
                        ref={categoryInputRef}
                        id="topbar-category-title"
                        type="text"
                        disabled={isCreatingCategory}
                        value={categoryTitle}
                        onChange={(e) => {
                          setCategoryTitle(e.target.value)
                          if (categoryError) setCategoryError('')
                        }}
                        placeholder={
                          addCategoryConfig.scope === 'gallery'
                            ? 'e.g. Science Competitions...'
                            : 'e.g. Digital Literacy...'
                        }
                        className="h-11 w-full rounded-full border border-[#dce3ee] bg-[#fafbfd] px-4 text-[14.5px] font-medium text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                      />
                      {isDuplicateCategory && (
                        <p className="mt-1.5 px-2 text-[12.5px] font-semibold text-[#cc2222]">
                          A category with this name already exists.
                        </p>
                      )}
                      {categoryError && (
                        <p className="mt-1.5 px-2 text-[12.5px] font-semibold text-[#cc2222]">
                          {categoryError}
                        </p>
                      )}
                    </div>

                    {/* Required Accent Color Picker */}
                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-[14px] font-semibold text-[#17243a]">
                          Category color
                        </span>
                        <span className="text-[12.5px] font-medium text-[#64748b]">
                          {categoryColor
                            ? CATEGORY_ACCENT_PALETTE.find((c) => c.hex === categoryColor)?.label
                            : 'Select a color'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {CATEGORY_ACCENT_PALETTE.map((swatch) => {
                          const isSelected = categoryColor === swatch.hex
                          return (
                            <button
                              key={swatch.hex}
                              type="button"
                              disabled={isCreatingCategory}
                              onClick={() => setCategoryColor(swatch.hex)}
                              aria-label={`Select ${swatch.label}`}
                              aria-pressed={isSelected}
                              className={`bs-tactile inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform disabled:opacity-60 ${
                                isSelected
                                  ? 'scale-110 ring-2 ring-[#17243a] ring-offset-2'
                                  : 'opacity-80 hover:scale-105 hover:opacity-100'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            >
                              {isSelected && <Check className="h-4 w-4 stroke-[2.75]" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Submit Action — Disabled until both Title & Color are selected */}
                    <div className="flex items-center justify-end gap-2.5 border-t border-[#f1f3f6] pt-4">
                      <button
                        type="button"
                        disabled={isCreatingCategory}
                        onClick={handleCloseAddDropdown}
                        className="bs-tactile rounded-full px-4 py-2.5 text-[14px] font-semibold text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a] disabled:opacity-40"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={!canSubmitCategory}
                        className="bs-tactile inline-flex min-w-[148px] items-center justify-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none"
                      >
                        {isCreatingCategory ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Adding…</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            <span>Add Category</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </SmartPopover>
          </div>

          <Link
            to="/profile"
            aria-label="Open Account settings"
            title={isPreviewMode ? `${userLabel} (Local Preview Mode)` : `${userLabel} · Account`}
            className="bs-tactile relative hidden h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#dce3ee] bg-[#f1f5fb] font-heading text-[14px] font-extrabold text-[#28458b] shadow-[0_6px_18px_-10px_rgba(23,36,58,0.14)] hover:border-[#28458b] sm:inline-flex"
          >
            {userAvatarUrl ? (
              <img
                src={userAvatarUrl}
                alt={userLabel}
                className="h-full w-full object-cover"
              />
            ) : (
              userInitials
            )}
            {isPreviewMode && (
              <span
                aria-label="Local Preview Mode"
                className="absolute right-0.5 bottom-0.5 h-3 w-3 rounded-full bg-[#f08a18] ring-2 ring-white"
              />
            )}
          </Link>
        </>
      }
      activeChips={
        activeFilterCount > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {showVisibility && filters.status !== 'all' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, status: 'all' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <Tag className="h-4 w-4 text-[#28458b]" />
                <span>
                  {statusOptions.find((o) => o.key === filters.status)?.label ?? filters.status}
                </span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {showYear && filters.year !== 'all' && (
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

            {showDate && filters.date && (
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

            {filters.sortBy !== 'newest' && caps.allowedSorts.has(filters.sortBy) && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, sortBy: 'newest' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <span>
                  Sort: {sortOptions.find((s) => s.key === filters.sortBy)?.label ?? filters.sortBy}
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

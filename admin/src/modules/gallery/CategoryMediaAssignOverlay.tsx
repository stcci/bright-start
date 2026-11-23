import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react'
import { ShimmerImage, SmartPopover } from '@brightstart/ui'
import {
  EXISTING_IMPACT_STORIES,
  UPLOADED_GALLERY_MEDIA,
  resolveCategoryLinkedItems,
  type CategoryRecord,
  type CategoryScope,
  type LinkedCategoryItem,
} from '@/modules/gallery/galleryCategoriesData'

interface CategoryMediaAssignOverlayProps {
  open: boolean
  targetCategory: CategoryRecord
  scope: CategoryScope
  allScopeCategories: CategoryRecord[]
  liveMediaLibrary?: LinkedCategoryItem[]
  liveStoryCatalog?: LinkedCategoryItem[]
  onClose: () => void
  onConfirmAssign: (itemIds: string[]) => void
}

type AssignStep = 'select' | 'confirm'
type AssignFilter = 'all' | 'untagged' | 'categorized' | 'image' | 'video'

interface ExistingCategoryRef {
  id: string
  name: string
  color: string
}

export function CategoryMediaAssignOverlay({
  open,
  targetCategory,
  scope,
  allScopeCategories,
  liveMediaLibrary,
  liveStoryCatalog,
  onClose,
  onConfirmAssign,
}: CategoryMediaAssignOverlayProps) {
  if (!open) return null
  return (
    <CategoryMediaAssignContent
      key={`${scope}-${targetCategory.id}`}
      targetCategory={targetCategory}
      scope={scope}
      allScopeCategories={allScopeCategories}
      liveMediaLibrary={liveMediaLibrary}
      liveStoryCatalog={liveStoryCatalog}
      onClose={onClose}
      onConfirmAssign={onConfirmAssign}
    />
  )
}

function CategoryMediaAssignContent({
  targetCategory,
  scope,
  allScopeCategories,
  liveMediaLibrary,
  liveStoryCatalog,
  onClose,
  onConfirmAssign,
}: Omit<CategoryMediaAssignOverlayProps, 'open'>) {
  const [step, setStep] = useState<AssignStep>('select')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchExpanded, setSearchExpanded] = useState(false)
  const [filterMenuOpen, setFilterMenuOpen] = useState(false)
  const [filter, setFilter] = useState<AssignFilter>('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [previewItemId, setPreviewItemId] = useState<string | null>(null)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const filterButtonRef = useRef<HTMLButtonElement>(null)

  const isGallery = scope === 'gallery'
  const catalog = isGallery
    ? (liveMediaLibrary ?? UPLOADED_GALLERY_MEDIA)
    : (liveStoryCatalog ?? EXISTING_IMPACT_STORIES)

  useEffect(() => {
    if (searchExpanded) {
      searchInputRef.current?.focus()
    }
  }, [searchExpanded])

  const currentLinkedIds = useMemo(
    () => new Set(resolveCategoryLinkedItems(targetCategory, scope, catalog).map((item) => item.id)),
    [catalog, scope, targetCategory],
  )

  // Map each item to any OTHER category it currently belongs to
  const otherCategoryMap = useMemo(() => {
    const map = new Map<string, ExistingCategoryRef[]>()
    for (const cat of allScopeCategories) {
      if (cat.id === targetCategory.id) continue
      for (const item of resolveCategoryLinkedItems(cat, scope, catalog)) {
        const list = map.get(item.id) ?? []
        list.push({ id: cat.id, name: cat.name, color: cat.color })
        map.set(item.id, list)
      }
    }
    return map
  }, [allScopeCategories, catalog, scope, targetCategory.id])

  // Only show items not already in this target category
  const availableItems = useMemo(
    () => catalog.filter((item) => !currentLinkedIds.has(item.id)),
    [catalog, currentLinkedIds],
  )

  // Per-filter counts for the Filter Dropdown
  const filterCounts = useMemo(() => {
    let untagged = 0
    let categorized = 0
    let image = 0
    let video = 0
    for (const item of availableItems) {
      const hasCats = (otherCategoryMap.get(item.id)?.length ?? 0) > 0
      if (hasCats) categorized += 1
      else untagged += 1
      if (item.mediaType === 'image') image += 1
      if (item.mediaType === 'video') video += 1
    }
    return { all: availableItems.length, untagged, categorized, image, video }
  }, [availableItems, otherCategoryMap])

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return availableItems.filter((item) => {
      const existingCats = otherCategoryMap.get(item.id) ?? []
      if (filter === 'untagged' && existingCats.length > 0) return false
      if (filter === 'categorized' && existingCats.length === 0) return false
      if (filter === 'image' && item.mediaType !== 'image') return false
      if (filter === 'video' && item.mediaType !== 'video') return false
      if (!q) return true
      const catNames = existingCats.map((c) => c.name).join(' ')
      return `${item.title} ${item.schoolName ?? ''} ${item.subtitle} ${item.districtShort} ${catNames} ${item.summary}`
        .toLowerCase()
        .includes(q)
    })
  }, [availableItems, filter, otherCategoryMap, searchQuery])

  const selectedItems = useMemo(() => {
    const map = new Map(availableItems.map((item) => [item.id, item]))
    return selectedIds
      .map((id) => map.get(id))
      .filter((item): item is LinkedCategoryItem => Boolean(item))
  }, [availableItems, selectedIds])

  const reassigningItems = useMemo(
    () => selectedItems.filter((item) => (otherCategoryMap.get(item.id)?.length ?? 0) > 0),
    [otherCategoryMap, selectedItems],
  )

  const untaggedSelectedItems = useMemo(
    () => selectedItems.filter((item) => (otherCategoryMap.get(item.id)?.length ?? 0) === 0),
    [otherCategoryMap, selectedItems],
  )

  // List used for Prev / Next navigation inside the enlarged preview lightbox
  const previewPool = step === 'select' ? filteredItems : selectedItems
  const previewIndex =
    previewItemId !== null ? previewPool.findIndex((item) => item.id === previewItemId) : -1
  const previewItem =
    previewItemId !== null
      ? (previewPool[previewIndex] ??
        availableItems.find((item) => item.id === previewItemId) ??
        null)
      : null

  function toggleSelect(itemId: string) {
    setSelectedIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
    )
  }

  function removeFromSelection(itemId: string) {
    setSelectedIds((prev) => prev.filter((id) => id !== itemId))
  }

  function handleSelectAllVisible() {
    const visibleIds = filteredItems.map((i) => i.id)
    setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    setFilterMenuOpen(false)
  }

  function handleConfirmFinal() {
    if (selectedIds.length === 0) return
    onConfirmAssign(selectedIds)
    onClose()
  }

  function stepPreview(direction: -1 | 1) {
    if (previewPool.length <= 1 || previewIndex < 0) return
    const nextIdx = (previewIndex + direction + previewPool.length) % previewPool.length
    setPreviewItemId(previewPool[nextIdx].id)
  }

  const filterOptions: { key: AssignFilter; label: string; count: number }[] = isGallery
    ? [
        { key: 'all', label: 'All Media', count: filterCounts.all },
        { key: 'untagged', label: 'Uncategorized', count: filterCounts.untagged },
        { key: 'categorized', label: 'Categorized', count: filterCounts.categorized },
        { key: 'image', label: 'Photos', count: filterCounts.image },
        { key: 'video', label: 'Videos', count: filterCounts.video },
      ]
    : [
        { key: 'all', label: 'All Stories', count: filterCounts.all },
        { key: 'untagged', label: 'Uncategorized', count: filterCounts.untagged },
        { key: 'categorized', label: 'Categorized', count: filterCounts.categorized },
      ]

  const activeFilterLabel = filterOptions.find((opt) => opt.key === filter)?.label ?? 'All'
  const hasActiveSearch = searchQuery.trim().length > 0
  const hasActiveFilter = filter !== 'all'

  const itemNounPlural = isGallery ? 'items' : 'stories'

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          step === 'select'
            ? `Select ${isGallery ? 'media' : 'stories'} for ${targetCategory.name}`
            : `Confirm assignment to ${targetCategory.name}`
        }
        className="bs-overlay-enter fixed inset-0 z-[75] flex h-dvh w-full flex-col overflow-hidden bg-white"
      >
        <div className="bs-surface-enter relative flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white">
          {/* Responsive Single-Row Header Bar */}
          <header className="relative z-20 shrink-0 border-b border-[#eff1f5] bg-white px-3.5 py-2.5 sm:px-5">
            {step === 'select' && searchExpanded ? (
              /* Expanded Full-Bar Search Mode — Hides All Other Content on the Bar */
              <div className="bs-surface-enter flex h-9 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSearchExpanded(false)}
                  aria-label="Exit search"
                  className="bs-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b] hover:text-[#28458b]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#28458b]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' || e.key === 'Enter') {
                        setSearchExpanded(false)
                      }
                    }}
                    placeholder={
                      isGallery
                        ? 'Search uploaded media by title, school, district, category...'
                        : 'Search existing stories by title, school, district...'
                    }
                    className="h-9 w-full rounded-full border border-[#28458b] bg-[#fafbfd] pr-9 pl-10 text-[13.5px] font-medium text-[#17243a] outline-none ring-2 ring-[#28458b]/12 placeholder:text-[#94a3b8] focus:bg-white"
                  />
                  {hasActiveSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('')
                        searchInputRef.current?.focus()
                      }}
                      aria-label="Clear search text"
                      className="bs-tactile absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#64748b] hover:bg-[#e2e8f0] hover:text-[#17243a]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSearchExpanded(false)}
                  className="bs-tactile shrink-0 rounded-full bg-[#28458b] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#17243a]"
                >
                  Done
                </button>
              </div>
            ) : (
              /* Default Compact Single-Line Header (Never Wraps or Breaks on Mobile) */
              <div className="flex h-9 items-center justify-between gap-2">
                {/* Left: Title + Target Category Pill */}
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <h2 className="shrink-0 font-heading text-[15px] font-bold text-[#17243a] sm:text-[16.5px]">
                    {step === 'select'
                      ? isGallery
                        ? 'Select Media'
                        : 'Select Stories'
                      : 'Confirm Assignment'}
                  </h2>

                  <span className="inline-flex min-w-0 max-w-[130px] items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#fafbfd] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#17243a] sm:max-w-[220px] sm:text-[12px]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: targetCategory.color }}
                    />
                    <span className="truncate">{targetCategory.name}</span>
                  </span>
                </div>

                {/* Right Controls: Search Button + Filter Dropdown + Close */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {step === 'select' && (
                    <>
                      {/* Default Compact Search Trigger Button (Expands Full Bar on Click) */}
                      <button
                        type="button"
                        onClick={() => {
                          setFilterMenuOpen(false)
                          setSearchExpanded(true)
                        }}
                        aria-label="Search media"
                        title={hasActiveSearch ? `Searching: "${searchQuery}"` : 'Search'}
                        className={`bs-tactile relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full border transition-colors ${
                          hasActiveSearch
                            ? 'border-[#28458b] bg-[#eff4fb] px-3 text-[#28458b]'
                            : 'w-9 border-[#dce3ee] bg-[#fafbfd] text-[#475569] hover:border-[#28458b] hover:bg-white hover:text-[#28458b] sm:w-auto sm:px-3.5'
                        }`}
                      >
                        <Search className="h-4 w-4 shrink-0" />
                        {hasActiveSearch ? (
                          <span className="max-w-[72px] truncate text-[12px] font-semibold sm:max-w-[130px]">
                            {searchQuery}
                          </span>
                        ) : (
                          <span className="hidden text-[12.5px] font-semibold sm:inline">
                            Search
                          </span>
                        )}
                        {hasActiveSearch && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#28458b]" />
                        )}
                      </button>

                      {/* Responsive Filter & Batch Actions Dropdown */}
                      <div className="relative">
                        <button
                          ref={filterButtonRef}
                          type="button"
                          onClick={() => setFilterMenuOpen((prev) => !prev)}
                          aria-haspopup="menu"
                          aria-expanded={filterMenuOpen}
                          aria-label="Filter media"
                          className={`bs-tactile inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] font-semibold transition-colors sm:px-3.5 ${
                            hasActiveFilter || filterMenuOpen
                              ? 'border-[#28458b] bg-[#28458b] text-white'
                              : 'border-[#dce3ee] bg-white text-[#475569] hover:border-[#28458b] hover:text-[#28458b]'
                          }`}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                          <span className="hidden max-w-[100px] truncate sm:inline">
                            {activeFilterLabel}
                          </span>
                          {hasActiveFilter && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#f9a21a] sm:hidden" />
                          )}
                          <ChevronDown
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                              filterMenuOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        <SmartPopover
                          open={filterMenuOpen}
                          anchorRef={filterButtonRef}
                          width={230}
                          align="end"
                          preferredSide="bottom"
                          offset={8}
                          zIndexClass="z-[95]"
                          role="menu"
                          ariaLabel="Filter and selection options"
                          onDismiss={() => setFilterMenuOpen(false)}
                          className="rounded-2xl border border-[#dce3ee] bg-white p-1.5 shadow-[0_22px_50px_-14px_rgba(15,23,42,0.32)]"
                        >
                            <p className="px-2.5 pt-1.5 pb-1 font-heading text-[10.5px] font-extrabold tracking-[0.08em] text-[#94a3b8] uppercase">
                              Filter Library
                            </p>

                            <div className="space-y-0.5">
                              {filterOptions.map((opt) => {
                                const isActive = filter === opt.key
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={isActive}
                                    onClick={() => {
                                      setFilter(opt.key)
                                      setFilterMenuOpen(false)
                                    }}
                                    className={`bs-tactile flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] ${
                                      isActive
                                        ? 'bg-[#eff4fb] font-bold text-[#28458b]'
                                        : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2">
                                      <Check
                                        className={`h-3.5 w-3.5 ${
                                          isActive ? 'opacity-100' : 'opacity-0'
                                        }`}
                                      />
                                      <span>{opt.label}</span>
                                    </span>
                                    <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[11px] font-semibold text-[#64748b]">
                                      {opt.count}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>

                            <div className="my-1.5 border-t border-[#f1f3f6]" />

                            <p className="px-2.5 pt-1 pb-1 font-heading text-[10.5px] font-extrabold tracking-[0.08em] text-[#94a3b8] uppercase">
                              Selection
                            </p>

                            <div className="space-y-0.5">
                              <button
                                type="button"
                                role="menuitem"
                                disabled={filteredItems.length === 0}
                                onClick={handleSelectAllVisible}
                                className="bs-tactile flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold text-[#28458b] hover:bg-[#eff4fb] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <span>Select all shown</span>
                                <span className="text-[11.5px] text-[#64748b]">
                                  {filteredItems.length}
                                </span>
                              </button>

                              {selectedIds.length > 0 && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setSelectedIds([])
                                    setFilterMenuOpen(false)
                                  }}
                                  className="bs-tactile flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold text-[#cc2222] hover:bg-[#fef2f2]"
                                >
                                  <span>Clear selected</span>
                                  <span className="text-[11.5px]">{selectedIds.length}</span>
                                </button>
                              )}

                              {(hasActiveSearch || hasActiveFilter) && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setSearchQuery('')
                                    setFilter('all')
                                    setFilterMenuOpen(false)
                                  }}
                                  className="bs-tactile flex w-full items-center rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]"
                                >
                                  Reset search &amp; filter
                                </button>
                              )}
                            </div>
                        </SmartPopover>
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close selection overlay"
                    className="bs-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Slim Active Query / Filter Strip (Only shown when collapsed AND filtered) */}
            {step === 'select' && !searchExpanded && (hasActiveSearch || hasActiveFilter) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#f1f3f6] pt-2 text-[11.5px]">
                <span className="font-medium text-[#94a3b8]">{filteredItems.length} shown</span>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="bs-tactile inline-flex items-center gap-1 rounded-full bg-[#eff4fb] px-2.5 py-0.5 font-semibold text-[#28458b] hover:bg-[#dbeafe]"
                  >
                    <span>{activeFilterLabel}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="bs-tactile inline-flex max-w-[200px] items-center gap-1 rounded-full bg-[#eff4fb] px-2.5 py-0.5 font-semibold text-[#28458b] hover:bg-[#dbeafe]"
                  >
                    <span className="truncate">&ldquo;{searchQuery}&rdquo;</span>
                    <X className="h-3 w-3 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </header>

          {/* Spacious Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#fafbfd] p-3 sm:p-4">
            {step === 'select' ? (
              availableItems.length === 0 ? (
                <div className="mx-auto mt-10 flex max-w-md flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-12 text-center">
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${targetCategory.color}18`,
                      color: targetCategory.color,
                    }}
                  >
                    {isGallery ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <BookOpen className="h-5 w-5" />
                    )}
                  </span>
                  <p className="mt-3 font-heading text-[15.5px] font-bold text-[#17243a]">
                    All {isGallery ? 'uploaded media' : 'existing stories'} are already in{' '}
                    {targetCategory.name}
                  </p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="mx-auto mt-10 max-w-md rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-10 text-center">
                  <p className="font-heading text-[15px] font-bold text-[#17243a]">
                    No matching {itemNounPlural}
                  </p>
                  <p className="mt-1 text-[13px] text-[#64748b]">
                    Try clearing your search or switching the filter dropdown.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setFilter('all')
                    }}
                    className="bs-tactile mt-4 rounded-full bg-[#eff4fb] px-4 py-1.5 text-[12.5px] font-semibold text-[#28458b] hover:bg-[#28458b] hover:text-white"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                /* High-Density Responsive Grid — Fits Cleanly from 320px Mobile to Desktop */
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {filteredItems.map((item) => {
                    const isSelected = selectedIds.includes(item.id)
                    const existingCats = otherCategoryMap.get(item.id) ?? []

                    return (
                      <article
                        key={item.id}
                        onClick={() => toggleSelect(item.id)}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            toggleSelect(item.id)
                          }
                        }}
                        className={`group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-[14px] border bg-white transition-all duration-150 ${
                          isSelected
                            ? 'border-[#28458b] ring-2 ring-[#28458b]/25 shadow-[0_10px_24px_-12px_rgba(40,69,139,0.45)]'
                            : 'border-[#e5e9f0] shadow-[0_4px_14px_-10px_rgba(15,23,42,0.18)] hover:border-[#28458b]/45 hover:shadow-[0_10px_22px_-14px_rgba(23,36,58,0.28)]'
                        }`}
                      >
                        {/* Compact Uniform Thumbnail */}
                        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#eef2f6]">
                          <ShimmerImage
                            src={item.thumbnail}
                            alt={item.title}
                            toneKey={`assign-grid-${item.id}`}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-200 ${
                              isSelected ? 'scale-[1.03]' : 'group-hover:scale-[1.04]'
                            }`}
                          />

                          {isSelected && (
                            <div className="pointer-events-none absolute inset-0 bg-[#28458b]/18" />
                          )}

                          {/* Compact Top-Left Type Pill */}
                          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-[#0f172a]/76 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                            {item.mediaType === 'video' ? (
                              <>
                                <Film className="h-2.5 w-2.5" />
                                <span>{item.duration ?? 'Video'}</span>
                              </>
                            ) : isGallery ? (
                              <>
                                <ImageIcon className="h-2.5 w-2.5" />
                                <span>Photo</span>
                              </>
                            ) : (
                              <>
                                <BookOpen className="h-2.5 w-2.5" />
                                <span>Story</span>
                              </>
                            )}
                          </span>

                          {/* Top-Right Selection Checkbox */}
                          <span
                            aria-hidden="true"
                            className={`absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-xs transition-all ${
                              isSelected
                                ? 'scale-105 border-white bg-[#28458b] text-white'
                                : 'border-white/90 bg-white/85 text-transparent backdrop-blur-xs group-hover:border-[#28458b] group-hover:bg-white'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>

                          {/* Bottom-Right Enlarge / Inspect Button (Does NOT toggle selection) */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setPreviewItemId(item.id)
                            }}
                            title="Enlarge to inspect"
                            aria-label={`Enlarge ${item.title}`}
                            className="bs-tactile absolute right-1.5 bottom-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0f172a]/72 text-white shadow-xs backdrop-blur-xs transition-colors hover:bg-[#28458b]"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Compact Details Underneath */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 p-2 sm:p-2.5">
                          <div className="min-w-0 space-y-1">
                            {item.hasTitle !== false ? (
                              <h3 className="truncate font-heading text-[11.5px] leading-tight font-bold text-[#17243a] sm:text-[12px]">
                                {item.title}
                              </h3>
                            ) : (
                              <p className="truncate text-[10.5px] font-medium italic text-[#94a3b8]">
                                Untitled
                              </p>
                            )}

                            {item.schoolName && (
                              <p className="flex min-w-0 items-center gap-1 text-[10.5px] font-medium text-[#475569] sm:text-[11px]">
                                <Building2 className="h-3 w-3 shrink-0 text-[#0e6b40]" />
                                <span className="truncate">{item.schoolName}</span>
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {existingCats.length === 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf7f0] px-1.5 py-0.5 text-[10px] font-semibold text-[#0e6b40]">
                                  <Tag className="h-2.5 w-2.5" />
                                  <span>Uncategorized</span>
                                </span>
                              ) : (
                                existingCats.map((cat) => (
                                  <span
                                    key={cat.id}
                                    className="inline-flex max-w-full items-center gap-1 truncate rounded-full border px-1.5 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      borderColor: `${cat.color}38`,
                                      backgroundColor: `${cat.color}12`,
                                      color: cat.color,
                                    }}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: cat.color }}
                                    />
                                    <span className="truncate">{cat.name}</span>
                                  </span>
                                ))
                              )}
                            </div>
                          </div>

                          {(item.districtShort || item.date) && (
                            <div className="flex items-center justify-between gap-1 border-t border-[#f1f3f6] pt-1 text-[10px] font-medium text-[#64748b] sm:text-[10.5px]">
                              {item.districtShort ? (
                                <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                  <MapPin className="h-2.5 w-2.5 shrink-0 text-[#94a3b8]" />
                                  <span className="truncate">{item.districtShort}</span>
                                </span>
                              ) : (
                                <span />
                              )}
                              {item.date && <span className="shrink-0 text-[#94a3b8]">{item.date}</span>}
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )
            ) : (
              /* Step 2: Compact Responsive Review & Confirm Screen */
              <div className="bs-page-enter mx-auto max-w-[920px] space-y-4">
                {selectedItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-12 text-center">
                    <p className="font-heading text-[16px] font-bold text-[#17243a]">
                      No {itemNounPlural} left to assign
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#64748b]">
                      Go back to select items or cancel.
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep('select')}
                      className="bs-tactile mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-2 font-heading text-[13.5px] font-bold text-white hover:bg-[#17243a]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back to Selection</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Already Categorized Items — Ask to Confirm Reassignment or Remove */}
                    {reassigningItems.length > 0 && (
                      <section className="overflow-hidden rounded-[18px] border border-[#f5d093] bg-white shadow-[0_10px_28px_-22px_rgba(180,83,9,0.28)]">
                        <div className="flex items-start gap-2.5 border-b border-[#fae4be] bg-[#fff9ed] px-3.5 py-3 sm:px-4">
                          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f08a18]/18 text-[#b45309]">
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-heading text-[14px] font-bold text-[#7c2d12]">
                              Already in another category ({reassigningItems.length})
                            </h3>
                            <p className="mt-0.5 text-[12px] leading-relaxed text-[#92400e] sm:text-[12.5px]">
                              Confirm below to move these to <strong>{targetCategory.name}</strong>,
                              or click <strong>Remove</strong> to keep any item in its current
                              category.
                            </p>
                          </div>
                        </div>

                        <div className="divide-y divide-[#f3f4f6]">
                          {reassigningItems.map((item) => {
                            const existingCats = otherCategoryMap.get(item.id) ?? []
                            return (
                              <div
                                key={item.id}
                                className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                              >
                                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewItemId(item.id)}
                                    title="Enlarge to inspect"
                                    className="group relative h-14 w-18 shrink-0 overflow-hidden rounded-lg ring-1 ring-[#e2e8f0]"
                                  >
                                    <ShimmerImage
                                      src={item.thumbnail}
                                      alt={item.title}
                                      toneKey={`assign-review-${item.id}`}
                                      className="h-full w-full object-cover"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/0 text-white opacity-0 transition-all group-hover:bg-[#0f172a]/45 group-hover:opacity-100">
                                      <Maximize2 className="h-3.5 w-3.5" />
                                    </span>
                                  </button>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-heading text-[13.5px] font-bold text-[#17243a] sm:text-[14px]">
                                      {item.hasTitle !== false ? item.title : 'Untitled upload'}
                                    </p>
                                    {item.schoolName && (
                                      <p className="flex items-center gap-1 truncate text-[12px] font-medium text-[#475569]">
                                        <Building2 className="h-3 w-3 shrink-0 text-[#0e6b40]" />
                                        <span className="truncate">{item.schoolName}</span>
                                      </p>
                                    )}

                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold sm:text-[11.5px]">
                                      {existingCats.map((cat) => (
                                        <span
                                          key={cat.id}
                                          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5"
                                          style={{
                                            borderColor: `${cat.color}40`,
                                            backgroundColor: `${cat.color}12`,
                                            color: cat.color,
                                          }}
                                        >
                                          <span
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{ backgroundColor: cat.color }}
                                          />
                                          <span>{cat.name}</span>
                                        </span>
                                      ))}
                                      <ArrowRight className="h-3 w-3 text-[#94a3b8]" />
                                      <span
                                        className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5"
                                        style={{
                                          borderColor: `${targetCategory.color}45`,
                                          backgroundColor: `${targetCategory.color}16`,
                                          color: targetCategory.color,
                                        }}
                                      >
                                        <span
                                          className="h-1.5 w-1.5 rounded-full"
                                          style={{ backgroundColor: targetCategory.color }}
                                        />
                                        <span>{targetCategory.name}</span>
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeFromSelection(item.id)}
                                  className="bs-tactile inline-flex shrink-0 items-center justify-center gap-1 self-end rounded-full border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-[12px] font-bold text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white sm:self-center"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      </section>
                    )}

                    {/* Untagged Items Ready to Assign */}
                    {untaggedSelectedItems.length > 0 && (
                      <section className="overflow-hidden rounded-[18px] border border-[#dce6df] bg-white shadow-[0_10px_28px_-24px_rgba(14,107,64,0.2)]">
                        <div className="flex items-center gap-2 border-b border-[#e8f0eb] bg-[#f4fbf7] px-3.5 py-2.5 sm:px-4">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0e6b40]/12 text-[#0e6b40]">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                          <h3 className="font-heading text-[13.5px] font-bold text-[#17243a] sm:text-[14px]">
                            Ready to assign · Uncategorized ({untaggedSelectedItems.length})
                          </h3>
                        </div>

                        <div className="divide-y divide-[#f3f4f6]">
                          {untaggedSelectedItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                                <button
                                  type="button"
                                  onClick={() => setPreviewItemId(item.id)}
                                  title="Enlarge to inspect"
                                  className="group relative h-14 w-18 shrink-0 overflow-hidden rounded-lg ring-1 ring-[#e2e8f0]"
                                >
                                  <ShimmerImage
                                    src={item.thumbnail}
                                    alt={item.title}
                                    toneKey={`assign-ready-${item.id}`}
                                    className="h-full w-full object-cover"
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/0 text-white opacity-0 transition-all group-hover:bg-[#0f172a]/45 group-hover:opacity-100">
                                    <Maximize2 className="h-3.5 w-3.5" />
                                  </span>
                                </button>

                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-heading text-[13.5px] font-bold text-[#17243a] sm:text-[14px]">
                                    {item.hasTitle !== false ? item.title : 'Untitled upload'}
                                  </p>
                                  {item.schoolName && (
                                    <p className="flex items-center gap-1 truncate text-[12px] font-medium text-[#475569]">
                                      <Building2 className="h-3 w-3 shrink-0 text-[#0e6b40]" />
                                      <span className="truncate">{item.schoolName}</span>
                                    </p>
                                  )}
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold sm:text-[11.5px]">
                                    <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[#64748b]">
                                      Uncategorized
                                    </span>
                                    <ArrowRight className="h-3 w-3 text-[#94a3b8]" />
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5"
                                      style={{
                                        borderColor: `${targetCategory.color}45`,
                                        backgroundColor: `${targetCategory.color}16`,
                                        color: targetCategory.color,
                                      }}
                                    >
                                      <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{ backgroundColor: targetCategory.color }}
                                      />
                                      <span>{targetCategory.name}</span>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeFromSelection(item.id)}
                                className="bs-tactile inline-flex shrink-0 items-center justify-center gap-1 self-end rounded-full border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#64748b] hover:border-[#cc2222] hover:bg-[#fef2f2] hover:text-[#cc2222] sm:self-center"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Compact Single-Row Responsive Bottom Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[#eff1f5] bg-white px-3.5 py-2.5 sm:px-5">
            {step === 'select' ? (
              <>
                <div className="flex min-w-0 items-center gap-2 text-[12.5px] font-medium text-[#64748b] sm:text-[13px]">
                  {selectedIds.length === 0 ? (
                    <>
                      <span className="truncate sm:hidden">0 selected</span>
                      <span className="hidden truncate sm:inline">
                        Click cards to select, or tap expand to inspect.
                      </span>
                    </>
                  ) : (
                    <>
                      <strong className="shrink-0 font-heading text-[13px] text-[#17243a] sm:text-[13.5px]">
                        {selectedIds.length} selected
                      </strong>
                      {reassigningItems.length > 0 && (
                        <span className="hidden items-center gap-1 rounded-full bg-[#fff6e5] px-2 py-0.5 text-[11px] font-semibold text-[#b45309] sm:inline-flex">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{reassigningItems.length} categorized</span>
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="bs-tactile rounded-full border border-[#dce3ee] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#17243a] hover:text-[#17243a] sm:px-4 sm:py-2 sm:text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      setSearchExpanded(false)
                      setFilterMenuOpen(false)
                      setStep('confirm')
                    }}
                    className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-1.5 font-heading text-[12.5px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none sm:px-5 sm:py-2 sm:text-[13.5px]"
                  >
                    <span>Done{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b] sm:px-4 sm:py-2 sm:text-[13px]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="bs-tactile hidden rounded-full border border-[#dce3ee] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] hover:border-[#17243a] hover:text-[#17243a] sm:inline-flex"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={handleConfirmFinal}
                    className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-1.5 font-heading text-[12.5px] font-bold text-white shadow-[0_8px_20px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none sm:px-5 sm:py-2 sm:text-[13.5px]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Confirm ({selectedIds.length})</span>
                  </button>
                </div>
              </>
            )}
          </footer>
        </div>
      </div>

      {/* Enlarged Single-Media Inspection Lightbox (Responsive & Preserves All Selections) */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${previewItem.title}`}
          className="bs-overlay-enter fixed inset-0 z-[85] flex items-center justify-center bg-[#060b16]/82 p-2.5 backdrop-blur-[6px] sm:p-5"
        >
          <div className="bs-surface-enter relative flex max-h-[92dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_40px_100px_-20px_rgba(0,0,0,0.65)] lg:flex-row">
            {/* Floating Mobile Close Button Always Reachable */}
            <button
              type="button"
              onClick={() => setPreviewItemId(null)}
              aria-label="Close enlarged preview"
              className="bs-tactile absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#0f172a]/75 text-white shadow-md backdrop-blur-xs hover:border-[#cc2222] hover:bg-[#cc2222] lg:hidden"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            {/* Full Enlarged Visual Stage */}
            <div className="relative flex max-h-[46dvh] min-h-[220px] flex-1 items-center justify-center bg-[#0f172a] lg:max-h-none lg:min-h-[440px]">
              <ShimmerImage
                src={previewItem.thumbnail}
                alt={previewItem.title}
                toneKey={`assign-lightbox-${previewItem.id}`}
                wrapperClassName="relative flex max-h-[46dvh] min-h-[220px] w-full items-center justify-center overflow-hidden lg:max-h-[88vh] lg:min-h-[440px]"
                className="max-h-[46dvh] w-full object-contain lg:max-h-[88vh]"
              />

              {previewPool.length > 1 && previewIndex >= 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepPreview(-1)}
                    aria-label="Previous item"
                    className="bs-tactile absolute top-1/2 left-2.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#17243a] shadow-md hover:bg-white sm:h-10 sm:w-10"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepPreview(1)}
                    aria-label="Next item"
                    className="bs-tactile absolute top-1/2 right-2.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#17243a] shadow-md hover:bg-white sm:h-10 sm:w-10"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#0f172a]/80 px-2.5 py-1 text-[11.5px] font-bold text-white backdrop-blur-xs">
                {previewItem.mediaType === 'video' ? (
                  <>
                    <Film className="h-3.5 w-3.5" />
                    <span>Video · {previewItem.duration ?? 'Clip'}</span>
                  </>
                ) : isGallery ? (
                  <>
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Photo</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Impact Story</span>
                  </>
                )}
              </span>
            </div>

            {/* Right / Bottom Verification Details & Selection Toggle */}
            <aside className="flex min-h-0 w-full shrink-0 flex-col justify-between overflow-y-auto border-t border-[#eff1f5] bg-white p-4 sm:p-5 lg:w-[340px] lg:border-t-0 lg:border-l">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading text-[10.5px] font-extrabold tracking-[0.08em] text-[#64748b] uppercase">
                      Quick Inspection
                    </p>
                    <h3 className="mt-0.5 font-heading text-[16.5px] leading-snug font-bold text-[#17243a] sm:text-[18px]">
                      {previewItem.hasTitle !== false ? previewItem.title : 'Untitled upload'}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewItemId(null)}
                    aria-label="Close enlarged preview"
                    className="bs-tactile hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white lg:inline-flex"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                <div className="space-y-2 rounded-2xl border border-[#f1f3f6] bg-[#fafbfd] p-3 text-[12.5px] sm:text-[13px]">
                  {previewItem.schoolName && (
                    <div className="flex items-start gap-2 font-semibold text-[#17243a]">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0e6b40]" />
                      <span>{previewItem.schoolName}</span>
                    </div>
                  )}

                  {(previewItem.districtShort || previewItem.date) && (
                    <div className="flex flex-wrap items-center gap-2 text-[#475569]">
                      {previewItem.districtShort && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]" />
                          <span>{previewItem.districtShort}</span>
                        </span>
                      )}
                      {previewItem.districtShort && previewItem.date && (
                        <span className="text-[#cbd5e1]">·</span>
                      )}
                      {previewItem.date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]" />
                          <span>{previewItem.date}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {(otherCategoryMap.get(previewItem.id) ?? []).length === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf7f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0e6b40]">
                        <Tag className="h-3 w-3" />
                        <span>Currently uncategorized</span>
                      </span>
                    ) : (
                      (otherCategoryMap.get(previewItem.id) ?? []).map((cat) => (
                        <span
                          key={cat.id}
                          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            borderColor: `${cat.color}40`,
                            backgroundColor: `${cat.color}12`,
                            color: cat.color,
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>Current: {cat.name}</span>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <p className="text-[13px] leading-relaxed text-[#475569]">{previewItem.summary}</p>
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-[#f1f3f6] pt-3.5">
                <button
                  type="button"
                  onClick={() => toggleSelect(previewItem.id)}
                  className={`bs-tactile inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 font-heading text-[13.5px] font-bold ${
                    selectedIds.includes(previewItem.id)
                      ? 'border border-[#28458b] bg-[#eff4fb] text-[#28458b] hover:border-[#cc2222] hover:bg-[#fee2e2] hover:text-[#cc2222]'
                      : 'bg-[#28458b] text-white hover:bg-[#17243a]'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {selectedIds.includes(previewItem.id)
                      ? `Selected for ${targetCategory.name}`
                      : `Select for ${targetCategory.name}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewItemId(null)}
                  className="bs-tactile w-full rounded-full border border-[#e2e8f0] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] hover:border-[#17243a] hover:text-[#17243a]"
                >
                  Back to Grid (Keep Selections)
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}
    </>
  )
}

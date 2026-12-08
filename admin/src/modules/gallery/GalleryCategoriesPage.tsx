import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Pencil,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { ConfirmationModal } from '@brightstart/ui'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { CategoryDetailOverlay } from '@/modules/gallery/CategoryDetailOverlay'
import {
  CATEGORY_ACCENT_PALETTE,
  UPLOADED_GALLERY_MEDIA,
  resolveCategoryLinkedItems,
  type CategoryRecord,
  type CategoryVisibility,
} from '@/modules/gallery/galleryCategoriesData'
import { storyToLinkedCategoryItem } from '@/modules/gallery/galleryStoriesData'

const PAGE_SIZE = 8
const TAGGED_TICK_SLOTS = 32

export function GalleryCategoriesPage() {
  const {
    searchQuery,
    filters,
    statsOpen,
    setFilters,
    categoryScope,
    setCategoryScope,
    mediaLibrary,
    stories,
    galleryCategories,
    storyCategories,
    updateCategory,
    linkCategoryItems,
    unlinkCategoryItem,
    deleteCategory,
  } = useOutletContext<AdminOutletContext>()

  const [visibilityFilter, setVisibilityFilter] = useState<'all' | CategoryVisibility>('all')
  const [page, setPage] = useState(1)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const [spotlightIdx, setSpotlightIdx] = useState(0)
  const [distributionScope, setDistributionScope] = useState<'gallery' | 'stories' | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null)

  const activeList = categoryScope === 'gallery' ? galleryCategories : storyCategories
  const activeDistributionScope = distributionScope ?? categoryScope
  const selectedCategory =
    selectedCategoryId !== null
      ? (activeList.find((c) => c.id === selectedCategoryId) ?? null)
      : null

  // Card 1 metrics: Active (Public) Categories ONLY — Golden for Gallery, Blue for Stories
  const activeGalleryCategories = useMemo(
    () => galleryCategories.filter((c) => c.visibility !== 'private'),
    [galleryCategories],
  )
  const activeStoryCategories = useMemo(
    () => storyCategories.filter((c) => c.visibility !== 'private'),
    [storyCategories],
  )
  const activeGalleryCount = activeGalleryCategories.length
  const activeStoryCount = activeStoryCategories.length
  const totalActiveCategories = activeGalleryCount + activeStoryCount

  // Card 2 metrics: Unique Tagged vs Untagged Uploaded Media Percentage
  const totalTaggedMedia = useMemo(() => {
    const uniqueIds = new Set<string>()
    for (const cat of galleryCategories) {
      for (const item of resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)) {
        uniqueIds.add(item.id)
      }
    }
    return uniqueIds.size
  }, [galleryCategories, mediaLibrary])
  const totalMediaPool = Math.max(mediaLibrary.length || UPLOADED_GALLERY_MEDIA.length, totalTaggedMedia)
  const taggedPercent = totalMediaPool > 0 ? Math.round((totalTaggedMedia / totalMediaPool) * 100) : 0
  const untaggedCount = Math.max(0, totalMediaPool - totalTaggedMedia)
  const untaggedPercent = 100 - taggedPercent
  const filledTaggedTicks = Math.round((taggedPercent / 100) * TAGGED_TICK_SLOTS)

  const safeSpotlightIdx =
    galleryCategories.length > 0 ? spotlightIdx % galleryCategories.length : 0
  const spotlightCategory = galleryCategories[safeSpotlightIdx]
  const spotlightShare =
    spotlightCategory && totalMediaPool > 0
      ? Math.round((spotlightCategory.itemCount / totalMediaPool) * 100)
      : 0

  // Card 3 metrics: Category Distribution Donut for BOTH Gallery and Stories
  const donutMetrics = useMemo(() => {
    const sourceList =
      activeDistributionScope === 'gallery' ? galleryCategories : storyCategories
    const sorted = [...sourceList].sort((a, b) => b.itemCount - a.itemCount)

    const topFour = sorted.slice(0, 4)
    const restCount = sorted.slice(4).reduce((sum, c) => sum + c.itemCount, 0)
    const entries = [
      ...topFour.map((c) => ({
        id: c.id,
        label: c.name,
        count: c.itemCount,
        color: c.color,
      })),
      ...(restCount > 0
        ? [{ id: 'other', label: 'Other', count: restCount, color: '#94a3b8' }]
        : []),
    ]

    const total = entries.reduce((sum, item) => sum + item.count, 0)
    const radius = 38
    const circumference = 2 * Math.PI * radius
    const nonZeroCount = entries.filter((e) => e.count > 0).length
    const gap = nonZeroCount > 1 ? 4 : 0
    let offset = 0

    const segments = entries.map((item) => {
      const ratio = total > 0 ? item.count / total : 0
      const rawLength = ratio * circumference
      const dashLength = item.count > 0 ? Math.max(2, rawLength - gap) : 0
      const seg = {
        ...item,
        pct: Math.round(ratio * 100),
        dashArray: `${dashLength.toFixed(2)} ${(circumference - dashLength).toFixed(2)}`,
        dashOffset: (-offset).toFixed(2),
      }
      offset += rawLength
      return seg
    })

    return { segments, total, radius }
  }, [activeDistributionScope, galleryCategories, storyCategories])

  const totalScopeItems = useMemo(
    () => activeList.reduce((sum, cat) => sum + cat.itemCount, 0),
    [activeList],
  )

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = activeList.filter((cat) => {
      if (q && !`${cat.name} ${cat.slug}`.toLowerCase().includes(q)) return false
      if (visibilityFilter === 'public' && cat.visibility === 'private') return false
      if (visibilityFilter === 'private' && cat.visibility !== 'private') return false
      if (filters.status === 'public' && cat.visibility === 'private') return false
      if (filters.status === 'private' && cat.visibility !== 'private') return false
      if (filters.year !== 'all' && !cat.createdAt.startsWith(filters.year)) return false
      return true
    })

    return [...filtered].sort((a, b) => {
      if (filters.sortBy === 'title') return a.name.localeCompare(b.name)
      if (filters.sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt)
      return b.createdAt.localeCompare(a.createdAt)
    })
  }, [activeList, filters.sortBy, filters.status, filters.year, searchQuery, visibilityFilter])

  const totalPages = Math.max(1, Math.ceil(visibleCategories.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedCategories = visibleCategories.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  function handleCycleSort() {
    const order = ['newest', 'title', 'oldest'] as const
    const nextIdx = (order.indexOf(filters.sortBy) + 1) % order.length
    setFilters({ ...filters, sortBy: order[nextIdx] })
  }

  function handleCopySlug(cat: CategoryRecord) {
    const slugText = `/${cat.slug}`
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(slugText).catch(() => undefined)
    }
    setCopiedId(cat.id)
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === cat.id ? null : prev))
    }, 1400)
  }

  function startEditing(cat: CategoryRecord) {
    setEditingId(cat.id)
    setEditName(cat.name)
    setEditColor(cat.color)
  }

  function saveEditing(catId: string) {
    const trimmed = editName.trim()
    if (!trimmed) return
    updateCategory(categoryScope, catId, { name: trimmed, color: editColor })
    setEditingId(null)
  }

  function stepSpotlight(direction: -1 | 1) {
    if (galleryCategories.length <= 1) return
    setSpotlightIdx((prev) => (prev + direction + galleryCategories.length) % galleryCategories.length)
  }

  const sortLabel =
    filters.sortBy === 'title' ? 'Name A–Z' : filters.sortBy === 'oldest' ? 'Oldest' : 'Newest'

  return (
    <div className="bs-page-enter space-y-6">
      {/* Compact Breadcrumb with Red Exclamation Info Overlay */}
      <PageHeaderBreadcrumb
        moduleLabel="Gallery module"
        pageLabel="Categories"
        infoTitle="Categories"
        infoSummary="Organize gallery media and impact stories for the public site."
        capabilities={[
          'Use + Add Category to create a new Gallery or Story category.',
          'Click any row to link existing media or stories and edit settings.',
          'Click Public / Private to toggle visibility on the public site.',
        ]}
      />

      {/* Redesigned 3-Card Visual Stat Strip (Hidden by default; toggled via Show Stats) */}
      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Active (Public) Categories — Golden bars for Gallery + Blue bars for Stories */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                  Active Categories
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
              </div>
              <span className="rounded-full bg-[#eaf7f0] px-2.5 py-0.5 text-[12px] font-semibold text-[#0e6b40]">
                Public
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {totalActiveCategories}
              </span>
              <span className="text-[15px] font-medium text-[#94a3b8]">Categories</span>
            </div>

            {/* Evenly Distributed Bars: Golden for Active Gallery, Royal Blue for Active Stories */}
            <div
              aria-label={`${activeGalleryCount} active gallery categories and ${activeStoryCount} active story categories`}
              className="mt-4 flex items-center gap-1.5"
            >
              {totalActiveCategories === 0 ? (
                <span className="h-8 w-full rounded-[6px] bg-[#e6e9ef]" />
              ) : (
                <>
                  {activeGalleryCategories.map((cat) => (
                    <span
                      key={`active-gallery-${cat.id}`}
                      title={`Gallery · ${cat.name}`}
                      className="h-8 flex-1 rounded-[6px] bg-gradient-to-b from-[#f9a21a] to-[#e58d0b] transition-all duration-300"
                    />
                  ))}
                  {activeStoryCategories.map((cat) => (
                    <span
                      key={`active-story-${cat.id}`}
                      title={`Story · ${cat.name}`}
                      className="h-8 flex-1 rounded-[6px] bg-gradient-to-b from-[#3254a0] to-[#28458b] transition-all duration-300"
                    />
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-[#64748b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f08a18]" />
              <span>{activeGalleryCount} gallery</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#28458b]" />
              <span>{activeStoryCount} stories</span>
            </span>
          </div>
        </div>

        {/* Card 2: Categorized vs Uncategorized Media Coverage (Segmented Tick-Bar + Spotlight Cycler) */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Media Categorized
              </span>
              <span className="rounded-lg border border-[#e2e8f0] bg-[#fafbfd] px-2.5 py-0.5 text-[12px] font-semibold text-[#475569]">
                {totalTaggedMedia} / {totalMediaPool} files
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {taggedPercent}%
              </span>
              <span className="text-[13.5px] font-semibold text-[#0e6b40]">
                categorized
              </span>
              <span className="text-[13.5px] font-medium text-[#94a3b8]">
                · {untaggedPercent}% uncategorized ({untaggedCount})
              </span>
            </div>

            {/* Fine Segmented Tick-Bar Meter */}
            <div
              aria-label={`${taggedPercent}% of media categorized, ${untaggedPercent}% uncategorized`}
              className="mt-4 flex items-center gap-[3px]"
            >
              {Array.from({ length: TAGGED_TICK_SLOTS }, (_, idx) => {
                const isTagged = idx < filledTaggedTicks
                return (
                  <span
                    key={`media-tick-${idx}`}
                    className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${
                      isTagged ? 'bg-[#28458b]' : 'bg-[#e8ecf2]'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          {/* Interactive Mini Category Breakdown Footer (< >) */}
          <div className="mt-4 flex items-center justify-between gap-2 text-[13px]">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-semibold text-[#17243a]">
                {spotlightCategory ? spotlightCategory.name : 'No categories'}
              </span>
              {galleryCategories.length > 1 && (
                <div className="inline-flex shrink-0 items-center overflow-hidden rounded-md border border-[#e2e8f0] bg-white">
                  <button
                    type="button"
                    onClick={() => stepSpotlight(-1)}
                    aria-label="Previous gallery category stat"
                    className="bs-tactile inline-flex h-6 w-6 items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSpotlight(1)}
                    aria-label="Next gallery category stat"
                    className="bs-tactile inline-flex h-6 w-6 items-center justify-center border-l border-[#e2e8f0] text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {spotlightCategory && (
              <span className="shrink-0 font-medium text-[#64748b]">
                {spotlightCategory.itemCount}{' '}
                {spotlightCategory.itemCount === 1 ? 'item' : 'items'} ·{' '}
                <strong className="font-bold text-[#0e6b40]">{spotlightShare}%</strong>
              </span>
            )}
          </div>
        </div>

        {/* Card 3: Category Distribution Donut — Supports BOTH Gallery & Stories */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-[15px] font-semibold text-[#17243a]">
              Category Distribution
            </span>
            <div
              role="group"
              aria-label="Category distribution scope"
              className="inline-flex items-center rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-0.5 text-[12px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setDistributionScope('gallery')}
                className={`bs-tactile rounded-md px-2 py-0.5 ${
                  activeDistributionScope === 'gallery'
                    ? 'bg-[#28458b] text-white'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Gallery
              </button>
              <button
                type="button"
                onClick={() => setDistributionScope('stories')}
                className={`bs-tactile rounded-md px-2 py-0.5 ${
                  activeDistributionScope === 'stories'
                    ? 'bg-[#28458b] text-white'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Stories
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-5">
            {/* Clean SVG Ring Donut */}
            <div className="relative h-[104px] w-[104px] shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={donutMetrics.radius}
                  fill="none"
                  stroke="#eef1f6"
                  strokeWidth="12"
                />
                {donutMetrics.segments.map((seg) =>
                  seg.count > 0 ? (
                    <circle
                      key={seg.id}
                      cx="50"
                      cy="50"
                      r={donutMetrics.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="12"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-300"
                    />
                  ) : null,
                )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-[18px] leading-none font-extrabold text-[#17243a]">
                  {donutMetrics.total}
                </span>
                <span className="mt-0.5 text-[10.5px] font-semibold text-[#94a3b8]">
                  {activeDistributionScope === 'gallery' ? 'media' : 'stories'}
                </span>
              </div>
            </div>

            {/* Segment Legend */}
            <div className="min-w-0 flex-1 space-y-1.5">
              {donutMetrics.segments.map((seg) => (
                <div
                  key={seg.id}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate font-medium text-[#475569]">{seg.label}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-[#17243a]">
                    {seg.count}{' '}
                    <span className="font-medium text-[#94a3b8]">· {seg.pct}%</span>
                  </span>
                </div>
              ))}
              {donutMetrics.segments.length === 0 && (
                <p className="text-[13px] text-[#94a3b8]">No categories yet.</p>
              )}
            </div>
          </div>
        </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Segmented Scope Tabs + Inline Visibility & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Category scope"
          className="inline-flex items-center gap-1 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categoryScope === 'gallery'}
            onClick={() => {
              setCategoryScope('gallery')
              setDistributionScope(null)
              setPage(1)
              setEditingId(null)
            }}
            className={`bs-tactile inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[14px] font-semibold ${
              categoryScope === 'gallery'
                ? 'bg-white text-[#17243a] shadow-xs'
                : 'text-[#64748b] hover:text-[#17243a]'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>Gallery</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                categoryScope === 'gallery'
                  ? 'bg-[#eff4fb] text-[#28458b]'
                  : 'bg-[#e8edf5] text-[#64748b]'
              }`}
            >
              {galleryCategories.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={categoryScope === 'stories'}
            onClick={() => {
              setCategoryScope('stories')
              setDistributionScope(null)
              setPage(1)
              setEditingId(null)
            }}
            className={`bs-tactile inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[14px] font-semibold ${
              categoryScope === 'stories'
                ? 'bg-white text-[#17243a] shadow-xs'
                : 'text-[#64748b] hover:text-[#17243a]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Stories</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                categoryScope === 'stories'
                  ? 'bg-[#eff4fb] text-[#28458b]'
                  : 'bg-[#e8edf5] text-[#64748b]'
              }`}
            >
              {storyCategories.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Visibility Filter */}
          <div className="inline-flex items-center rounded-lg border border-[#e5e7eb] bg-white p-0.5 text-[13px] font-semibold">
            {(['all', 'public', 'private'] as const).map((vis) => (
              <button
                key={vis}
                type="button"
                onClick={() => {
                  setVisibilityFilter(vis)
                  setPage(1)
                }}
                className={`bs-tactile rounded-md px-2.5 py-1 capitalize ${
                  visibilityFilter === vis
                    ? 'bg-[#f1f5fb] text-[#28458b]'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                {vis}
              </button>
            ))}
          </div>

          {/* Sort Pill */}
          <button
            type="button"
            onClick={handleCycleSort}
            title="Cycle sort order"
            className="bs-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#eff4fb] px-3 py-1.5 text-[13px] font-semibold text-[#28458b] hover:bg-[#e2ecfb]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{sortLabel}</span>
          </button>
        </div>
      </div>

      {/* Structured Taxonomy Data Table Card */}
      <div className="overflow-hidden rounded-[20px] border border-[#e5e7eb] bg-white shadow-[0_12px_36px_-24px_rgba(23,36,58,0.2)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#eff1f5] bg-[#fafbfd]">
                <th className="w-[42%] px-5 py-3.5 font-heading text-[12px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                  Category
                </th>
                <th className="px-4 py-3.5 font-heading text-[12px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                  {categoryScope === 'gallery' ? 'Media' : 'Stories'}
                </th>
                <th className="px-4 py-3.5 font-heading text-[12px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                  Visibility
                </th>
                <th className="px-4 py-3.5 font-heading text-[12px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                  Last updated
                </th>
                <th className="px-5 py-3.5 text-right font-heading text-[12px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f1f3f6]">
              {pagedCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center text-[14.5px] text-[#64748b]">
                    No categories match the current filter. Click <strong>+ Add Category</strong> in
                    the top bar to create one.
                  </td>
                </tr>
              ) : (
                pagedCategories.map((cat) => {
                  const isEditing = editingId === cat.id
                  const isCopied = copiedId === cat.id

                  return (
                    <tr
                      key={cat.id}
                      onClick={() => {
                        if (!isEditing) setSelectedCategoryId(cat.id)
                      }}
                      className="group cursor-pointer transition-colors duration-150 hover:bg-[#f8fafc]"
                    >
                      {/* Category Column */}
                      <td className="px-5 py-3.5">
                        {isEditing ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-wrap items-center gap-2.5"
                          >
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEditing(cat.id)
                                if (e.key === 'Escape') setEditingId(null)
                              }}
                              className="h-9 min-w-[170px] flex-1 rounded-full border border-[#28458b] bg-white px-3.5 text-[14px] font-semibold text-[#17243a] outline-none ring-2 ring-[#28458b]/12"
                            />
                            <div className="flex items-center gap-1.5">
                              {CATEGORY_ACCENT_PALETTE.map((swatch) => (
                                <button
                                  key={swatch.hex}
                                  type="button"
                                  onClick={() => setEditColor(swatch.hex)}
                                  aria-label={`Change color to ${swatch.label}`}
                                  className={`h-5.5 w-5.5 rounded-full transition-transform ${
                                    editColor === swatch.hex
                                      ? 'scale-110 ring-2 ring-[#17243a] ring-offset-1'
                                      : 'opacity-70 hover:opacity-100'
                                  }`}
                                  style={{ backgroundColor: swatch.hex }}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <span
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                              style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                            >
                              <Tag className="h-[17px] w-[17px]" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-heading text-[15px] font-semibold text-[#17243a]">
                                {cat.name}
                              </p>
                              <p className="truncate font-mono text-[12px] text-[#94a3b8]">
                                /{cat.slug}
                              </p>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Media / Stories Count */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#475569]">
                          {categoryScope === 'gallery' ? (
                            <ImageIcon className="h-4 w-4 text-[#94a3b8]" />
                          ) : (
                            <BookOpen className="h-4 w-4 text-[#94a3b8]" />
                          )}
                          <span>
                            {cat.itemCount}{' '}
                            {categoryScope === 'gallery'
                              ? cat.itemCount === 1
                                ? 'item'
                                : 'items'
                              : cat.itemCount === 1
                                ? 'story'
                                : 'stories'}
                          </span>
                        </span>
                      </td>

                      {/* Interactive Visibility Pill */}
                      <td
                        onClick={(e) => e.stopPropagation()}
                        className="px-4 py-3.5 whitespace-nowrap"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateCategory(categoryScope, cat.id, {
                              visibility: cat.visibility === 'private' ? 'public' : 'private',
                            })
                          }
                          title="Toggle visibility"
                          className={`bs-tactile inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12.5px] font-semibold ${
                            cat.visibility !== 'private'
                              ? 'bg-[#eaf7f0] text-[#0e6b40] hover:bg-[#daf2e4]'
                              : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              cat.visibility !== 'private' ? 'bg-[#0e6b40]' : 'bg-[#94a3b8]'
                            }`}
                          />
                          <span>{cat.visibility !== 'private' ? 'Public' : 'Private'}</span>
                        </button>
                      </td>

                      {/* Last Updated */}
                      <td className="px-4 py-3.5 text-[13.5px] whitespace-nowrap text-[#64748b]">
                        {cat.updatedLabel}
                      </td>

                      {/* Row Actions */}
                      <td
                        onClick={(e) => e.stopPropagation()}
                        className="px-5 py-3.5 text-right whitespace-nowrap"
                      >
                        {isEditing ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEditing(cat.id)}
                              aria-label="Save changes"
                              title="Save"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0e6b40] text-white hover:bg-[#0b5633]"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel editing"
                              title="Cancel"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => startEditing(cat)}
                              aria-label={`Edit ${cat.name}`}
                              title="Edit"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b]/40 hover:bg-[#eff4fb] hover:text-[#28458b]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopySlug(cat)}
                              aria-label={`Copy slug /${cat.slug}`}
                              title={isCopied ? 'Copied!' : 'Copy slug'}
                              className={`bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-white ${
                                isCopied
                                  ? 'border-[#0e6b40] bg-[#eaf7f0] text-[#0e6b40]'
                                  : 'border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1] hover:bg-[#f8fafc] hover:text-[#17243a]'
                              }`}
                            >
                              {isCopied ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(cat)}
                              aria-label={`Delete ${cat.name}`}
                              title="Delete"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#dc2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Table Footer Bar with Summary & Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eff1f5] bg-[#fafbfd] px-5 py-3">
          <span className="text-[13px] font-medium text-[#64748b]">
            {visibleCategories.length}{' '}
            {visibleCategories.length === 1 ? 'category' : 'categories'} · {totalScopeItems}{' '}
            {categoryScope === 'gallery'
              ? totalScopeItems === 1
                ? 'media item total'
                : 'media items total'
              : totalScopeItems === 1
                ? 'story total'
                : 'stories total'}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setPage(pageNum)}
                className={`bs-tactile inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-bold ${
                  pageNum === safePage
                    ? 'bg-[#28458b] text-white'
                    : 'border border-[#e2e8f0] bg-white text-[#475569] hover:bg-[#f1f5f9]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Shared Split-Tab Category Detail & Settings Overlay */}
      <CategoryDetailOverlay
        category={selectedCategory}
        scope={categoryScope}
        allScopeCategories={activeList}
        liveMediaLibrary={mediaLibrary}
        liveStoryCatalog={stories.map(storyToLinkedCategoryItem)}
        onClose={() => setSelectedCategoryId(null)}
        onUpdate={updateCategory}
        onLinkItems={linkCategoryItems}
        onUnlinkItem={unlinkCategoryItem}
        onDelete={deleteCategory}
      />
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        variant="danger"
        icon={Trash2}
        title="Delete category?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from ${categoryScope === 'gallery' ? 'Gallery Categories' : 'Story Categories'}? Linked items will remain in the library as uncategorized.`
            : undefined
        }
        confirmLabel="Delete category"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (!deleteTarget) return
          deleteCategory(categoryScope, deleteTarget.id)
          setDeleteTarget(null)
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}

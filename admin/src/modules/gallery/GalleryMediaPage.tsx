import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  Building2,
  Check,
  CheckSquare,
  CloudUpload,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  MapPin,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { ConfirmationModal, SelectDropdown, ShimmerImage } from '@brightstart/ui'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { MediaDetailOverlay } from '@/modules/gallery/MediaDetailOverlay'
import {
  formatFileSize,
  getMediaSizeBytes,
  resolveCategoryLinkedItems,
  splitStorageDisplay,
  type CategoryRecord,
  type LinkedCategoryItem,
} from '@/modules/gallery/galleryCategoriesData'

type MediaTypeFilter = 'all' | 'image' | 'video' | 'archived'

const TICK_SLOTS = 32
const MAX_MEDIA_STROKES = 28

export function GalleryMediaPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    searchQuery,
    filters,
    statsOpen,
    mediaLibrary,
    archivedMedia,
    updateMediaItem,
    batchUpdateMediaVisibility,
    archiveMediaItems,
    restoreMediaItems,
    deleteMediaItems,
    galleryCategories,
    linkCategoryItems,
  } = useOutletContext<AdminOutletContext>()

  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaTypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null)

  // Bulk selection & two-step archive / permanent delete state
  const [bulkMode, setBulkMode] = useState(false)
  const [bulkIds, setBulkIds] = useState<string[]>([])
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState<string>('')
  const [bulkArchiveConfirmOpen, setBulkArchiveConfirmOpen] = useState(false)
  const [permanentDeleteIds, setPermanentDeleteIds] = useState<string[] | null>(null)
  const [mutatingMedia, setMutatingMedia] = useState(false)
  const uploadedFromNav = (location.state as { uploadedCount?: number } | null)?.uploadedCount
  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    uploadedFromNav
      ? `Uploaded ${uploadedFromNav} ${uploadedFromNav === 1 ? 'media file' : 'media files'} to the Media Library.`
      : null,
  )

  useEffect(() => {
    if (!uploadedFromNav) return
    navigate(location.pathname, { replace: true, state: null })
    const timer = window.setTimeout(() => {
      setToastMessage(null)
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [location.pathname, navigate, uploadedFromNav])

  // Map each media ID -> list of all assigned Gallery Category records
  const mediaCategoriesMap = useMemo(() => {
    const map = new Map<string, CategoryRecord[]>()
    for (const cat of galleryCategories) {
      for (const item of resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)) {
        const list = map.get(item.id) ?? []
        list.push(cat)
        map.set(item.id, list)
      }
    }
    return map
  }, [galleryCategories, mediaLibrary])

  // Map each media ID -> designated primary (or first) Gallery Category record
  const mediaCategoryMap = useMemo(() => {
    const map = new Map<string, CategoryRecord>()
    for (const [id, cats] of mediaCategoriesMap.entries()) {
      const item = mediaLibrary.find((m) => m.id === id)
      const primary = cats.find((c) => c.id === item?.primaryCategoryId) ?? cats[0]
      if (primary) map.set(id, primary)
    }
    return map
  }, [mediaCategoriesMap, mediaLibrary])

  // Stats
  const totalCount = mediaLibrary.length
  const photoCount = useMemo(
    () => mediaLibrary.filter((m) => m.mediaType !== 'video').length,
    [mediaLibrary],
  )
  const videoCount = totalCount - photoCount
  const publicCount = useMemo(
    () => mediaLibrary.filter((m) => m.visibility !== 'private').length,
    [mediaLibrary],
  )
  const privateCount = totalCount - publicCount
  const publicPercent = totalCount > 0 ? Math.round((publicCount / totalCount) * 100) : 0
  const publicTicks = Math.round((publicPercent / 100) * TICK_SLOTS)

  const categorizedCount = useMemo(
    () => mediaLibrary.filter((m) => mediaCategoryMap.has(m.id)).length,
    [mediaCategoryMap, mediaLibrary],
  )
  const untaggedCount = totalCount - categorizedCount
  const categorizedPercent = totalCount > 0 ? Math.round((categorizedCount / totalCount) * 100) : 0
  const categorizedTicks = Math.round((categorizedPercent / 100) * TICK_SLOTS)

  // Live Total Uploaded Data Size (Photos vs Videos + Archived footprint in R2)
  const storageStats = useMemo(() => {
    let photoBytes = 0
    let videoBytes = 0
    let archivedBytes = 0
    for (const item of mediaLibrary) {
      const size = getMediaSizeBytes(item)
      if (item.mediaType === 'video') videoBytes += size
      else photoBytes += size
    }
    for (const item of archivedMedia) {
      archivedBytes += getMediaSizeBytes(item)
    }
    const totalBytes = photoBytes + videoBytes
    const photoRatio = totalBytes > 0 ? photoBytes / totalBytes : 0
    const photoTicks =
      totalBytes > 0
        ? Math.max(photoBytes > 0 ? 1 : 0, Math.min(TICK_SLOTS - (videoBytes > 0 ? 1 : 0), Math.round(photoRatio * TICK_SLOTS)))
        : 0
    return {
      photoBytes,
      videoBytes,
      archivedBytes,
      totalBytes,
      display: splitStorageDisplay(totalBytes),
      photoTicks,
      photoPercent: totalBytes > 0 ? Math.round(photoRatio * 100) : 0,
    }
  }, [archivedMedia, mediaLibrary])

  // Discrete strokes for Card 1 (1-to-1 up to 28 files; proportional cap beyond 28)
  const mediaStrokeCounts = useMemo(() => {
    if (totalCount === 0) return { blue: 0, orange: 0 }
    if (totalCount <= MAX_MEDIA_STROKES) {
      return { blue: photoCount, orange: videoCount }
    }
    const rawBlue = Math.round((photoCount / totalCount) * MAX_MEDIA_STROKES)
    const blue = Math.max(photoCount > 0 ? 1 : 0, Math.min(MAX_MEDIA_STROKES - (videoCount > 0 ? 1 : 0), rawBlue))
    return { blue, orange: MAX_MEDIA_STROKES - blue }
  }, [photoCount, totalCount, videoCount])

  const isArchivedTab = mediaTypeFilter === 'archived'

  // Filtered & sorted media list
  const visibleMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const sourceList: LinkedCategoryItem[] = isArchivedTab ? archivedMedia : mediaLibrary
    const filtered = sourceList.filter((item) => {
      const isPrivate = item.visibility === 'private'

      if (!isArchivedTab) {
        if (mediaTypeFilter === 'image' && item.mediaType === 'video') return false
        if (mediaTypeFilter === 'video' && item.mediaType !== 'video') return false
      }

      const assignedCats = mediaCategoriesMap.get(item.id) ?? []
      const assignedCat = mediaCategoryMap.get(item.id)

      if (!isArchivedTab) {
        if (categoryFilter === 'untagged' && assignedCats.length > 0) return false
        if (categoryFilter !== 'all' && categoryFilter !== 'untagged') {
          if (!assignedCats.some((c) => c.id === categoryFilter)) return false
        }
        if (filters.status === 'public' && isPrivate) return false
        if (filters.status === 'private' && !isPrivate) return false
      }

      if (filters.year !== 'all' && !item.date.startsWith(filters.year)) return false

      if (filters.date) {
        if (!item.date) return false
        if (filters.dateMode === 'on' && item.date !== filters.date) return false
        if (filters.dateMode === 'before' && item.date > filters.date) return false
        if (filters.dateMode === 'after' && item.date < filters.date) return false
      }

      if (!q) return true
      return `${item.title} ${item.schoolName ?? ''} ${item.districtShort} ${assignedCat?.name ?? ''} ${item.summary}`
        .toLowerCase()
        .includes(q)
    })

    return [...filtered].sort((a, b) => {
      if (filters.sortBy === 'title') return a.title.localeCompare(b.title)
      if (isArchivedTab) {
        return (b.archivedAt ?? b.date ?? '').localeCompare(a.archivedAt ?? a.date ?? '')
      }
      if (!a.date && !b.date) return 0
      if (!a.date) return 1
      if (!b.date) return -1
      if (filters.sortBy === 'oldest') return a.date.localeCompare(b.date)
      return b.date.localeCompare(a.date)
    })
  }, [
    archivedMedia,
    categoryFilter,
    filters.date,
    filters.dateMode,
    filters.sortBy,
    filters.status,
    filters.year,
    isArchivedTab,
    mediaCategoriesMap,
    mediaCategoryMap,
    mediaLibrary,
    mediaTypeFilter,
    searchQuery,
  ])

  const selectedMediaItem =
    selectedMediaId !== null
      ? (mediaLibrary.find((item) => item.id === selectedMediaId) ??
        archivedMedia.find((item) => item.id === selectedMediaId) ??
        null)
      : null

  const permanentDeleteTargets = useMemo(() => {
    if (!permanentDeleteIds || permanentDeleteIds.length === 0) return []
    const set = new Set(permanentDeleteIds)
    return archivedMedia.filter((m) => set.has(m.id))
  }, [archivedMedia, permanentDeleteIds])

  const permanentDeleteBytes = useMemo(
    () => permanentDeleteTargets.reduce((sum, item) => sum + getMediaSizeBytes(item), 0),
    [permanentDeleteTargets],
  )

  function showToast(msg: string) {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 3000)
  }

  function toggleBulkSelect(id: string) {
    setBulkIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function exitBulkMode() {
    setBulkMode(false)
    setBulkIds([])
    setBulkCategoryTarget('')
  }

  function handleBulkAssignCategory(categoryId: string) {
    if (!categoryId || bulkIds.length === 0) return
    const cat = galleryCategories.find((c) => c.id === categoryId)
    linkCategoryItems('gallery', categoryId, bulkIds)
    showToast(
      `Assigned ${bulkIds.length} ${bulkIds.length === 1 ? 'item' : 'items'} to ${cat?.name ?? 'category'}.`,
    )
    exitBulkMode()
  }

  function handleBulkVisibility(visibility: 'public' | 'private') {
    if (bulkIds.length === 0) return
    batchUpdateMediaVisibility(bulkIds, visibility)
    showToast(
      `Marked ${bulkIds.length} ${bulkIds.length === 1 ? 'item' : 'items'} as ${visibility}.`,
    )
    exitBulkMode()
  }

  async function handleBulkArchive() {
    if (bulkIds.length === 0) return
    const count = bulkIds.length
    setMutatingMedia(true)
    try {
      await archiveMediaItems(bulkIds)
      setBulkArchiveConfirmOpen(false)
      showToast(`Moved ${count} ${count === 1 ? 'media item' : 'media items'} to Archived.`)
      exitBulkMode()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to archive selected media.')
    } finally {
      setMutatingMedia(false)
    }
  }

  async function handleRestoreIds(ids: string[]) {
    if (ids.length === 0) return
    setMutatingMedia(true)
    try {
      await restoreMediaItems(ids)
      showToast(
        `Restored ${ids.length} ${ids.length === 1 ? 'media item' : 'media items'} to Media Library.`,
      )
      if (bulkMode) exitBulkMode()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to restore selected media.')
    } finally {
      setMutatingMedia(false)
    }
  }

  async function handleConfirmPermanentDelete() {
    if (!permanentDeleteIds || permanentDeleteIds.length === 0) return
    const count = permanentDeleteIds.length
    setMutatingMedia(true)
    try {
      await deleteMediaItems(permanentDeleteIds)
      setPermanentDeleteIds(null)
      showToast(
        `Permanently deleted ${count} ${count === 1 ? 'media item' : 'media items'} from database and R2 storage.`,
      )
      if (bulkMode) exitBulkMode()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete selected media.')
    } finally {
      setMutatingMedia(false)
    }
  }

  return (
    <div className="bs-page-enter space-y-6">
      {/* Compact Breadcrumb with Red Exclamation Notice */}
      <PageHeaderBreadcrumb
        moduleLabel="Gallery module"
        pageLabel="Media Library"
        infoTitle="Media Library"
        infoSummary="Upload and manage photos & videos shown in the public gallery."
        capabilities={[
          'Use + Upload Media to add single or batch files.',
          'Click any card to preview, edit details, or switch Public / Private.',
          'Archiving hides items safely; permanently delete from Archived to free R2 storage.',
        ]}
      />

      {toastMessage && (
        <div className="bs-surface-enter flex items-center justify-between gap-3 rounded-2xl border border-[#cbead8] bg-[#f2fbf6] px-4 py-3 text-[13.5px] font-semibold text-[#0e6b40]">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{toastMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="rounded-full p-1 hover:bg-[#0e6b40]/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Card Compact Visual Stat Strip (Hidden by default; toggled via Show Stats) */}
      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Media — Individual Blue Strokes (Photos) + Orange Strokes (Videos) */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Total Media
              </span>
              <span className="rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[12px] font-semibold text-[#28458b]">
                Library
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {totalCount}
              </span>
              <span className="text-[15px] font-medium text-[#94a3b8]">
                {totalCount === 1 ? 'File' : 'Files'}
              </span>
            </div>

            {/* Individual Evenly Distributed Strokes: Blue for Photos, Orange for Videos */}
            <div
              aria-label={`${photoCount} photos and ${videoCount} videos`}
              className="mt-4 flex items-center gap-1.5"
            >
              {totalCount === 0 ? (
                <span className="h-8 w-full rounded-[6px] bg-[#e6e9ef]" />
              ) : (
                <>
                  {Array.from({ length: mediaStrokeCounts.blue }, (_, idx) => (
                    <span
                      key={`photo-stroke-${idx}`}
                      title={`Photo ${idx + 1}`}
                      className="h-8 flex-1 rounded-[6px] bg-gradient-to-b from-[#3254a0] to-[#28458b] transition-all duration-300"
                    />
                  ))}
                  {Array.from({ length: mediaStrokeCounts.orange }, (_, idx) => (
                    <span
                      key={`video-stroke-${idx}`}
                      title={`Video ${idx + 1}`}
                      className="h-8 flex-1 rounded-[6px] bg-gradient-to-b from-[#f9a21a] to-[#e58d0b] transition-all duration-300"
                    />
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-[#64748b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#28458b]" />
              <span>{photoCount} photos</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f08a18]" />
              <span>{videoCount} videos</span>
            </span>
          </div>
        </div>

        {/* Card 2: Total Uploaded Data Size (Photos vs Videos Storage Breakdown) */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Storage Used
              </span>
              <span className="rounded-lg border border-[#e2e8f0] bg-[#fafbfd] px-2.5 py-0.5 text-[12px] font-semibold text-[#475569]">
                {totalCount} {totalCount === 1 ? 'upload' : 'uploads'}
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {storageStats.display.value}
              </span>
              <span className="text-[15px] font-semibold text-[#94a3b8]">
                {storageStats.display.unit}
              </span>
            </div>

            {/* Proportional 32-Tick Storage Split: Blue = Photos, Orange = Videos */}
            <div
              aria-label={`${formatFileSize(storageStats.photoBytes)} photos and ${formatFileSize(storageStats.videoBytes)} videos`}
              className="mt-4 flex items-center gap-[3px]"
            >
              {Array.from({ length: TICK_SLOTS }, (_, idx) => {
                const colorClass =
                  storageStats.totalBytes === 0
                    ? 'bg-[#e8ecf2]'
                    : idx < storageStats.photoTicks
                      ? 'bg-[#28458b]'
                      : 'bg-[#f08a18]'
                return (
                  <span
                    key={`storage-tick-${idx}`}
                    className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${colorClass}`}
                  />
                )
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-[#64748b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#28458b]" />
              <span>{formatFileSize(storageStats.photoBytes)} photos</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f08a18]" />
              <span>{formatFileSize(storageStats.videoBytes)} videos</span>
            </span>
            {storageStats.archivedBytes > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[#b45309]">
                <Archive className="h-3 w-3" />
                <span>{formatFileSize(storageStats.archivedBytes)} in Archive</span>
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Public vs Private Visibility */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Visibility
              </span>
              <span className="rounded-lg border border-[#e2e8f0] bg-[#fafbfd] px-2.5 py-0.5 text-[12px] font-semibold text-[#475569]">
                {publicCount} / {totalCount} public
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {publicPercent}%
              </span>
              <span className="text-[13.5px] font-semibold text-[#0e6b40]">public</span>
              <span className="text-[13px] font-medium text-[#94a3b8]">
                · {privateCount} private
              </span>
            </div>

            <div className="mt-4 flex items-center gap-[3px]">
              {Array.from({ length: TICK_SLOTS }, (_, idx) => (
                <span
                  key={`pub-tick-${idx}`}
                  className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${
                    idx < publicTicks ? 'bg-[#0e6b40]' : 'bg-[#e8ecf2]'
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="mt-4 text-[13px] font-medium text-[#64748b]">
            Public items appear immediately in the BrightStart Gallery.
          </p>
        </div>

        {/* Card 3: Categorized vs Uncategorized */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Categorized Media
              </span>
              <button
                type="button"
                onClick={() =>
                  setCategoryFilter((prev) => (prev === 'untagged' ? 'all' : 'untagged'))
                }
                className={`bs-tactile rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  categoryFilter === 'untagged'
                    ? 'bg-[#28458b] text-white'
                    : 'bg-[#f1f5fb] text-[#28458b] hover:bg-[#e2ecfb]'
                }`}
              >
                {categoryFilter === 'untagged'
                  ? 'Showing uncategorized'
                  : `${untaggedCount} uncategorized`}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {categorizedPercent}%
              </span>
              <span className="text-[13.5px] font-semibold text-[#28458b]">categorized</span>
              <span className="text-[13px] font-medium text-[#94a3b8]">
                · {categorizedCount} of {totalCount}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-[3px]">
              {Array.from({ length: TICK_SLOTS }, (_, idx) => (
                <span
                  key={`cat-tick-${idx}`}
                  className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${
                    idx < categorizedTicks ? 'bg-[#28458b]' : 'bg-[#e8ecf2]'
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="mt-4 text-[13px] font-medium text-[#64748b]">
            Synced live with Gallery Categories &amp; public sidebar filters.
          </p>
        </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Scope Tabs + Category Filter + Bulk Select Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Media Type Tabs */}
        <div
          role="tablist"
          aria-label="Filter media by type"
          className="inline-flex items-center gap-1 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1"
        >
          {(
            [
              { key: 'all', label: 'All', count: totalCount, icon: Layers },
              { key: 'image', label: 'Photos', count: photoCount, icon: ImageIcon },
              { key: 'video', label: 'Videos', count: videoCount, icon: Film },
              { key: 'archived', label: 'Archived', count: archivedMedia.length, icon: Archive },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = mediaTypeFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMediaTypeFilter(tab.key)
                  exitBulkMode()
                }}
                className={`bs-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13.5px] font-semibold ${
                  active
                    ? 'bg-white text-[#17243a] shadow-xs'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active
                      ? tab.key === 'archived'
                        ? 'bg-[#fef6e7] text-[#b45309]'
                        : 'bg-[#eff4fb] text-[#28458b]'
                      : tab.key === 'archived' && tab.count > 0
                        ? 'bg-[#fef6e7] text-[#b45309]'
                        : 'bg-[#e8edf5] text-[#64748b]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Right Controls: Category Filter + Bulk Select */}
        <div className="flex flex-wrap items-center gap-2">
          {!isArchivedTab && (
            <div className="w-[195px]">
              <SelectDropdown
                ariaLabel="Filter by gallery category"
                size="sm"
                value={categoryFilter}
                onChange={setCategoryFilter}
                menuMinWidth={220}
                className="h-9.5 bg-white"
                options={[
                  { value: 'all', label: 'All Categories' },
                  { value: 'untagged', label: 'Uncategorized only', hint: String(untaggedCount) },
                  ...galleryCategories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                    hint: String(cat.itemCount),
                    dotColor: cat.color,
                  })),
                ]}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (bulkMode) exitBulkMode()
              else setBulkMode(true)
            }}
            className={`bs-tactile inline-flex h-9.5 items-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-semibold ${
              bulkMode
                ? 'border-[#28458b] bg-[#28458b] text-white'
                : 'border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b] hover:text-[#28458b]'
            }`}
          >
            <CheckSquare className="h-4 w-4" />
            <span>{bulkMode ? 'Done Selecting' : 'Select'}</span>
          </button>
        </div>
      </div>

      {/* Archived Media Storage Notice Banner */}
      {isArchivedTab && archivedMedia.length > 0 && (
        <div className="bs-surface-enter flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#fde2b8] bg-[#fefaf3] px-4 py-3.5">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
              <Archive className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-[13.5px] font-bold text-[#17243a]">
                {archivedMedia.length} archived {archivedMedia.length === 1 ? 'file' : 'files'} ·{' '}
                <span className="text-[#b45309]">
                  {formatFileSize(storageStats.archivedBytes)} still stored in R2
                </span>
              </p>
              <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                Archived media is hidden from the Public Gallery and Categories. Restore an item to
                bring it back, or delete permanently to remove its database record and free R2
                storage.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={mutatingMedia}
            onClick={() => setPermanentDeleteIds(archivedMedia.map((m) => m.id))}
            className="bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#fecaca] bg-white px-3.5 py-1.5 text-[12.5px] font-bold text-[#cc2222] hover:bg-[#cc2222] hover:text-white disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Empty Archive</span>
          </button>
        </div>
      )}

      {/* Bulk Action Strip (Visible in Select Mode) */}
      {bulkMode && (
        <div className="bs-surface-enter flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dbe3f4] bg-[#f4f7fd] px-4 py-3">
          <div className="flex items-center gap-2.5 text-[13.5px]">
            <strong className="font-heading text-[#17243a]">{bulkIds.length} selected</strong>
            <button
              type="button"
              onClick={() => setBulkIds(visibleMedia.map((m) => m.id))}
              className="text-[12.5px] font-semibold text-[#28458b] hover:underline"
            >
              Select all ({visibleMedia.length})
            </button>
            {bulkIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkIds([])}
                className="text-[12.5px] font-semibold text-[#64748b] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          {isArchivedTab ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkIds.length === 0 || mutatingMedia}
                onClick={() => void handleRestoreIds(bulkIds)}
                className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#cbead8] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0e6b40] hover:bg-[#0e6b40] hover:text-white disabled:opacity-40"
              >
                <ArchiveRestore className="h-3.5 w-3.5" />
                <span>Restore</span>
              </button>

              <button
                type="button"
                disabled={bulkIds.length === 0 || mutatingMedia}
                onClick={() => setPermanentDeleteIds(bulkIds)}
                className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#fecaca] bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#cc2222] hover:bg-[#cc2222] hover:text-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Permanently</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-[185px]">
                <SelectDropdown
                  ariaLabel="Assign selected media to category"
                  size="sm"
                  pill
                  disabled={bulkIds.length === 0}
                  value={bulkCategoryTarget}
                  placeholder="Assign to category…"
                  menuMinWidth={210}
                  className="h-8.5 bg-white"
                  onChange={(val) => {
                    setBulkCategoryTarget(val)
                    if (val) handleBulkAssignCategory(val)
                  }}
                  options={galleryCategories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                    dotColor: cat.color,
                  }))}
                />
              </div>

              <button
                type="button"
                disabled={bulkIds.length === 0}
                onClick={() => handleBulkVisibility('public')}
                className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#cbead8] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0e6b40] hover:bg-[#0e6b40] hover:text-white disabled:opacity-40"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Public</span>
              </button>

              <button
                type="button"
                disabled={bulkIds.length === 0}
                onClick={() => handleBulkVisibility('private')}
                className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:bg-[#17243a] hover:text-white disabled:opacity-40"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Private</span>
              </button>

              <button
                type="button"
                disabled={bulkIds.length === 0 || mutatingMedia}
                onClick={() => setBulkArchiveConfirmOpen(true)}
                className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#b45309] hover:bg-[#b45309] hover:text-white disabled:opacity-40"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archive</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* High-Density Responsive Media Grid */}
      {visibleMedia.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#cbd5e1] bg-[#fafbfd] px-6 py-16 text-center">
          <span className="inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            {isArchivedTab ? <Archive className="h-6 w-6" /> : <CloudUpload className="h-6 w-6" />}
          </span>
          <h2 className="mt-4 font-heading text-[18px] font-bold text-[#17243a]">
            {isArchivedTab
              ? archivedMedia.length === 0
                ? 'Archive is empty'
                : 'No archived media matches this filter'
              : mediaLibrary.length === 0
                ? 'No media uploaded yet'
                : 'No media matches this filter'}
          </h2>
          <p className="mt-1.5 max-w-md text-[14px] text-[#64748b]">
            {isArchivedTab
              ? archivedMedia.length === 0
                ? 'Media moved to Archive appears here until you restore it or permanently delete it to free storage.'
                : 'Try clearing your search or date filter.'
              : mediaLibrary.length === 0
                ? 'Upload photos and videos from partner schools, workshops, and community outreach.'
                : 'Try clearing your search or category filter, or upload new photos and videos.'}
          </p>
          {!isArchivedTab && (
            <button
              type="button"
              onClick={() => navigate('/gallery/upload')}
              className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_24px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a]"
            >
              <CloudUpload className="h-4 w-4" />
              <span>Upload Media</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleMedia.map((item) => {
            const assignedCat = mediaCategoryMap.get(item.id)
            const allAssignedCats = mediaCategoriesMap.get(item.id) ?? []
            const isVideo = item.mediaType === 'video'
            const isPublic = item.visibility !== 'private'
            const isBulkSelected = bulkIds.includes(item.id)

            return (
              <article
                key={item.id}
                onClick={() => {
                  if (bulkMode) toggleBulkSelect(item.id)
                  else setSelectedMediaId(item.id)
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (bulkMode) toggleBulkSelect(item.id)
                    else setSelectedMediaId(item.id)
                  }
                }}
                className={`group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-[18px] border bg-white transition-all duration-150 ${
                  isBulkSelected
                    ? 'border-[#28458b] ring-2 ring-[#28458b]/25 shadow-[0_14px_28px_-16px_rgba(40,69,139,0.4)]'
                    : 'border-[#e5e9f0] shadow-[0_8px_22px_-18px_rgba(15,23,42,0.22)] hover:-translate-y-0.5 hover:border-[#28458b]/45 hover:shadow-[0_16px_30px_-18px_rgba(23,36,58,0.28)]'
                }`}
              >
                {/* Preview Thumbnail */}
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#eef2f6]">
                  {isVideo && item.videoUrl ? (
                    <video
                      src={item.videoUrl}
                      muted
                      playsInline
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <ShimmerImage
                      src={item.thumbnail}
                      alt={item.title}
                      toneKey={item.id}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}

                  {isBulkSelected && (
                    <div className="pointer-events-none absolute inset-0 bg-[#28458b]/18" />
                  )}

                  {/* Top-Left Media Type Badge */}
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#0f172a]/78 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                    {isVideo ? (
                      <>
                        <Film className="h-3 w-3" />
                        <span>{item.duration ?? 'Video'}</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="h-3 w-3" />
                        <span>Photo</span>
                      </>
                    )}
                  </span>

                  {/* Top-Right Status Pill or Bulk Select Checkbox */}
                  {bulkMode ? (
                    <span
                      aria-hidden="true"
                      className={`absolute top-2 right-2 inline-flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 shadow-xs transition-all ${
                        isBulkSelected
                          ? 'scale-105 border-white bg-[#28458b] text-white'
                          : 'border-white/90 bg-white/85 text-transparent backdrop-blur-xs'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : isArchivedTab ? (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#fef6e7]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#b45309] shadow-xs backdrop-blur-xs">
                      <Archive className="h-2.5 w-2.5" />
                      <span>Archived</span>
                    </span>
                  ) : (
                    <span
                      className={`absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold shadow-xs backdrop-blur-xs ${
                        isPublic
                          ? 'bg-white/92 text-[#0e6b40]'
                          : 'bg-[#17243a]/80 text-white'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isPublic ? 'bg-[#0e6b40]' : 'bg-[#cbd5e1]'
                        }`}
                      />
                      <span>{isPublic ? 'Public' : 'Private'}</span>
                    </span>
                  )}
                </div>

                {/* Rich Compact Metadata */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3">
                  <div className="min-w-0 space-y-1">
                    {item.hasTitle !== false ? (
                      <h3 className="truncate font-heading text-[13px] leading-snug font-bold text-[#17243a]">
                        {item.title}
                      </h3>
                    ) : (
                      <p className="truncate text-[11.5px] font-medium italic text-[#94a3b8]">
                        Untitled upload
                      </p>
                    )}

                    {item.schoolName && (
                      <p className="flex min-w-0 items-center gap-1 text-[11.5px] font-medium text-[#475569]">
                        <Building2 className="h-3 w-3 shrink-0 text-[#0e6b40]" />
                        <span className="truncate">{item.schoolName}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      {assignedCat ? (
                        <>
                          <span
                            className="inline-flex max-w-full items-center gap-1 truncate rounded-full border px-2 py-0.5 text-[10.5px] font-semibold"
                            style={{
                              borderColor: `${assignedCat.color}38`,
                              backgroundColor: `${assignedCat.color}12`,
                              color: assignedCat.color,
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: assignedCat.color }}
                            />
                            <span className="truncate">{assignedCat.name}</span>
                          </span>
                          {allAssignedCats.length > 1 && (
                            <span
                              title={allAssignedCats.map((c) => c.name).join(', ')}
                              className="inline-flex items-center rounded-full bg-[#f1f5f9] px-1.5 py-0.5 text-[9.5px] font-bold text-[#475569]"
                            >
                              +{allAssignedCats.length - 1}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[10.5px] font-semibold text-[#64748b]">
                          <Tag className="h-2.5 w-2.5" />
                          <span>Uncategorized</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {(item.districtShort || item.date) && (
                    <div className="flex items-center justify-between gap-1 border-t border-[#f1f3f6] pt-2 text-[11px] font-medium text-[#64748b]">
                      {item.districtShort ? (
                        <span className="inline-flex min-w-0 items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-[#94a3b8]" />
                          <span className="truncate">{item.districtShort}</span>
                        </span>
                      ) : (
                        <span />
                      )}
                      {isArchivedTab && item.fileSizeLabel ? (
                        <span className="shrink-0 font-semibold text-[#94a3b8]">
                          {item.fileSizeLabel}
                        </span>
                      ) : (
                        item.date && <span className="shrink-0 text-[#94a3b8]">{item.date}</span>
                      )}
                    </div>
                  )}

                  {isArchivedTab && !bulkMode && (
                    <div className="flex items-center gap-1.5 border-t border-[#f1f3f6] pt-2">
                      <button
                        type="button"
                        disabled={mutatingMedia}
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleRestoreIds([item.id])
                        }}
                        className="bs-tactile inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#ccebd9] bg-[#f2fbf6] px-2.5 py-1 text-[11.5px] font-bold text-[#0e6b40] hover:bg-[#0e6b40] hover:text-white disabled:opacity-50"
                      >
                        <ArchiveRestore className="h-3 w-3" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        disabled={mutatingMedia}
                        onClick={(e) => {
                          e.stopPropagation()
                          setPermanentDeleteIds([item.id])
                        }}
                        aria-label={`Permanently delete ${item.title}`}
                        title="Delete permanently"
                        className="bs-tactile inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#fecaca] bg-white text-[#cc2222] hover:bg-[#cc2222] hover:text-white disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Shared Split-Tab Media Preview & Edit Overlay */}
      <MediaDetailOverlay
        item={selectedMediaItem}
        currentCategory={
          selectedMediaItem ? (mediaCategoryMap.get(selectedMediaItem.id) ?? null) : null
        }
        assignedCategories={
          selectedMediaItem ? (mediaCategoriesMap.get(selectedMediaItem.id) ?? []) : []
        }
        galleryCategories={galleryCategories}
        onClose={() => setSelectedMediaId(null)}
        onSave={(id, patch, nextCategoryId, nextCategoryIds) => {
          updateMediaItem(id, patch, nextCategoryId, nextCategoryIds)
          showToast('Media details updated.')
        }}
        onArchive={(id) => {
          void archiveMediaItems([id])
            .then(() => showToast('Moved media item to Archived.'))
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Unable to archive media item.'),
            )
        }}
        onRestore={(id) => {
          void handleRestoreIds([id])
        }}
        onPermanentDelete={(id) => {
          setPermanentDeleteIds([id])
        }}
      />
      <ConfirmationModal
        open={bulkArchiveConfirmOpen}
        variant="discard"
        icon={Archive}
        title={
          bulkIds.length === 1
            ? 'Move selected media item to Archive?'
            : `Move ${bulkIds.length} media items to Archive?`
        }
        description={
          bulkIds.length === 1
            ? 'The selected item will be hidden from the Public Gallery and Categories while remaining in storage until permanently deleted from the Archived tab.'
            : `These ${bulkIds.length} items will be hidden from the Public Gallery and Categories while remaining in storage until permanently deleted from the Archived tab.`
        }
        confirmLabel={
          mutatingMedia
            ? 'Archiving…'
            : bulkIds.length === 1
              ? 'Move to Archive'
              : `Archive ${bulkIds.length} items`
        }
        cancelLabel="Cancel"
        isConfirming={mutatingMedia}
        onConfirm={handleBulkArchive}
        onClose={() => setBulkArchiveConfirmOpen(false)}
      />
      <ConfirmationModal
        open={Boolean(permanentDeleteIds && permanentDeleteIds.length > 0)}
        variant="danger"
        icon={Trash2}
        title={
          permanentDeleteTargets.length === 1
            ? 'Permanently delete archived media?'
            : `Permanently delete ${permanentDeleteTargets.length} archived files?`
        }
        description={
          permanentDeleteTargets.length === 1
            ? `This permanently deletes "${permanentDeleteTargets[0]?.title ?? 'this item'}"${permanentDeleteBytes > 0 ? ` (${formatFileSize(permanentDeleteBytes)})` : ''} from the database and Cloudflare R2 storage. This cannot be undone.`
            : `This permanently deletes ${permanentDeleteTargets.length} archived files${permanentDeleteBytes > 0 ? ` (freeing ${formatFileSize(permanentDeleteBytes)})` : ''} from the database and Cloudflare R2 storage. This cannot be undone.`
        }
        confirmLabel={
          mutatingMedia
            ? 'Deleting…'
            : permanentDeleteTargets.length === 1
              ? 'Delete permanently'
              : `Delete ${permanentDeleteTargets.length} permanently`
        }
        cancelLabel="Cancel"
        isConfirming={mutatingMedia}
        onConfirm={handleConfirmPermanentDelete}
        onClose={() => setPermanentDeleteIds(null)}
      />
    </div>
  )
}

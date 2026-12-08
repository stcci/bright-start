import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Check, ChevronDown, X } from 'lucide-react'
import { SmartPopover } from '@brightstart/ui'
import { DISTRICTS } from '@/data/brightstart'
import {
  CUSTOM_GALLERY_CATEGORIES,
  DEFAULT_GALLERY_FILTERS,
  GALLERY_ITEMS,
  JOURNEY_STORIES,
  type GalleryCategory,
  type GalleryCustomCategory,
  type GalleryDateMode,
  type GalleryFilterState,
  type JourneyStoryItem,
} from '@/apps/gallery/galleryData'
import {
  fetchLocalSyncedGallerySnapshot,
  mapSyncedGalleryCategories,
  mapSyncedMediaToGalleryItems,
  mapSyncedStoriesToJourneyItems,
  type LocalSyncedGallerySnapshot,
} from '@/apps/gallery/localGallerySync'
import { CategoryShowcaseView } from '@/apps/gallery/CategoryShowcaseView'
import { FluidMasonryGrid } from '@/apps/gallery/FluidMasonryGrid'
import { GallerySidebar } from '@/apps/gallery/GallerySidebar'
import { GalleryTopbar } from '@/apps/gallery/GalleryTopbar'
import { GalleryViewerModal } from '@/apps/gallery/GalleryViewerModal'
import { JourneyStoriesView } from '@/apps/gallery/JourneyStoriesView'

interface GalleryAppProps {
  onExitToSite: () => void
  onOpenLogin: () => void
}

const SAVED_STORAGE_KEY = 'brightstart-gallery-saved-ids'

const PILLAR_CATEGORY_ALIASES: Record<
  string,
  { slugs: string[]; pillarKey: JourneyStoryItem['pillarKey'] }
> = {
  'teaching-learning-materials': {
    slugs: ['teaching-learning-materials', 'stem-labs'],
    pillarKey: 'stem',
  },
  'teacher-capacity-building': {
    slugs: ['teacher-capacity-building', 'teacher-training'],
    pillarKey: 'training',
  },
  'infrastructural-support': {
    slugs: ['infrastructural-support', 'infrastructure'],
    pillarKey: 'infrastructure',
  },
}

function storyMatchesCustomCategory(
  story: JourneyStoryItem,
  category: GalleryCustomCategory,
): boolean {
  if (story.storyCategorySlug && story.storyCategorySlug === category.slug) return true
  if (story.storyCategory.trim().toLowerCase() === category.label.trim().toLowerCase()) return true
  const alias = PILLAR_CATEGORY_ALIASES[category.slug]
  if (alias) {
    if (story.storyCategorySlug && alias.slugs.includes(story.storyCategorySlug)) return true
    if (story.pillarKey === alias.pillarKey) return true
  }
  return false
}

function matchesDateFilter(uploadedAt: string, targetDate: string, mode: GalleryDateMode): boolean {
  if (!targetDate) return true
  if (mode === 'before') return uploadedAt < targetDate
  if (mode === 'after') return uploadedAt > targetDate
  return uploadedAt === targetDate
}

function loadInitialSavedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'))
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set()
}

export function GalleryApp({
  onExitToSite,
  onOpenLogin,
}: GalleryAppProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('all')
  const [selectedDistrictKey, setSelectedDistrictKey] = useState<string>('all')
  const [selectedSchool, setSelectedSchool] = useState<string>('all')
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false)
  const schoolButtonRef = useRef<HTMLButtonElement>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<GalleryFilterState>(DEFAULT_GALLERY_FILTERS)
  const [isApplyingFilters, setIsApplyingFilters] = useState(false)
  const applyTimerRef = useRef<number | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarExpanded, setMobileSidebarExpanded] = useState(false)
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadInitialSavedIds())
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const [viewerAutoPlay, setViewerAutoPlay] = useState(false)
  const queryClient = useQueryClient()

  // Cached public gallery snapshot via TanStack Query (5 min staleTime, 30 min gcTime).
  // Route transitions reuse the warm cache immediately; in DEV, SSE invalidates on admin edits.
  const { data: localSnapshot = null } = useQuery<LocalSyncedGallerySnapshot | null>({
    queryKey: ['gallery', 'public'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/gallery')
        if (!res.ok) throw new Error(`API ${res.status}`)
        return (await res.json()) as LocalSyncedGallerySnapshot
      } catch {
        if (!import.meta.env.DEV) return null
        return fetchLocalSyncedGallerySnapshot()
      }
    },
    staleTime: 10_000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    if (!import.meta.env.DEV || typeof EventSource === 'undefined') return
    const events = new EventSource('/__local-gallery/events')
    const handleUpdate = () => {
      void queryClient.invalidateQueries({ queryKey: ['gallery', 'public'] })
    }
    events.addEventListener('update', handleUpdate)
    return () => {
      events.removeEventListener('update', handleUpdate)
      events.close()
    }
  }, [queryClient])

  const allGalleryItems = useMemo(() => {
    if (!localSnapshot?.mediaLibrary) return GALLERY_ITEMS
    return mapSyncedMediaToGalleryItems(localSnapshot)
  }, [localSnapshot])

  const allCustomCategories = useMemo(() => {
    if (!localSnapshot) return CUSTOM_GALLERY_CATEGORIES
    return mapSyncedGalleryCategories(localSnapshot) ?? CUSTOM_GALLERY_CATEGORIES
  }, [localSnapshot])

  const allStories = useMemo(() => {
    if (!localSnapshot) return JOURNEY_STORIES
    return mapSyncedStoriesToJourneyItems(localSnapshot) ?? JOURNEY_STORIES
  }, [localSnapshot])

  const activeCustomCategory = useMemo(
    () => allCustomCategories.find((c) => c.slug === activeCategory) ?? null,
    [allCustomCategories, activeCategory],
  )

  const activeDistrict = useMemo(
    () =>
      selectedDistrictKey !== 'all'
        ? (DISTRICTS.find((d) => d.key === selectedDistrictKey) ?? null)
        : null,
    [selectedDistrictKey],
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...savedIds]))
    } catch {
      // Ignore storage write errors
    }
  }, [savedIds])

  function toggleSave(id: string) {
    setSavedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function handleShareCard(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    const url = `${window.location.origin}${window.location.pathname}#/gallery`
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).catch(() => undefined)
    }
    setCopiedId(id)
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev))
    }, 1500)
  }

  useEffect(() => {
    if (!schoolDropdownOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [schoolDropdownOpen])

  useEffect(() => {
    return () => {
      if (applyTimerRef.current !== null) {
        window.clearTimeout(applyTimerRef.current)
      }
    }
  }, [])

  const applyFiltersWithProgress = useCallback((nextFilters: GalleryFilterState) => {
    if (applyTimerRef.current !== null) {
      window.clearTimeout(applyTimerRef.current)
      applyTimerRef.current = null
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      setFilters(nextFilters)
      return
    }

    setIsApplyingFilters(true)
    applyTimerRef.current = window.setTimeout(() => {
      setFilters(nextFilters)
      setIsApplyingFilters(false)
      applyTimerRef.current = null
    }, 440)
  }, [])

  // Available partner schools in the active district scope (sorted A-Z) for the Partner Schools bar
  const availableSchools = useMemo(() => {
    const map = new Map<string, { name: string; districtShort: string; districtLogo: string }>()
    for (const item of allGalleryItems) {
      const isSchoolItem =
        item.category === 'schools' ||
        Boolean(item.categories?.includes('schools')) ||
        Boolean(item.schoolName)
      if (!isSchoolItem) continue
      if (selectedDistrictKey !== 'all' && item.districtKey !== selectedDistrictKey) continue
      const schoolKey = item.schoolName ?? item.title
      if (!map.has(schoolKey)) {
        map.set(schoolKey, {
          name: schoolKey,
          districtShort: item.districtShort,
          districtLogo: item.districtLogo,
        })
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [allGalleryItems, selectedDistrictKey])

  const effectiveSelectedSchool =
    activeCategory === 'schools' &&
    selectedSchool !== 'all' &&
    availableSchools.some((s) => s.name === selectedSchool)
      ? selectedSchool
      : 'all'

  const getDraftResultCount = useCallback(
    (draft: GalleryFilterState): number => {
      const q = searchQuery.trim().toLowerCase()

      if (activeCategory === 'stories') {
        return allStories.filter((story) => {
          if (selectedDistrictKey !== 'all' && story.districtKey !== selectedDistrictKey) return false
          if (draft.year !== 'all' && story.year !== draft.year) return false
          if (!matchesDateFilter(story.uploadedAt, draft.date, draft.dateMode)) return false
          if (q) {
            const haystack =
              `${story.title} ${story.schoolName} ${story.districtName} ${story.districtShort} ${story.community} ${story.pillar} ${story.beforeSummary} ${story.afterSummary}`.toLowerCase()
            if (!haystack.includes(q)) return false
          }
          return true
        }).length
      }

      const mediaCount = allGalleryItems.filter((item) => {
        if (activeCategory === 'saved' && !savedIds.has(item.id)) return false
        if (activeCategory === 'schools') {
          const isSchool =
            item.category === 'schools' ||
            Boolean(item.categories?.includes('schools')) ||
            Boolean(item.schoolName)
          if (!isSchool) return false
        } else if (activeCategory !== 'all' && activeCategory !== 'saved') {
          const inCategory =
            item.category === activeCategory || Boolean(item.categories?.includes(activeCategory))
          if (!inCategory) return false
        }
        if (selectedDistrictKey !== 'all' && item.districtKey !== selectedDistrictKey) return false
        if (
          effectiveSelectedSchool !== 'all' &&
          (item.schoolName ?? item.title) !== effectiveSelectedSchool
        ) {
          return false
        }
        if (draft.year !== 'all' && item.year !== draft.year) return false
        if (!matchesDateFilter(item.uploadedAt, draft.date, draft.dateMode)) return false
        if (draft.mediaType !== 'all' && item.mediaType !== draft.mediaType) return false
        if (q) {
          const haystack = `${item.title} ${item.schoolName ?? ''} ${item.districtName} ${item.districtShort} ${item.community} ${item.caption} ${item.year}`.toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      }).length

      const showStoriesInView =
        Boolean(activeCustomCategory) ||
        (activeCategory === 'all' && Boolean(activeDistrict)) ||
        (activeCategory === 'schools' &&
          (Boolean(activeDistrict) || effectiveSelectedSchool !== 'all'))

      if (!showStoriesInView || draft.mediaType === 'video') {
        return mediaCount
      }

      const matchingStoryCount = allStories.filter((story) => {
        if (activeCustomCategory && !storyMatchesCustomCategory(story, activeCustomCategory)) {
          return false
        }
        if (selectedDistrictKey !== 'all' && story.districtKey !== selectedDistrictKey) return false
        if (
          activeCategory === 'schools' &&
          effectiveSelectedSchool !== 'all' &&
          story.schoolName !== effectiveSelectedSchool
        ) {
          return false
        }
        if (draft.year !== 'all' && story.year !== draft.year) return false
        if (!matchesDateFilter(story.uploadedAt, draft.date, draft.dateMode)) return false
        if (q) {
          const haystack =
            `${story.title} ${story.schoolName} ${story.districtName} ${story.districtShort} ${story.community} ${story.pillar} ${story.beforeSummary} ${story.afterSummary}`.toLowerCase()
          if (!haystack.includes(q)) return false
        }
        return true
      }).length

      return mediaCount + matchingStoryCount
    },
    [
      activeCategory,
      activeCustomCategory,
      activeDistrict,
      allGalleryItems,
      allStories,
      effectiveSelectedSchool,
      savedIds,
      searchQuery,
      selectedDistrictKey,
    ]
  )

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matches = allGalleryItems.filter((item) => {
      if (activeCategory === 'saved' && !savedIds.has(item.id)) return false
      if (activeCategory === 'schools') {
        const isSchool =
          item.category === 'schools' ||
          Boolean(item.categories?.includes('schools')) ||
          Boolean(item.schoolName)
        if (!isSchool) return false
      } else if (activeCategory !== 'all' && activeCategory !== 'saved') {
        const inCategory =
          item.category === activeCategory || Boolean(item.categories?.includes(activeCategory))
        if (!inCategory) return false
      }
      if (selectedDistrictKey !== 'all' && item.districtKey !== selectedDistrictKey) return false
      if (
        effectiveSelectedSchool !== 'all' &&
        (item.schoolName ?? item.title) !== effectiveSelectedSchool
      ) {
        return false
      }
      if (filters.year !== 'all' && item.year !== filters.year) return false
      if (!matchesDateFilter(item.uploadedAt, filters.date, filters.dateMode)) return false
      if (filters.mediaType !== 'all' && item.mediaType !== filters.mediaType) return false
      if (q) {
        const haystack = `${item.title} ${item.schoolName ?? ''} ${item.districtName} ${item.districtShort} ${item.community} ${item.caption} ${item.year}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return [...matches].sort((a, b) => {
      if (filters.sortBy === 'oldest') return a.uploadedAt.localeCompare(b.uploadedAt)
      if (filters.sortBy === 'title') {
        const aName = activeCategory === 'schools' ? (a.schoolName ?? a.title) : a.title
        const bName = activeCategory === 'schools' ? (b.schoolName ?? b.title) : b.title
        return aName.localeCompare(bName)
      }
      return b.uploadedAt.localeCompare(a.uploadedAt)
    })
  }, [
    activeCategory,
    allGalleryItems,
    effectiveSelectedSchool,
    filters,
    savedIds,
    searchQuery,
    selectedDistrictKey,
  ])

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matches = allStories.filter((story) => {
      if (selectedDistrictKey !== 'all' && story.districtKey !== selectedDistrictKey) return false
      if (filters.year !== 'all' && story.year !== filters.year) return false
      if (!matchesDateFilter(story.uploadedAt, filters.date, filters.dateMode)) return false
      if (q) {
        const haystack =
          `${story.title} ${story.schoolName} ${story.districtName} ${story.districtShort} ${story.community} ${story.pillar} ${story.beforeSummary} ${story.afterSummary}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return [...matches].sort((a, b) => {
      if (filters.sortBy === 'oldest') return a.uploadedAt.localeCompare(b.uploadedAt)
      if (filters.sortBy === 'title') return a.title.localeCompare(b.title)
      return b.uploadedAt.localeCompare(a.uploadedAt)
    })
  }, [allStories, filters, searchQuery, selectedDistrictKey])

  const filteredCategoryStories = useMemo(() => {
    if (!activeCustomCategory || filters.mediaType === 'video') return []
    return filteredStories.filter((story) =>
      storyMatchesCustomCategory(story, activeCustomCategory),
    )
  }, [activeCustomCategory, filteredStories, filters.mediaType])

  const filteredDistrictStories = useMemo(() => {
    if (!activeDistrict || filters.mediaType === 'video') return []
    return filteredStories
  }, [activeDistrict, filteredStories, filters.mediaType])

  const filteredSchoolStories = useMemo(() => {
    if (activeCategory !== 'schools' || filters.mediaType === 'video') return []
    if (!activeDistrict && effectiveSelectedSchool === 'all') return []
    return filteredStories.filter((story) =>
      effectiveSelectedSchool === 'all' ? true : story.schoolName === effectiveSelectedSchool,
    )
  }, [activeCategory, activeDistrict, effectiveSelectedSchool, filteredStories, filters.mediaType])

  function openInspector(idx: number) {
    setViewerAutoPlay(false)
    setViewerIndex(idx)
  }

  function startSlideshow() {
    if (filteredItems.length === 0) return
    setViewerAutoPlay(true)
    setViewerIndex(0)
  }

  function clearFilters() {
    setActiveCategory('all')
    setSelectedDistrictKey('all')
    setSelectedSchool('all')
    setSearchQuery('')
    setFilters(DEFAULT_GALLERY_FILTERS)
  }

  return (
    <div className="bs-gallery-shell flex w-full bg-white">
      {/* Collapsible Minimalist White Sidebar (Persistent Icon Rail on Mobile, Full-Height on All Viewports) */}
      <GallerySidebar
        activeCategory={activeCategory}
        customCategories={allCustomCategories}
        selectedDistrictKey={selectedDistrictKey}
        savedCount={savedIds.size}
        collapsed={sidebarCollapsed}
        mobileExpanded={mobileSidebarExpanded}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onOpenMobileExpanded={() => setMobileSidebarExpanded(true)}
        onCloseMobileExpanded={() => setMobileSidebarExpanded(false)}
        onSelectCategory={setActiveCategory}
        onSelectDistrict={setSelectedDistrictKey}
        onOpenLogin={onOpenLogin}
        onExitToSite={onExitToSite}
      />

      {/* Full-Width Pure White Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <GalleryTopbar
          activeCategory={activeCategory}
          selectedDistrictKey={selectedDistrictKey}
          searchQuery={searchQuery}
          filters={filters}
          hideMediaTypeFilter={activeCategory === 'stories'}
          getDraftResultCount={getDraftResultCount}
          onSearchChange={setSearchQuery}
          onApplyFilters={applyFiltersWithProgress}
          onQuickPatchFilters={applyFiltersWithProgress}
          onResetAllFilters={() => {
            setSelectedDistrictKey('all')
            setSelectedSchool('all')
            setSearchQuery('')
            applyFiltersWithProgress(DEFAULT_GALLERY_FILTERS)
          }}
          onClearDistrict={() => {
            setSelectedDistrictKey('all')
            setSelectedSchool('all')
          }}
          onStartTour={startSlideshow}
        />

        {/* Pure Airy Full-Width Gallery Canvas (Stories or Fluid Masonry Feed) */}
        <main className="flex-1 px-2.5 py-4 sm:p-7 lg:p-9">
          {/* Partner Schools Compact Dropdown Filter Bar */}
          {activeCategory === 'schools' && availableSchools.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f3f6] pb-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <button
                    ref={schoolButtonRef}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={schoolDropdownOpen}
                    onClick={() => setSchoolDropdownOpen((prev) => !prev)}
                    className={`bs-tactile relative inline-flex h-[52px] max-w-[min(460px,calc(100vw-96px))] items-center justify-between gap-3.5 rounded-full border bg-white pr-5 pl-4 text-[16px] font-semibold shadow-[0_6px_20px_-10px_rgba(23,36,58,0.2)] ${
                      schoolDropdownOpen
                        ? 'z-50 border-[#28458b] text-[#17243a] ring-4 ring-white/55'
                        : effectiveSelectedSchool !== 'all'
                          ? 'border-[#28458b] text-[#17243a] ring-4 ring-[#28458b]/12'
                          : 'border-[#dce3ee] text-[#17243a] hover:border-[#b9c6d8]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      {effectiveSelectedSchool !== 'all' ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                          <img
                            src={
                              availableSchools.find((s) => s.name === effectiveSelectedSchool)
                                ?.districtLogo
                            }
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        </span>
                      ) : (
                        <Building2 className="h-5 w-5 shrink-0 text-[#0e6b40]" />
                      )}
                      <span className="truncate">
                        {effectiveSelectedSchool === 'all'
                          ? `All Partner Schools (${availableSchools.length})`
                          : effectiveSelectedSchool}
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-4.5 w-4.5 shrink-0 text-[#64748b] transition-transform duration-200 ${
                        schoolDropdownOpen ? 'rotate-180 text-[#28458b]' : ''
                      }`}
                    />
                  </button>

                  {/* Dimmed Screen Backdrop matching the Topbar Filter Dropdown */}
                  {schoolDropdownOpen && (
                    <div
                      aria-hidden="true"
                      onClick={() => setSchoolDropdownOpen(false)}
                      className="bs-overlay-enter fixed inset-0 z-[45] bg-[#0b1220]/35 backdrop-blur-[1.5px]"
                    />
                  )}

                  <SmartPopover
                    open={schoolDropdownOpen}
                    anchorRef={schoolButtonRef}
                    width={500}
                    align="start"
                    preferredSide="bottom"
                    offset={12}
                    role="listbox"
                    ariaLabel="Select partner school"
                    onDismiss={() => setSchoolDropdownOpen(false)}
                    className="flex flex-col overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_28px_70px_-16px_rgba(23,36,58,0.34),0_10px_24px_-8px_rgba(23,36,58,0.16)]"
                  >
                    {/* Clean Header matching Filter Popover */}
                    <div className="flex shrink-0 items-center justify-between border-b border-[#f1f3f6] px-5 py-4">
                      <h2 className="font-heading text-[18px] font-bold text-[#17243a]">
                        Partner Schools
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSchoolDropdownOpen(false)}
                        aria-label="Close partner schools list"
                        className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
                      >
                        <X className="h-4.5 w-4.5" />
                      </button>
                    </div>

                    <div className="bs-sidebar-scroll overscroll-contain max-h-[min(420px,calc(100vh-120px))] flex-1 overflow-y-auto p-3">
                      <button
                        type="button"
                        role="option"
                        aria-selected={effectiveSelectedSchool === 'all'}
                        onClick={() => {
                          setSelectedSchool('all')
                          setSchoolDropdownOpen(false)
                        }}
                        className={`bs-tactile flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-[16px] ${
                          effectiveSelectedSchool === 'all'
                            ? 'bg-[#ecfdf3] font-semibold text-[#17243a]'
                            : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Building2 className="h-5 w-5 shrink-0 text-[#0e6b40]" />
                          <span>All Partner Schools ({availableSchools.length})</span>
                        </span>
                        {effectiveSelectedSchool === 'all' && (
                          <Check className="h-4.5 w-4.5 shrink-0 text-[#0e6b40]" />
                        )}
                      </button>

                      <div className="my-2 border-t border-[#f1f3f6]" />

                      <div className="space-y-1">
                        {availableSchools.map((school) => {
                          const isActive = effectiveSelectedSchool === school.name
                          return (
                            <button
                              key={school.name}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              onClick={() => {
                                setSelectedSchool(school.name)
                                setSchoolDropdownOpen(false)
                              }}
                              className={`bs-tactile flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-[16px] ${
                                isActive
                                  ? 'bg-[#eff4fb] font-semibold text-[#17243a]'
                                  : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-3">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                                  <img
                                    src={school.districtLogo}
                                    alt=""
                                    className="h-full w-full object-contain"
                                    loading="lazy"
                                  />
                                </span>
                                <span className="truncate">{school.name}</span>
                              </span>

                              <span className="flex shrink-0 items-center gap-2.5">
                                <span className="text-[13.5px] font-medium text-[#94a3b8]">
                                  {school.districtShort}
                                </span>
                                {isActive && <Check className="h-4.5 w-4.5 text-[#28458b]" />}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </SmartPopover>
                </div>

                {effectiveSelectedSchool !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedSchool('all')}
                    className="bs-tactile inline-flex h-11 items-center gap-1.5 rounded-full border border-[#fecaca] bg-[#fef2f2] px-4 text-[14.5px] font-bold text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <span className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2 text-[14.5px] font-semibold text-[#475569]">
                {filteredSchoolStories.length > 0
                  ? `${filteredSchoolStories.length} ${filteredSchoolStories.length === 1 ? 'Story' : 'Stories'} · ${filteredItems.length} ${filteredItems.length === 1 ? 'Photo' : 'Photos'}`
                  : `${filteredItems.length} ${filteredItems.length === 1 ? 'Photo' : 'Photos'}`}
              </span>
            </div>
          )}

          {activeCategory === 'stories' ? (
            <JourneyStoriesView
              stories={filteredStories}
              onSelectDistrict={setSelectedDistrictKey}
              onResetFilters={() => {
                setSelectedDistrictKey('all')
                setSearchQuery('')
                setFilters(DEFAULT_GALLERY_FILTERS)
              }}
            />
          ) : activeCustomCategory ? (
            <CategoryShowcaseView
              key={`cat-${activeCustomCategory.slug}-${selectedDistrictKey}`}
              title={activeCustomCategory.label}
              subtitle={activeDistrict?.name}
              accentColor={activeCustomCategory.accentColor}
              stories={filteredCategoryStories}
              items={filteredItems}
              savedIds={savedIds}
              copiedId={copiedId}
              selectedDistrictKey={selectedDistrictKey}
              onOpenItem={openInspector}
              onToggleSave={toggleSave}
              onShareItem={handleShareCard}
              onSelectDistrict={setSelectedDistrictKey}
              onClearFilters={clearFilters}
            />
          ) : activeCategory === 'all' && activeDistrict ? (
            <CategoryShowcaseView
              key={`district-${activeDistrict.key}`}
              title={activeDistrict.name}
              subtitle={`${activeDistrict.capital} · ${activeDistrict.schools.length} Partner Schools`}
              accentColor={activeDistrict.accent}
              logo={activeDistrict.logo}
              stories={filteredDistrictStories}
              items={filteredItems}
              savedIds={savedIds}
              copiedId={copiedId}
              selectedDistrictKey={selectedDistrictKey}
              onOpenItem={openInspector}
              onToggleSave={toggleSave}
              onShareItem={handleShareCard}
              onSelectDistrict={setSelectedDistrictKey}
              onClearFilters={clearFilters}
            />
          ) : activeCategory === 'schools' && filteredSchoolStories.length > 0 ? (
            <CategoryShowcaseView
              key={`school-${selectedDistrictKey}-${effectiveSelectedSchool}`}
              title={
                effectiveSelectedSchool !== 'all'
                  ? effectiveSelectedSchool
                  : (activeDistrict?.name ?? 'Partner Schools')
              }
              accentColor={activeDistrict?.accent ?? '#0e6b40'}
              hideHeader
              stories={filteredSchoolStories}
              items={filteredItems}
              savedIds={savedIds}
              copiedId={copiedId}
              selectedDistrictKey={selectedDistrictKey}
              onOpenItem={openInspector}
              onToggleSave={toggleSave}
              onShareItem={handleShareCard}
              onSelectDistrict={setSelectedDistrictKey}
              onClearFilters={clearFilters}
            />
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-[#e2e8f0] bg-[#fafbfc] px-6 py-24 text-center">
              <p className="font-editorial text-3xl font-semibold text-[#17243a]">
                {activeCategory === 'saved'
                  ? 'No saved photos yet'
                  : 'No matching photos found'}
              </p>
              <p className="mt-2.5 max-w-md text-base text-[#64748b]">
                {activeCategory === 'saved'
                  ? 'Hover any photo and tap Save to keep it here.'
                  : 'Try another search term or switch back to All Districts.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="bs-tactile mt-6 rounded-full bg-[#28458b] px-6 py-3 font-heading text-sm font-bold text-white hover:bg-[#f08a18]"
              >
                Show All Photos
              </button>
            </div>
          ) : (
            <FluidMasonryGrid
              items={filteredItems}
              savedIds={savedIds}
              copiedId={copiedId}
              selectedDistrictKey={selectedDistrictKey}
              onOpenItem={openInspector}
              onToggleSave={toggleSave}
              onShareItem={handleShareCard}
              onSelectDistrict={setSelectedDistrictKey}
            />
          )}
        </main>
      </div>

      {/* Full-Screen Circular Progress Overlay while Applying Filters */}
      {isApplyingFilters && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Updating gallery results"
          className="bs-overlay-enter fixed inset-0 z-[60] flex items-center justify-center bg-[#0b1220]/30 backdrop-blur-[2px]"
        >
          <div className="bs-surface-enter flex flex-col items-center gap-3 rounded-full bg-white p-5 shadow-[0_24px_60px_-14px_rgba(23,36,58,0.34)] ring-1 ring-[#17243a]/[0.08]">
            <span className="h-11 w-11 animate-spin rounded-full border-[3.5px] border-[#e2e8f0] border-t-[#28458b] border-r-[#f08a18]" />
            <span className="sr-only">Applying filters...</span>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox & Filmstrip Viewer */}
      <GalleryViewerModal
        items={filteredItems}
        activeIndex={viewerIndex}
        autoPlayInitial={viewerAutoPlay}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onChangeIndex={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </div>
  )
}

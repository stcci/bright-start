import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Tag,
  X,
} from 'lucide-react'
import { SelectDropdown, ShimmerImage } from '@brightstart/ui'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { BRIGHTSTART_DISTRICTS } from '@/modules/gallery/galleryCategoriesData'
import type { StoryVisibility } from '@/modules/gallery/galleryStoriesData'

type StoryVisibilityTab = 'all' | StoryVisibility

const TICK_SLOTS = 32
const MAX_STORY_STROKES = 28

export function GalleryStoriesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { searchQuery, filters, statsOpen, stories, storyCategories, toggleStoryVisibility } =
    useOutletContext<AdminOutletContext>()

  const [visibilityTab, setVisibilityTab] = useState<StoryVisibilityTab>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [districtFilter, setDistrictFilter] = useState<string>('all')

  const navToast = (location.state as { storyToast?: string } | null)?.storyToast
  const [toastMessage, setToastMessage] = useState<string | null>(() => navToast ?? null)

  useEffect(() => {
    if (!navToast) return
    navigate(location.pathname, { replace: true, state: null })
    const timer = window.setTimeout(() => setToastMessage(null), 3200)
    return () => window.clearTimeout(timer)
  }, [location.pathname, navToast, navigate])

  const categoryById = useMemo(
    () => new Map(storyCategories.map((c) => [c.id, c])),
    [storyCategories],
  )

  // Stats
  const totalStories = stories.length
  const publicCount = useMemo(
    () => stories.filter((s) => s.visibility !== 'private').length,
    [stories],
  )
  const privateCount = totalStories - publicCount
  const publicPercent = totalStories > 0 ? Math.round((publicCount / totalStories) * 100) : 0
  const publicTicks = Math.round((publicPercent / 100) * TICK_SLOTS)

  const mediaEvidence = useMemo(() => {
    let beforeTotal = 0
    let afterTotal = 0
    for (const s of stories) {
      beforeTotal += s.beforeImages.length
      afterTotal += s.afterImages.length
    }
    const combined = beforeTotal + afterTotal
    const beforeRatio = combined > 0 ? beforeTotal / combined : 0
    const beforeTicks =
      combined > 0
        ? Math.max(
            beforeTotal > 0 ? 1 : 0,
            Math.min(TICK_SLOTS - (afterTotal > 0 ? 1 : 0), Math.round(beforeRatio * TICK_SLOTS)),
          )
        : 0
    return { beforeTotal, afterTotal, combined, beforeTicks }
  }, [stories])

  const storyStrokes = useMemo(() => {
    if (totalStories === 0) return { pub: 0, priv: 0 }
    if (totalStories <= MAX_STORY_STROKES) {
      return { pub: publicCount, priv: privateCount }
    }
    const rawPub = Math.round((publicCount / totalStories) * MAX_STORY_STROKES)
    const pub = Math.max(
      publicCount > 0 ? 1 : 0,
      Math.min(MAX_STORY_STROKES - (privateCount > 0 ? 1 : 0), rawPub),
    )
    return { pub, priv: MAX_STORY_STROKES - pub }
  }, [privateCount, publicCount, totalStories])

  const visibleStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = stories.filter((story) => {
      const isPrivate = story.visibility === 'private'
      if (visibilityTab === 'public' && isPrivate) return false
      if (visibilityTab === 'private' && !isPrivate) return false

      if (categoryFilter === 'uncategorized' && story.categoryId !== null) return false
      if (categoryFilter !== 'all' && categoryFilter !== 'uncategorized') {
        if (story.categoryId !== categoryFilter) return false
      }
      if (districtFilter !== 'all' && story.districtShort !== districtFilter) return false

      if (filters.status === 'public' && isPrivate) return false
      if (filters.status === 'private' && !isPrivate) return false
      if (filters.year !== 'all' && !story.updatedAt.startsWith(filters.year)) return false
      if (filters.date) {
        if (filters.dateMode === 'on' && story.updatedAt !== filters.date) return false
        if (filters.dateMode === 'before' && story.updatedAt > filters.date) return false
        if (filters.dateMode === 'after' && story.updatedAt < filters.date) return false
      }

      if (!q) return true
      const catName = story.categoryId ? (categoryById.get(story.categoryId)?.name ?? '') : ''
      return `${story.title} ${story.schoolName} ${story.districtShort} ${story.community} ${catName} ${story.beforeSummary} ${story.afterSummary}`
        .toLowerCase()
        .includes(q)
    })

    return [...filtered].sort((a, b) => {
      if (filters.sortBy === 'title') return a.title.localeCompare(b.title)
      if (filters.sortBy === 'oldest') return a.updatedAt.localeCompare(b.updatedAt)
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  }, [
    categoryById,
    categoryFilter,
    districtFilter,
    filters.date,
    filters.dateMode,
    filters.sortBy,
    filters.status,
    filters.year,
    searchQuery,
    stories,
    visibilityTab,
  ])

  function showToast(msg: string) {
    setToastMessage(msg)
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 3000)
  }

  return (
    <div className="bs-page-enter space-y-6">
      {/* Compact Breadcrumb with Red Exclamation Notice */}
      <PageHeaderBreadcrumb
        moduleLabel="Gallery module"
        pageLabel="Impact Stories"
        infoTitle="Impact Stories"
        infoSummary="Create and manage Before & After school transformation stories for the public gallery."
        capabilities={[
          'Use + New Story to open the Before & After Story Studio.',
          'Attach multiple Before & After photos from your device or Media Library.',
          'Switch any story between Public and Private to control site visibility.',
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

      {/* 3-Card Compact Visual Stat Strip (Hidden by default; toggled via Show Stats) */}
      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Total Stories (Discrete Blue Public + Orange Private Strokes) */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Total Stories
              </span>
              <span className="rounded-full bg-[#f5f0ff] px-2.5 py-0.5 text-[12px] font-semibold text-[#7e22ce]">
                Before &amp; After
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {totalStories}
              </span>
              <span className="text-[15px] font-medium text-[#94a3b8]">
                {totalStories === 1 ? 'Story' : 'Stories'}
              </span>
            </div>

            <div
              aria-label={`${publicCount} public stories and ${privateCount} private stories`}
              className="mt-4 flex items-center gap-1.5"
            >
              {totalStories === 0 ? (
                <span className="h-8 w-full rounded-[6px] bg-[#e6e9ef]" />
              ) : (
                <>
                  {Array.from({ length: storyStrokes.pub }, (_, idx) => (
                    <span
                      key={`story-pub-${idx}`}
                      title={`Public Story ${idx + 1}`}
                      className="h-8 flex-1 rounded-[6px] bg-gradient-to-b from-[#3254a0] to-[#28458b] transition-all duration-300"
                    />
                  ))}
                  {Array.from({ length: storyStrokes.priv }, (_, idx) => (
                    <span
                      key={`story-priv-${idx}`}
                      title={`Private Story ${idx + 1}`}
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
              <span>{publicCount} public</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f08a18]" />
              <span>{privateCount} private</span>
            </span>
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
                {publicCount} / {totalStories} public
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
                  key={`spub-tick-${idx}`}
                  className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${
                    idx < publicTicks ? 'bg-[#0e6b40]' : 'bg-[#e8ecf2]'
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="mt-4 text-[13px] font-medium text-[#64748b]">
            Public stories appear in the BrightStart Before &amp; After showcase.
          </p>
        </div>

        {/* Card 3: Visual Evidence (Before vs After Photos Attached) */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#e6e9ef] bg-white p-5 shadow-[0_14px_34px_-24px_rgba(23,36,58,0.22)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading text-[15px] font-semibold text-[#17243a]">
                Visual Evidence
              </span>
              <span className="rounded-lg border border-[#e2e8f0] bg-[#fafbfd] px-2.5 py-0.5 text-[12px] font-semibold text-[#475569]">
                {mediaEvidence.combined} photos
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
              <span className="font-heading text-[34px] leading-none font-extrabold tracking-[-0.025em] text-[#17243a]">
                {mediaEvidence.combined}
              </span>
              <span className="text-[14px] font-medium text-[#94a3b8]">
                Before &amp; After photos
              </span>
            </div>

            <div className="mt-4 flex items-center gap-[3px]">
              {Array.from({ length: TICK_SLOTS }, (_, idx) => {
                const colorClass =
                  mediaEvidence.combined === 0
                    ? 'bg-[#e8ecf2]'
                    : idx < mediaEvidence.beforeTicks
                      ? 'bg-[#f08a18]'
                      : 'bg-[#0e6b40]'
                return (
                  <span
                    key={`ev-tick-${idx}`}
                    className={`h-7 flex-1 rounded-[2px] transition-colors duration-300 ${colorClass}`}
                  />
                )
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-[#64748b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f08a18]" />
              <span>{mediaEvidence.beforeTotal} before</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0e6b40]" />
              <span>{mediaEvidence.afterTotal} after</span>
            </span>
          </div>
        </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter stories by visibility"
          className="inline-flex items-center gap-1 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1"
        >
          {(
            [
              { key: 'all', label: 'All', count: totalStories },
              { key: 'public', label: 'Public', count: publicCount },
              { key: 'private', label: 'Private', count: privateCount },
            ] as const
          ).map((tab) => {
            const active = visibilityTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setVisibilityTab(tab.key)}
                className={`bs-tactile inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13.5px] font-semibold ${
                  active
                    ? 'bg-white text-[#17243a] shadow-xs'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-[#eff4fb] text-[#28458b]' : 'bg-[#e8edf5] text-[#64748b]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[185px]">
            <SelectDropdown
              ariaLabel="Filter by story category"
              size="sm"
              value={categoryFilter}
              onChange={setCategoryFilter}
              menuMinWidth={210}
              className="h-9.5 bg-white"
              options={[
                { value: 'all', label: 'All Categories' },
                { value: 'uncategorized', label: 'Uncategorized' },
                ...storyCategories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                  dotColor: cat.color,
                  hint: String(cat.itemCount),
                })),
              ]}
            />
          </div>

          <div className="w-[160px]">
            <SelectDropdown
              ariaLabel="Filter by district"
              size="sm"
              value={districtFilter}
              onChange={setDistrictFilter}
              menuMinWidth={190}
              className="h-9.5 bg-white"
              options={[
                { value: 'all', label: 'All Districts' },
                ...BRIGHTSTART_DISTRICTS.map((d) => ({
                  value: d.short,
                  label: d.short,
                })),
              ]}
            />
          </div>
        </div>
      </div>

      {/* Editorial Before & After Story Cards Grid */}
      {visibleStories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#cbd5e1] bg-[#fafbfd] px-6 py-16 text-center">
          <span className="inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f5f0ff] text-[#7e22ce]">
            <BookOpen className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-heading text-[18px] font-bold text-[#17243a]">
            {stories.length === 0 ? 'No impact stories created yet' : 'No stories match this filter'}
          </h2>
          <p className="mt-1.5 max-w-md text-[14px] text-[#64748b]">
            {stories.length === 0
              ? 'Open the Story Studio to build your first Before & After transformation story.'
              : 'Try adjusting your filters or create a new transformation story.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/gallery/stories/new')}
            className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_24px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a]"
          >
            <Plus className="h-4 w-4" />
            <span>New Story</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleStories.map((story) => {
            const cat = story.categoryId ? (categoryById.get(story.categoryId) ?? null) : null
            const isPublic = story.visibility !== 'private'
            const beforeCover = story.beforeImages[0]?.img
            const afterCover = story.afterImages[0]?.img

            return (
              <article
                key={story.id}
                onClick={() => navigate(`/gallery/stories/${story.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(`/gallery/stories/${story.id}`)
                  }
                }}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-[22px] border border-[#e5e9f0] bg-white shadow-[0_10px_28px_-20px_rgba(15,23,42,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#28458b]/45 hover:shadow-[0_18px_38px_-20px_rgba(23,36,58,0.28)]"
              >
                {/* Split Before / After Cover */}
                <div className="relative grid aspect-[16/9] grid-cols-2 gap-0.5 bg-[#e2e8f0]">
                  <div className="relative overflow-hidden bg-[#f4f6fa]">
                    {beforeCover ? (
                      <ShimmerImage
                        src={beforeCover}
                        alt={`Before: ${story.title}`}
                        toneKey={`${story.id}-before`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11.5px] font-medium text-[#94a3b8]">
                        No Before
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#0f172a]/76 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                      <Clock className="h-2.5 w-2.5 text-[#f9a21a]" />
                      <span>Before · {story.beforeImages.length}</span>
                    </span>
                  </div>

                  <div className="relative overflow-hidden bg-[#f4f6fa]">
                    {afterCover ? (
                      <ShimmerImage
                        src={afterCover}
                        alt={`After: ${story.title}`}
                        toneKey={`${story.id}-after`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11.5px] font-medium text-[#94a3b8]">
                        No After
                      </div>
                    )}
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-[#0f172a]/76 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                      <CheckCircle2 className="h-2.5 w-2.5 text-[#4ade80]" />
                      <span>After · {story.afterImages.length}</span>
                    </span>
                  </div>

                  {/* Top-Right Visibility Badge */}
                  <span
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-xs backdrop-blur-xs ${
                      isPublic ? 'bg-white/95 text-[#0e6b40]' : 'bg-[#17243a]/85 text-white'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isPublic ? 'bg-[#0e6b40]' : 'bg-[#cbd5e1]'
                      }`}
                    />
                    <span>{isPublic ? 'Public' : 'Private'}</span>
                  </span>
                </div>

                {/* Story Body */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {cat ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            borderColor: `${cat.color}38`,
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
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5 text-[11px] font-semibold text-[#64748b]">
                          <Tag className="h-2.5 w-2.5" />
                          <span>Uncategorized</span>
                        </span>
                      )}

                      {story.impactMetric && (
                        <span className="inline-flex items-center rounded-full bg-[#eaf7f0] px-2 py-0.5 text-[11px] font-bold text-[#0e6b40]">
                          {story.impactMetric}
                        </span>
                      )}
                    </div>

                    <h3 className="line-clamp-2 font-heading text-[16px] leading-snug font-bold text-[#17243a]">
                      {story.title}
                    </h3>

                    <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#475569]">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0e6b40]" />
                      <span className="truncate">{story.schoolName}</span>
                    </p>

                    <p className="line-clamp-2 text-[13px] leading-relaxed text-[#64748b]">
                      {story.afterSummary || story.beforeSummary}
                    </p>
                  </div>

                  {/* Footer Meta + Quick Visibility Toggle & Edit */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#f1f3f6] pt-3">
                    <div className="flex min-w-0 items-center gap-2 text-[11.5px] font-medium text-[#64748b]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#94a3b8]" />
                        <span>{story.districtShort}</span>
                      </span>
                      <span className="text-[#cbd5e1]">·</span>
                      <span className="truncate text-[#94a3b8]">
                        {story.beforeDate} → {story.afterDate}
                      </span>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 items-center gap-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextVis: StoryVisibility = isPublic ? 'private' : 'public'
                          toggleStoryVisibility(story.id, nextVis)
                          showToast(
                            nextVis === 'public'
                              ? `Set "${story.title}" to Public.`
                              : `Set "${story.title}" to Private.`,
                          )
                        }}
                        title={isPublic ? 'Make Private' : 'Make Public'}
                        aria-label={isPublic ? 'Make Private' : 'Make Public'}
                        className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#0e6b40] hover:bg-[#eaf7f0] hover:text-[#0e6b40]"
                      >
                        {isPublic ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/gallery/stories/${story.id}/edit`)}
                        title="Edit Story"
                        aria-label={`Edit ${story.title}`}
                        className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b] hover:bg-[#eff4fb] hover:text-[#28458b]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

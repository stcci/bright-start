import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { ConfirmationModal, NoticeCallout } from '@brightstart/ui'
import { api, type GallerySnapshot } from '@/api'
import { AdminSidebar, type NoticeAnchor } from '@/components/AdminSidebar'
import { AdminTopbar, type TopbarFilterCapabilities } from '@/components/AdminTopbar'
import { useAuth } from '@/context/useAuth'
import type { DirectorySnapshot } from '@/modules/directory/directoryTypes'
import {
  INITIAL_GALLERY_CATEGORIES,
  INITIAL_STORY_CATEGORIES,
  UPLOADED_GALLERY_MEDIA,
  resolveCategoryLinkedItems,
  toCategorySlug,
  type CategoryRecord,
  type CategoryScope,
  type LinkedCategoryItem,
  type MediaVisibility,
} from '@/modules/gallery/galleryCategoriesData'
import {
  INITIAL_STORIES,
  storyToLinkedCategoryItem,
  type StoryRecord,
  type StoryVisibility,
} from '@/modules/gallery/galleryStoriesData'
import { loadLocalGalleryState, saveLocalGalleryState } from '@/modules/gallery/localGallerySync'
import { DEFAULT_ADMIN_FILTERS, type AdminFilterState } from '@/types'

export interface UploadedMediaSubmission {
  item: LinkedCategoryItem
  objectKey?: string
  categoryId?: string | null
  categoryIds?: string[]
}

export interface AdminOutletContext {
  searchQuery: string
  filters: AdminFilterState
  statsOpen: boolean
  setFilters: (next: AdminFilterState) => void
  resetFilters: () => void
  categoryScope: CategoryScope
  setCategoryScope: (scope: CategoryScope) => void
  mediaLibrary: LinkedCategoryItem[]
  archivedMedia: LinkedCategoryItem[]
  addUploadedMedia: (submissions: UploadedMediaSubmission[]) => void
  updateMediaItem: (
    id: string,
    patch: Partial<LinkedCategoryItem>,
    nextCategoryId?: string | null,
    nextCategoryIds?: string[],
  ) => void
  batchUpdateMediaVisibility: (ids: string[], visibility: MediaVisibility) => void
  archiveMediaItems: (ids: string[]) => Promise<void>
  restoreMediaItems: (ids: string[]) => Promise<void>
  deleteMediaItems: (ids: string[]) => Promise<void>
  stories: StoryRecord[]
  createStory: (story: StoryRecord) => Promise<void>
  updateStory: (id: string, patch: Partial<StoryRecord>) => Promise<void>
  toggleStoryVisibility: (id: string, nextVisibility: StoryVisibility) => void
  deleteStory: (id: string) => void
  galleryCategories: CategoryRecord[]
  storyCategories: CategoryRecord[]
  updateCategory: (
    scope: CategoryScope,
    id: string,
    patch: Partial<Pick<CategoryRecord, 'name' | 'color' | 'visibility'>>,
  ) => void
  linkCategoryItems: (scope: CategoryScope, categoryId: string, itemIds: string[]) => void
  unlinkCategoryItem: (scope: CategoryScope, categoryId: string, itemId: string) => void
  deleteCategory: (scope: CategoryScope, id: string) => void
  directory: DirectorySnapshot
  directoryLoading: boolean
  applyDirectorySnapshot: (snapshot: DirectorySnapshot) => void
  registerDirectoryAction: (handler: (() => void) | null) => void
}

interface ComingSoonNoticeState {
  id: number
  label: string
  anchor: NoticeAnchor | null
}

export function AdminLayout() {
  const { user, isPreviewMode, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<AdminFilterState>(DEFAULT_ADMIN_FILTERS)
  const [statsOpen, setStatsOpen] = useState(false)
  const [comingSoonNotice, setComingSoonNotice] = useState<ComingSoonNoticeState | null>(null)
  const noticeRef = useRef<HTMLDivElement>(null)

  // Shared Media Library, Stories & Category state so uploads, edits, and category links stay in sync.
  // Seeded with static demo data first; replaced by the real API snapshot on mount.
  const [mediaLibrary, setMediaLibrary] = useState<LinkedCategoryItem[]>(UPLOADED_GALLERY_MEDIA)
  const [archivedMedia, setArchivedMedia] = useState<LinkedCategoryItem[]>([])
  const [stories, setStories] = useState<StoryRecord[]>(INITIAL_STORIES)
  const [categoryScope, setCategoryScope] = useState<CategoryScope>('gallery')
  const [galleryCategories, setGalleryCategories] = useState<CategoryRecord[]>(
    INITIAL_GALLERY_CATEGORIES,
  )
  const [storyCategories, setStoryCategories] = useState<CategoryRecord[]>(INITIAL_STORY_CATEGORIES)
  const [apiHydrated, setApiHydrated] = useState(false)
  const queryClient = useQueryClient()
  const directoryPrimaryActionRef = useRef<(() => void) | null>(null)

  const registerDirectoryAction = useCallback((handler: (() => void) | null) => {
    directoryPrimaryActionRef.current = handler
  }, [])

  const { data: directoryData, isLoading: directoryLoading } = useQuery<DirectorySnapshot>({
    queryKey: ['admin', 'directory'],
    queryFn: () => api.getAdminDirectory(),
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const directory: DirectorySnapshot = directoryData ?? {
    districts: [],
    schools: [],
    partners: [],
    users: [],
    archivedUsers: [],
  }

  const applyDirectorySnapshot = useCallback(
    (snapshot: DirectorySnapshot) => {
      queryClient.setQueryData<DirectorySnapshot>(['admin', 'directory'], {
        districts: Array.isArray(snapshot.districts) ? snapshot.districts : [],
        schools: Array.isArray(snapshot.schools) ? snapshot.schools : [],
        partners: Array.isArray(snapshot.partners) ? snapshot.partners : [],
        users: Array.isArray(snapshot.users) ? snapshot.users : [],
        archivedUsers: Array.isArray(snapshot.archivedUsers) ? snapshot.archivedUsers : [],
      })
    },
    [queryClient],
  )

  /** Apply a full gallery snapshot returned by any API mutation. */
  const applySnapshot = useCallback(
    (snapshot: GallerySnapshot) => {
      queryClient.setQueryData(['admin', 'gallery'], snapshot)
      if (Array.isArray(snapshot.mediaLibrary)) setMediaLibrary(snapshot.mediaLibrary)
      if (Array.isArray(snapshot.archivedMedia)) setArchivedMedia(snapshot.archivedMedia)
      if (Array.isArray(snapshot.stories)) setStories(snapshot.stories)
      if (Array.isArray(snapshot.galleryCategories)) setGalleryCategories(snapshot.galleryCategories)
      if (Array.isArray(snapshot.storyCategories)) setStoryCategories(snapshot.storyCategories)
    },
    [queryClient],
  )

  // Hydrate gallery snapshot through TanStack Query cache; fall back to local dev bridge on failure.
  useEffect(() => {
    let cancelled = false
    queryClient
      .fetchQuery({
        queryKey: ['admin', 'gallery'],
        queryFn: () => api.getGallery(),
        staleTime: 2 * 60 * 1000,
      })
      .then((snapshot) => {
        if (cancelled) return
        applySnapshot(snapshot)
      })
      .catch(() => {
        // API unavailable — static demo data already in state; fall back to local bridge in DEV
        if (!import.meta.env.DEV) return
        void loadLocalGalleryState().then((local) => {
          if (cancelled || !local) return
          if (Array.isArray(local.mediaLibrary)) setMediaLibrary(local.mediaLibrary)
          if (Array.isArray(local.archivedMedia)) setArchivedMedia(local.archivedMedia)
          if (Array.isArray(local.stories)) setStories(local.stories)
          if (Array.isArray(local.galleryCategories)) setGalleryCategories(local.galleryCategories)
          if (Array.isArray(local.storyCategories)) setStoryCategories(local.storyCategories)
        })
      })
      .finally(() => {
        if (!cancelled) setApiHydrated(true)
      })
    return () => {
      cancelled = true
    }
  }, [queryClient, applySnapshot])

  // Mirror every admin mutation to the local dev bridge so the Public Gallery (:5174) also reflects changes.
  useEffect(() => {
    if (!import.meta.env.DEV || !apiHydrated) return
    const timer = window.setTimeout(() => {
      void saveLocalGalleryState({
        mediaLibrary,
        archivedMedia,
        stories,
        galleryCategories,
        storyCategories,
      })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [apiHydrated, mediaLibrary, archivedMedia, stories, galleryCategories, storyCategories])

  const liveStoryCatalog = stories.map(storyToLinkedCategoryItem)

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AD'

  useEffect(() => {
    if (!comingSoonNotice) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComingSoonNotice(null)
    }
    const onPointerDown = (e: MouseEvent) => {
      if (noticeRef.current && !noticeRef.current.contains(e.target as Node)) {
        setComingSoonNotice(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.body.style.overflow = prevOverflow
    }
  }, [comingSoonNotice])

  function handleSelectComingSoon(label: string, anchor: NoticeAnchor | null) {
    setComingSoonNotice({
      id: Date.now(),
      label,
      anchor,
    })
  }

  function handleAddUploadedMedia(submissions: UploadedMediaSubmission[]) {
    if (submissions.length === 0) return
    const newItems = submissions.map((s) => s.item)
    setMediaLibrary((prev) => [...newItems, ...prev])

    // Group new items by assigned categories (supporting multiple categories per item)
    const byCategory = new Map<string, LinkedCategoryItem[]>()
    for (const sub of submissions) {
      const assignedIds = sub.categoryIds && sub.categoryIds.length > 0
        ? sub.categoryIds
        : sub.categoryId
          ? [sub.categoryId]
          : []
      for (const catId of assignedIds) {
        const list = byCategory.get(catId) ?? []
        list.push(sub.item)
        byCategory.set(catId, list)
      }
    }

    if (byCategory.size > 0) {
      setGalleryCategories((prev) =>
        prev.map((cat) => {
          const additions = byCategory.get(cat.id)
          if (!additions || additions.length === 0) return cat
          const current = resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)
          const nextLinked = [...additions, ...current]
          return {
            ...cat,
            linkedItems: nextLinked,
            itemCount: nextLinked.length,
            updatedLabel: 'Just now',
          }
        }),
      )
    }

    const apiItems = submissions.map((sub) => {
      const catIds =
        sub.categoryIds && sub.categoryIds.length > 0
          ? sub.categoryIds
          : sub.categoryId
            ? [sub.categoryId]
            : []
      return {
        title: sub.item.hasTitle === false ? null : sub.item.title,
        hasTitle: sub.item.hasTitle ?? true,
        schoolName: sub.item.schoolName ?? null,
        caption: sub.item.summary,
        mediaType: sub.item.mediaType ?? ('image' as const),
        objectKey: sub.objectKey ?? sub.item.thumbnail,
        duration: sub.item.duration,
        fileSizeBytes: sub.item.fileSizeBytes ?? 1,
        visibility: sub.item.visibility ?? ('private' as const),
        uploadedAt: sub.item.date || new Date().toISOString().slice(0, 10),
        categoryIds: catIds,
        primaryCategoryId: sub.categoryId ?? catIds[0] ?? null,
      }
    })
    void api.createMedia(apiItems).then(applySnapshot).catch(() => {})
  }

  function handleUpdateMediaItem(
    id: string,
    patch: Partial<LinkedCategoryItem>,
    nextCategoryId?: string | null,
    nextCategoryIds?: string[],
  ) {
    let updatedRecord: LinkedCategoryItem | null = null

    setMediaLibrary((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item
        updatedRecord = { ...item, ...patch }
        return updatedRecord
      }),
    )

    // Sync updated metadata and category assignments across galleryCategories
    setGalleryCategories((prev) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)
        const existsHere = current.some((item) => item.id === id)

        // Multiple category assignments takes priority if supplied
        if (nextCategoryIds !== undefined) {
          const shouldBeHere = nextCategoryIds.includes(cat.id)
          if (shouldBeHere) {
            const targetItem =
              updatedRecord ??
              mediaLibrary.find((m) => m.id === id) ??
              current.find((m) => m.id === id)
            if (!targetItem) return cat
            const nextLinked = existsHere
              ? current.map((item) => (item.id === id ? { ...item, ...patch } : item))
              : [targetItem, ...current]
            return {
              ...cat,
              linkedItems: nextLinked,
              itemCount: nextLinked.length,
              updatedLabel: 'Just now',
            }
          }
          if (existsHere) {
            const remaining = current.filter((item) => item.id !== id)
            return {
              ...cat,
              linkedItems: remaining,
              itemCount: remaining.length,
              updatedLabel: 'Just now',
            }
          }
          return cat
        }

        if (nextCategoryId !== undefined) {
          // Explicit single category assignment / reassignment / untagging
          if (cat.id === nextCategoryId) {
            const targetItem =
              updatedRecord ??
              mediaLibrary.find((m) => m.id === id) ??
              current.find((m) => m.id === id)
            if (!targetItem) return cat
            const nextLinked = existsHere
              ? current.map((item) => (item.id === id ? { ...item, ...patch } : item))
              : [targetItem, ...current]
            return {
              ...cat,
              linkedItems: nextLinked,
              itemCount: nextLinked.length,
              updatedLabel: 'Just now',
            }
          }

          if (existsHere) {
            const remaining = current.filter((item) => item.id !== id)
            return {
              ...cat,
              linkedItems: remaining,
              itemCount: remaining.length,
              updatedLabel: 'Just now',
            }
          }

          return cat
        }

        // Only metadata updated (keep existing category link)
        if (!existsHere) return cat
        return {
          ...cat,
          linkedItems: current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }
      }),
    )

    const resolvedCatIds =
      nextCategoryIds !== undefined
        ? nextCategoryIds
        : nextCategoryId !== undefined
          ? nextCategoryId
            ? [nextCategoryId]
            : []
          : undefined

    void api
      .updateMedia(id, {
        title: patch.hasTitle === false ? null : patch.title,
        hasTitle: patch.hasTitle,
        schoolName: patch.schoolName !== undefined ? patch.schoolName || null : undefined,
        caption: patch.summary,
        visibility: patch.visibility,
        uploadedAt: patch.date,
        categoryIds: resolvedCatIds,
        primaryCategoryId: nextCategoryId,
      })
      .then(applySnapshot)
      .catch(() => {})
  }

  function handleBatchUpdateMediaVisibility(ids: string[], visibility: MediaVisibility) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    setMediaLibrary((prev) =>
      prev.map((item) => (idSet.has(item.id) ? { ...item, visibility } : item)),
    )
    setGalleryCategories((prev) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)
        if (!current.some((item) => idSet.has(item.id))) return cat
        return {
          ...cat,
          linkedItems: current.map((item) =>
            idSet.has(item.id) ? { ...item, visibility } : item,
          ),
        }
      }),
    )
    void api.batchUpdateVisibility(ids, visibility).then(applySnapshot).catch(() => {})
  }

  async function handleArchiveMediaItems(ids: string[]) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    const nowIso = new Date().toISOString()
    const targets = mediaLibrary.filter((item) => idSet.has(item.id))
    setMediaLibrary((prev) => prev.filter((item) => !idSet.has(item.id)))
    if (targets.length > 0) {
      setArchivedMedia((prev) => [
        ...targets.map((item) => ({ ...item, archivedAt: nowIso })),
        ...prev.filter((item) => !idSet.has(item.id)),
      ])
    }
    setGalleryCategories((prev) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)
        if (!current.some((item) => idSet.has(item.id))) return cat
        const remaining = current.filter((item) => !idSet.has(item.id))
        return {
          ...cat,
          linkedItems: remaining,
          itemCount: remaining.length,
          updatedLabel: 'Just now',
        }
      }),
    )
    const snapshot = await api.archiveMedia(ids)
    applySnapshot(snapshot)
  }

  async function handleRestoreMediaItems(ids: string[]) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    const restoring = archivedMedia
      .filter((item) => idSet.has(item.id))
      .map((item) => ({ ...item, archivedAt: null }))
    if (restoring.length > 0) {
      setArchivedMedia((prev) => prev.filter((item) => !idSet.has(item.id)))
      setMediaLibrary((prev) => [...restoring, ...prev.filter((item) => !idSet.has(item.id))])
    }
    const snapshot = await api.restoreMedia(ids)
    applySnapshot(snapshot)
  }

  async function handleDeleteMediaItems(ids: string[]) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    setMediaLibrary((prev) => prev.filter((item) => !idSet.has(item.id)))
    setArchivedMedia((prev) => prev.filter((item) => !idSet.has(item.id)))
    setGalleryCategories((prev) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, 'gallery', mediaLibrary)
        if (!current.some((item) => idSet.has(item.id))) return cat
        const remaining = current.filter((item) => !idSet.has(item.id))
        return {
          ...cat,
          linkedItems: remaining,
          itemCount: remaining.length,
          updatedLabel: 'Just now',
        }
      }),
    )
    const snapshot = await api.deleteMedia(ids)
    applySnapshot(snapshot)
  }

  async function handleCreateStory(story: StoryRecord) {
    const res = await api.createStory(story)
    applySnapshot(res)
  }

  async function handleUpdateStory(id: string, patch: Partial<StoryRecord>) {
    const res = await api.updateStory(id, patch)
    applySnapshot(res)
  }

  function handleToggleStoryVisibility(id: string, nextVisibility: StoryVisibility) {
    setStories((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              visibility: nextVisibility,
              updatedAt: new Date().toISOString().slice(0, 10),
              updatedLabel: 'Just now',
            }
          : s,
      ),
    )
    void handleUpdateStory(id, { visibility: nextVisibility }).catch(() => {})
  }

  function handleDeleteStory(id: string) {
    setStories((prev) => prev.filter((s) => s.id !== id))
    setStoryCategories((prev) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, 'stories', liveStoryCatalog)
        if (!current.some((item) => item.id === id)) return cat
        const remaining = current.filter((item) => item.id !== id)
        return {
          ...cat,
          linkedItems: remaining,
          itemCount: remaining.length,
          updatedLabel: 'Just now',
        }
      }),
    )
    void api.deleteStory(id).then(applySnapshot).catch(() => {})
  }

  function handleCreateCategory({
    name,
    color,
    scope,
  }: {
    name: string
    color: string
    scope: CategoryScope
  }) {
    const todayIso = new Date().toISOString().slice(0, 10)
    const next: CategoryRecord = {
      id: `${scope}-${Date.now()}`,
      name,
      slug: toCategorySlug(name),
      color,
      itemCount: 0,
      visibility: 'public',
      createdAt: todayIso,
      updatedLabel: 'Just now',
      linkedItems: [],
    }
    if (scope === 'gallery') {
      setGalleryCategories((prev) => [next, ...prev])
    } else {
      setStoryCategories((prev) => [next, ...prev])
    }
    void api.createCategory(scope, name, color).then(applySnapshot).catch(() => {})
  }

  function handleUpdateCategory(
    scope: CategoryScope,
    id: string,
    patch: Partial<Pick<CategoryRecord, 'name' | 'color' | 'visibility'>>,
  ) {
    const updater = (prev: CategoryRecord[]) =>
      prev.map((cat) => {
        if (cat.id !== id) return cat
        const nextName = patch.name !== undefined ? patch.name.trim() : cat.name
        return {
          ...cat,
          ...patch,
          name: nextName,
          slug: patch.name !== undefined ? toCategorySlug(nextName) : cat.slug,
          updatedLabel: 'Just now',
        }
      })

    if (scope === 'gallery') {
      setGalleryCategories(updater)
    } else {
      setStoryCategories(updater)
    }
    void api
      .updateCategory(id, {
        name: patch.name,
        color: patch.color,
        visibility: patch.visibility,
      })
      .then(applySnapshot)
      .catch(() => {})
  }

  function handleLinkCategoryItems(scope: CategoryScope, categoryId: string, itemIds: string[]) {
    if (itemIds.length === 0) return
    const catalog = scope === 'gallery' ? mediaLibrary : liveStoryCatalog
    const additions = itemIds
      .map((itemId) => catalog.find((item) => item.id === itemId))
      .filter((item): item is LinkedCategoryItem => Boolean(item))

    if (additions.length === 0) return
    const assignedIdSet = new Set(additions.map((item) => item.id))

    const updater = (prev: CategoryRecord[]) =>
      prev.map((cat) => {
        const current = resolveCategoryLinkedItems(cat, scope, catalog)

        if (cat.id === categoryId) {
          const existingIds = new Set(current.map((item) => item.id))
          const uniqueNew = additions.filter((item) => !existingIds.has(item.id))
          if (uniqueNew.length === 0) return cat
          const nextLinked = [...uniqueNew, ...current]
          return {
            ...cat,
            linkedItems: nextLinked,
            itemCount: nextLinked.length,
            updatedLabel: 'Just now',
          }
        }

        const hadAssigned = current.some((item) => assignedIdSet.has(item.id))
        if (!hadAssigned) return cat
        const remaining = current.filter((item) => !assignedIdSet.has(item.id))
        return {
          ...cat,
          linkedItems: remaining,
          itemCount: remaining.length,
          updatedLabel: 'Just now',
        }
      })

    if (scope === 'gallery') {
      setGalleryCategories(updater)
      for (const item of additions) {
        const nextCatIds = [...new Set([...(item.categoryIds ?? []), categoryId])]
        void api
          .updateMedia(item.id, {
            categoryIds: nextCatIds,
            primaryCategoryId: item.primaryCategoryId ?? categoryId,
          })
          .then(applySnapshot)
          .catch(() => {})
      }
    } else {
      setStoryCategories(updater)
      setStories((prev) =>
        prev.map((story) =>
          assignedIdSet.has(story.id)
            ? { ...story, categoryId, updatedLabel: 'Just now' }
            : story,
        ),
      )
      for (const item of additions) {
        void api.updateStory(item.id, { categoryId }).then(applySnapshot).catch(() => {})
      }
    }
  }

  function handleUnlinkCategoryItem(scope: CategoryScope, categoryId: string, itemId: string) {
    const catalog = scope === 'gallery' ? mediaLibrary : liveStoryCatalog
    const updater = (prev: CategoryRecord[]) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat
        const current = resolveCategoryLinkedItems(cat, scope, catalog)
        const nextLinked = current.filter((item) => item.id !== itemId)
        return {
          ...cat,
          linkedItems: nextLinked,
          itemCount: nextLinked.length,
          updatedLabel: 'Just now',
        }
      })

    if (scope === 'gallery') {
      setGalleryCategories(updater)
      const target = mediaLibrary.find((m) => m.id === itemId)
      if (target) {
        const nextCatIds = (target.categoryIds ?? []).filter((cid) => cid !== categoryId)
        void api
          .updateMedia(itemId, {
            categoryIds: nextCatIds,
            primaryCategoryId:
              target.primaryCategoryId === categoryId ? (nextCatIds[0] ?? null) : target.primaryCategoryId,
          })
          .then(applySnapshot)
          .catch(() => {})
      }
    } else {
      setStoryCategories(updater)
      setStories((prev) =>
        prev.map((story) =>
          story.id === itemId && story.categoryId === categoryId
            ? { ...story, categoryId: null, updatedLabel: 'Just now' }
            : story,
        ),
      )
      void api.updateStory(itemId, { categoryId: null }).then(applySnapshot).catch(() => {})
    }
  }

  function handleDeleteCategory(scope: CategoryScope, id: string) {
    if (scope === 'gallery') {
      setGalleryCategories((prev) => prev.filter((c) => c.id !== id))
    } else {
      setStoryCategories((prev) => prev.filter((c) => c.id !== id))
      setStories((prev) =>
        prev.map((story) => (story.categoryId === id ? { ...story, categoryId: null } : story)),
      )
    }
    void api.deleteCategory(id).then(applySnapshot).catch(() => {})
  }

  const [signOutModalOpen, setSignOutModalOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function handleConfirmSignOut() {
    setIsSigningOut(true)
    try {
      await logout()
      setSignOutModalOpen(false)
      navigate('/login', { replace: true })
    } finally {
      setIsSigningOut(false)
    }
  }

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174'
  const isProfileRoute = location.pathname.startsWith('/profile')
  const isAuditRoute = location.pathname.startsWith('/audit')
  const isDirectoryRoute = location.pathname.startsWith('/directory')
  const isDirectoryDistrictDetailRoute = location.pathname.startsWith('/directory/districts/')
  const isDirectoryDistrictsRoute = location.pathname === '/directory/districts'
  const isDirectoryPartnersRoute = location.pathname.startsWith('/directory/partners')
  const isDirectoryUsersRoute = location.pathname.startsWith('/directory/users')
  const isCategoriesRoute = location.pathname.startsWith('/gallery/categories')
  const isStorySubRoute = location.pathname.startsWith('/gallery/stories/')
  const isStoriesRoute = location.pathname === '/gallery/stories'
  const isUploadRoute = location.pathname.startsWith('/gallery/upload')
  const isStudioRoute = isUploadRoute || isStorySubRoute
  const hideSearchTopbar = isStudioRoute || isProfileRoute
  const isMediaRoute =
    !isProfileRoute &&
    !isAuditRoute &&
    !isDirectoryRoute &&
    !isCategoriesRoute &&
    !isStoriesRoute &&
    !isStudioRoute

  const routeMeta = isAuditRoute
    ? {
        placeholder: 'Search by person, action, or section...',
        actionLabel: 'Download Report',
        actionIcon: 'download' as const,
        actionTo: '/audit',
      }
    : isDirectoryDistrictDetailRoute
      ? {
          placeholder: 'Search schools in this district...',
          actionLabel: 'Add School',
          actionIcon: 'plus' as const,
          actionTo: location.pathname,
        }
      : isDirectoryDistrictsRoute
      ? {
          placeholder: 'Search Western Region districts...',
          actionLabel: 'Add District',
          actionIcon: 'plus' as const,
          actionTo: '/directory/districts',
        }
      : isDirectoryPartnersRoute
        ? {
            placeholder: 'Search sponsors & partners...',
            actionLabel: 'Add Partner',
            actionIcon: 'plus' as const,
            actionTo: '/directory/partners',
          }
        : isDirectoryUsersRoute
          ? {
              placeholder: 'Search users by name, email, or role...',
              actionLabel: 'Add User',
              actionIcon: 'plus' as const,
              actionTo: '/directory/users',
            }
          : isDirectoryRoute
            ? {
                placeholder: 'Search partner schools or communities...',
                actionLabel: 'Add School',
                actionIcon: 'plus' as const,
                actionTo: '/directory/schools',
              }
            : isStoriesRoute
              ? {
                  placeholder: 'Search transformation stories...',
                  actionLabel: 'New Story',
                  actionIcon: 'plus' as const,
                  actionTo: '/gallery/stories/new',
                }
              : isCategoriesRoute
                ? {
                    placeholder: 'Search gallery & story categories...',
                    actionLabel: 'Add Category',
                    actionIcon: 'plus' as const,
                    actionTo: '/gallery/categories',
                  }
                : {
                    placeholder: 'Search gallery photos & videos...',
                    actionLabel: 'Upload Media',
                    actionIcon: 'plus' as const,
                    actionTo: '/gallery/upload',
                  }

  const filterCapabilities: TopbarFilterCapabilities | undefined = isAuditRoute
    ? {
        showVisibility: false,
        showYear: true,
        showDate: true,
        sortOptions: [
          { key: 'newest', label: 'Newest' },
          { key: 'oldest', label: 'Oldest' },
        ],
      }
    : isDirectoryPartnersRoute
      ? {
          showVisibility: true,
          showYear: false,
          showDate: false,
          sortOptions: [
            { key: 'newest', label: 'Newest' },
            { key: 'oldest', label: 'Oldest' },
            { key: 'title', label: 'A–Z' },
          ],
        }
      : isDirectoryRoute
        ? {
            showVisibility: false,
            showYear: false,
            showDate: false,
            sortOptions: [
              { key: 'newest', label: 'Newest' },
              { key: 'oldest', label: 'Oldest' },
              { key: 'title', label: 'A–Z' },
            ],
          }
        : undefined

  function handlePrimaryTopbarAction() {
    if (isDirectoryRoute || isAuditRoute) {
      directoryPrimaryActionRef.current?.()
      return
    }
    if (isMediaRoute) {
      navigate('/gallery/upload')
      return
    }
    if (isStoriesRoute) {
      navigate('/gallery/stories/new')
      return
    }
    navigate(routeMeta.actionTo)
  }

  const anchoredTop =
    comingSoonNotice?.anchor && typeof window !== 'undefined'
      ? Math.max(76, Math.min(comingSoonNotice.anchor.top - 52, window.innerHeight - 156))
      : undefined

  return (
    <div className="flex min-h-dvh bg-[#f4f7fc] text-[#17243a]">
      <AdminSidebar
        collapsed={sidebarCollapsed}
        mobileExpanded={mobileExpanded}
        publicSiteUrl={publicSiteUrl}
        onToggleCollapse={() => {
          setComingSoonNotice(null)
          setSidebarCollapsed((prev) => !prev)
        }}
        onOpenMobileExpanded={() => {
          setComingSoonNotice(null)
          setMobileExpanded(true)
        }}
        onCloseMobileExpanded={() => setMobileExpanded(false)}
        onSelectComingSoon={handleSelectComingSoon}
        onSignOut={() => setSignOutModalOpen(true)}
      />

      {/* Main Content Shell with Gallery-Style Soft-Fade Sticky Topbar */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#f4f7fc]">
        {!hideSearchTopbar && (
          <AdminTopbar
            placeholder={routeMeta.placeholder}
            searchQuery={searchQuery}
            filters={filters}
            filterCapabilities={filterCapabilities}
            actionLabel={routeMeta.actionLabel}
            actionIcon={routeMeta.actionIcon}
            userInitials={initials}
            userAvatarUrl={user?.avatarUrl ?? null}
            userLabel={user?.email ?? user?.name ?? 'Administrator'}
            isPreviewMode={isPreviewMode}
            statsOpen={statsOpen}
            addCategoryConfig={
              isCategoriesRoute
                ? {
                    scope: categoryScope,
                    existingCategories:
                      categoryScope === 'gallery' ? galleryCategories : storyCategories,
                    onCreateCategory: handleCreateCategory,
                  }
                : undefined
            }
            onToggleStats={() => setStatsOpen((prev) => !prev)}
            onSearchChange={setSearchQuery}
            onApplyFilters={setFilters}
            onQuickPatchFilters={setFilters}
            onResetAllFilters={() => setFilters(DEFAULT_ADMIN_FILTERS)}
            onPrimaryAction={handlePrimaryTopbarAction}
          />
        )}

        <main
          className={
            isStudioRoute
              ? 'flex min-h-0 flex-1 flex-col'
              : isProfileRoute
                ? 'mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-9'
                : 'mx-auto w-full max-w-[1440px] flex-1 px-3 pt-3 pb-10 sm:px-6 lg:px-9'
          }
        >
          <Outlet
            context={
              {
                searchQuery,
                filters,
                statsOpen,
                setFilters,
                resetFilters: () => {
                  setSearchQuery('')
                  setFilters(DEFAULT_ADMIN_FILTERS)
                },
                categoryScope,
                setCategoryScope,
                mediaLibrary,
                archivedMedia,
                addUploadedMedia: handleAddUploadedMedia,
                updateMediaItem: handleUpdateMediaItem,
                batchUpdateMediaVisibility: handleBatchUpdateMediaVisibility,
                archiveMediaItems: handleArchiveMediaItems,
                restoreMediaItems: handleRestoreMediaItems,
                deleteMediaItems: handleDeleteMediaItems,
                stories,
                createStory: handleCreateStory,
                updateStory: handleUpdateStory,
                toggleStoryVisibility: handleToggleStoryVisibility,
                deleteStory: handleDeleteStory,
                galleryCategories,
                storyCategories,
                updateCategory: handleUpdateCategory,
                linkCategoryItems: handleLinkCategoryItems,
                unlinkCategoryItem: handleUnlinkCategoryItem,
                deleteCategory: handleDeleteCategory,
                directory,
                directoryLoading,
                applyDirectorySnapshot,
                registerDirectoryAction,
              } satisfies AdminOutletContext
            }
          />
        </main>
      </div>

      {/* Focused NoticeCallout with Dimmed Outside-Click Backdrop */}
      {comingSoonNotice && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setComingSoonNotice(null)}
            className="bs-overlay-enter fixed inset-0 z-[45] bg-[#0b1220]/30 backdrop-blur-[1.5px]"
          />

          <div
            ref={noticeRef}
            style={
              comingSoonNotice.anchor && anchoredTop !== undefined
                ? {
                    top: `${anchoredTop}px`,
                    left: `${comingSoonNotice.anchor.left}px`,
                    maxWidth: `min(340px, calc(100vw - ${comingSoonNotice.anchor.left + 16}px))`,
                  }
                : undefined
            }
            className={
              comingSoonNotice.anchor
                ? 'fixed z-50 w-full'
                : 'fixed inset-x-4 top-20 z-50 mx-auto max-w-[360px]'
            }
          >
            <NoticeCallout
              key={comingSoonNotice.id}
              title={`${comingSoonNotice.label} — Coming Soon`}
              arrowPosition={comingSoonNotice.anchor ? 'left-center' : 'none'}
              tone="blue"
              onDismiss={() => setComingSoonNotice(null)}
            >
              The <strong>{comingSoonNotice.label}</strong> module will be implemented soon. Stay
              right here in the active modules while we build it out.
            </NoticeCallout>
          </div>
        </>
      )}

      <ConfirmationModal
        open={signOutModalOpen}
        variant="danger"
        icon={LogOut}
        title="Sign out?"
        description="You'll be returned to the sign-in screen. Any unsaved work will be lost."
        confirmLabel={isSigningOut ? 'Signing out…' : 'Sign out'}
        cancelLabel="Cancel"
        isConfirming={isSigningOut}
        onConfirm={handleConfirmSignOut}
        onClose={() => setSignOutModalOpen(false)}
      />
    </div>
  )
}

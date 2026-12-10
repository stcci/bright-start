import type {
  CategoryRecord,
  LinkedCategoryItem,
} from '@/modules/gallery/galleryCategoriesData'
import type { StoryRecord } from '@/modules/gallery/galleryStoriesData'

export interface LocalGallerySyncPayload {
  initialized?: boolean
  updatedAt?: number
  mediaLibrary?: LinkedCategoryItem[]
  archivedMedia?: LinkedCategoryItem[]
  stories?: StoryRecord[]
  galleryCategories?: CategoryRecord[]
  storyCategories?: CategoryRecord[]
}

/**
 * Persists an uploaded image or video file into `public/_local-uploads/` during local dev
 * so both the Admin Portal (:5175) and Public Gallery (:5174) serve the exact same file.
 * Returns null in production builds or if the dev bridge isn't reachable.
 */
export async function persistLocalUploadFile(file: File): Promise<string | null> {
  if (!import.meta.env.DEV) return null
  try {
    const res = await fetch('/__local-gallery/upload', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { ok?: boolean; url?: string }
    return data.ok && typeof data.url === 'string' ? data.url : null
  } catch {
    return null
  }
}

export async function loadLocalGalleryState(): Promise<LocalGallerySyncPayload | null> {
  if (!import.meta.env.DEV) return null
  try {
    const res = await fetch('/__local-gallery/state', { cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as LocalGallerySyncPayload
    if (!data.initialized) return null
    return data
  } catch {
    return null
  }
}

export async function saveLocalGalleryState(payload: {
  mediaLibrary: LinkedCategoryItem[]
  archivedMedia?: LinkedCategoryItem[]
  stories: StoryRecord[]
  galleryCategories: CategoryRecord[]
  storyCategories: CategoryRecord[]
}): Promise<void> {
  if (!import.meta.env.DEV) return
  try {
    await fetch('/__local-gallery/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    // Ignore local bridge errors cleanly
  }
}

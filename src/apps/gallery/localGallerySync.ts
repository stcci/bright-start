import { DISTRICTS } from '@/data/brightstart'
import type {
  GalleryCustomCategory,
  GalleryPhotoItem,
  GalleryPillarFilter,
  JourneyStoryItem,
} from '@/apps/gallery/galleryData'

interface SyncedMediaItem {
  id: string
  title: string
  hasTitle?: boolean
  schoolName?: string
  subtitle?: string
  districtShort?: string
  date?: string
  thumbnail: string
  videoUrl?: string
  mediaType?: 'image' | 'video'
  duration?: string
  visibility?: 'public' | 'private'
  summary?: string
}

interface SyncedCategoryRecord {
  id: string
  name: string
  slug: string
  color: string
  scope: 'gallery' | 'stories'
  visibility: 'public' | 'private'
  linkedItems?: SyncedMediaItem[]
}

interface SyncedStoryPhoto {
  id: string
  img: string
  caption: string
  date?: string
}

interface SyncedStoryRecord {
  id: string
  title: string
  categoryId: string | null
  schoolName: string
  community: string
  districtShort: string
  pillar: string
  beforeDate: string
  afterDate: string
  updatedAt?: string
  visibility: 'public' | 'private'
  beforeImages: SyncedStoryPhoto[]
  afterImages: SyncedStoryPhoto[]
  beforeSummary: string
  afterSummary: string
  beforeStory: string
  intervention: string
  afterStory: string
  impactMetric?: string
  quote?: {
    text: string
    author: string
    role: string
  }
}

export interface LocalSyncedGallerySnapshot {
  initialized?: boolean
  updatedAt?: number
  mediaLibrary?: SyncedMediaItem[]
  stories?: SyncedStoryRecord[]
  galleryCategories?: SyncedCategoryRecord[]
  storyCategories?: SyncedCategoryRecord[]
}

const DEFAULT_DISTRICT = DISTRICTS[0]

function resolveDistrict(districtShort?: string, schoolName?: string) {
  if (schoolName) {
    const bySchool = DISTRICTS.find((d) =>
      d.schools.some((s) => s.name.toLowerCase() === schoolName.toLowerCase()),
    )
    if (bySchool) return bySchool
  }
  if (districtShort) {
    const norm = districtShort.trim().toLowerCase()
    const byShort = DISTRICTS.find(
      (d) => d.short.toLowerCase() === norm || d.key.toLowerCase() === norm,
    )
    if (byShort) return byShort
  }
  return DEFAULT_DISTRICT
}

function resolvePillarKey(pillar: string): Exclude<GalleryPillarFilter, 'all'> {
  const lower = pillar.toLowerCase()
  if (lower.includes('teacher') || lower.includes('capacity')) return 'training'
  if (lower.includes('infra') || lower.includes('lab')) return 'infrastructure'
  if (lower.includes('event') || lower.includes('outreach')) return 'events'
  return 'stem'
}

function resolveIsoDate(raw?: string): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  return new Date().toISOString().slice(0, 10)
}

export function mapSyncedMediaToGalleryItems(
  snapshot: LocalSyncedGallerySnapshot,
): GalleryPhotoItem[] {
  const mediaList = snapshot.mediaLibrary ?? []
  const galleryCats = snapshot.galleryCategories ?? []

  // Build itemId -> assigned public gallery category slug
  const itemToCategorySlug = new Map<string, string>()
  for (const cat of galleryCats) {
    if (cat.visibility === 'private') continue
    for (const linked of cat.linkedItems ?? []) {
      if (!itemToCategorySlug.has(linked.id)) {
        itemToCategorySlug.set(linked.id, cat.slug)
      }
    }
  }

  return mediaList
    .filter((item) => item.visibility !== 'private')
    .filter((item) => Boolean(item.thumbnail) && !item.thumbnail.startsWith('blob:'))
    .map((item) => {
      const district = resolveDistrict(item.districtShort, item.schoolName)
      const schoolEntry = item.schoolName
        ? district.schools.find((s) => s.name.toLowerCase() === item.schoolName?.toLowerCase())
        : undefined
      const uploadedAt = resolveIsoDate(item.date)
      const year = uploadedAt.slice(0, 4)
      const assignedSlug = itemToCategorySlug.get(item.id)
      const category = assignedSlug ?? (item.schoolName ? 'schools' : 'workshop')

      return {
        id: item.id,
        title: item.title,
        schoolName: item.schoolName,
        cardTitle: item.hasTitle !== false ? item.title : undefined,
        subtitle: item.subtitle || `${district.short} • Media Library`,
        community: schoolEntry?.community ?? district.capital,
        districtKey: district.key,
        districtShort: item.districtShort || district.short,
        districtName: district.name,
        districtLogo: district.logo,
        districtAccent: district.accent,
        category,
        mediaType: item.mediaType === 'video' ? 'video' : 'image',
        duration: item.duration,
        pillar: assignedSlug === 'workshop' ? 'training' : 'stem',
        uploadedAt,
        img: item.thumbnail,
        videoUrl: item.videoUrl && !item.videoUrl.startsWith('blob:') ? item.videoUrl : undefined,
        caption: item.summary || item.title,
        year,
      }
    })
}

export function mapSyncedGalleryCategories(
  snapshot: LocalSyncedGallerySnapshot,
): GalleryCustomCategory[] | null {
  if (!snapshot.galleryCategories) return null
  return snapshot.galleryCategories
    .filter((cat) => cat.visibility !== 'private')
    .map((cat) => ({
      slug: cat.slug,
      label: cat.name,
      accentColor: cat.color,
    }))
}

export function mapSyncedStoriesToJourneyItems(
  snapshot: LocalSyncedGallerySnapshot,
): JourneyStoryItem[] | null {
  if (!snapshot.stories) return null
  const storyCats = new Map((snapshot.storyCategories ?? []).map((c) => [c.id, c]))

  return snapshot.stories
    .filter((story) => story.visibility !== 'private')
    .filter((story) => story.beforeImages.length > 0 && story.afterImages.length > 0)
    .map((story) => {
      const district = resolveDistrict(story.districtShort, story.schoolName)
      const categoryObj = story.categoryId ? storyCats.get(story.categoryId) : undefined
      const uploadedAt = resolveIsoDate(story.updatedAt)
      const validBefore = story.beforeImages.filter((p) => p.img && !p.img.startsWith('blob:'))
      const validAfter = story.afterImages.filter((p) => p.img && !p.img.startsWith('blob:'))
      const beforeImages = validBefore.length > 0 ? validBefore : story.beforeImages
      const afterImages = validAfter.length > 0 ? validAfter : story.afterImages

      return {
        id: story.id,
        title: story.title,
        storyCategory: categoryObj?.name ?? 'General',
        schoolName: story.schoolName,
        community: story.community || district.capital,
        districtKey: district.key,
        districtShort: story.districtShort || district.short,
        districtName: district.name,
        districtLogo: district.logo,
        pillar: story.pillar,
        pillarKey: resolvePillarKey(story.pillar),
        uploadedAt,
        year: uploadedAt.slice(0, 4),
        beforeImg: beforeImages[0]?.img ?? '/teach.png',
        afterImg: afterImages[0]?.img ?? '/STEM.jpg',
        beforeImages: beforeImages.map((p) => ({
          img: p.img,
          caption: p.caption,
          date: p.date,
        })),
        afterImages: afterImages.map((p) => ({
          img: p.img,
          caption: p.caption,
          date: p.date,
        })),
        beforeDate: story.beforeDate,
        afterDate: story.afterDate,
        beforeSummary: story.beforeSummary,
        afterSummary: story.afterSummary,
        beforeStory: story.beforeStory,
        intervention: story.intervention,
        afterStory: story.afterStory,
        impactMetric: story.impactMetric,
        quote: story.quote,
      }
    })
}

export async function fetchLocalSyncedGallerySnapshot(): Promise<LocalSyncedGallerySnapshot | null> {
  if (!import.meta.env.DEV) return null
  try {
    const res = await fetch('/__local-gallery/state', { cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as LocalSyncedGallerySnapshot
    if (!data.initialized) return null
    return data
  } catch {
    return null
  }
}

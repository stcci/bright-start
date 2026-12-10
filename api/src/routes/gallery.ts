import { Hono } from 'hono'
import { and, asc, desc, eq, inArray, isNotNull, isNull, or } from 'drizzle-orm'
import { z } from 'zod'
import {
  categories,
  districts,
  impactStories,
  mediaAssets,
  mediaCategoryLinks,
  partners,
  schools,
  storyPhotos,
} from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from '../lib/audit.ts'
import { db, ensureArchiveSchema } from '../lib/db.ts'
import { sendCachedJson } from '../lib/httpCache.ts'
import { deleteObject, resolveGalleryPublicUrl } from '../lib/s3.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'

export const galleryRoutes = new Hono<{ Variables: AuthVariables }>()

function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function toObjectKey(input: string): string {
  const trimmed = input.trim()
  const base = env.s3GalleryPublicUrl.replace(/\/$/, '')
  if (trimmed.startsWith(`${base}/`)) {
    return trimmed.slice(base.length + 1)
  }
  if (trimmed.startsWith('/')) {
    return `legacy/${trimmed.slice(1)}`
  }
  return trimmed
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

function formatDuration(seconds: number | null): string | undefined {
  if (!seconds || seconds <= 0) return undefined
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

function parseDuration(label?: string): number | null {
  if (!label) return null
  const parts = label.split(':').map(Number)
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
    return parts[0] * 60 + parts[1]
  }
  return null
}

function relativeTimeLabel(date: Date): string {
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60_000)
  if (diffMins < 2) return 'Just now'
  if (diffMins < 60) return `${diffMins} mins ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours} hours ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 30) return `${diffDays} days ago`
  return date.toISOString().slice(0, 10)
}

async function resolveSchoolIdByName(schoolName?: string | null): Promise<string | null> {
  if (!schoolName?.trim()) return null
  const [row] = await db
    .select({ id: schools.id })
    .from(schools)
    .where(eq(schools.name, schoolName.trim()))
    .limit(1)
  return row?.id ?? null
}

async function buildGallerySnapshot(publicOnly: boolean) {
  await ensureArchiveSchema()

  const [districtRows, schoolRows, categoryRows, assetRows, linkRows, storyRows, photoRows] =
    await Promise.all([
      db.select().from(districts),
      db.select().from(schools),
      publicOnly
        ? db
            .select()
            .from(categories)
            .where(eq(categories.visibility, 'public'))
            .orderBy(asc(categories.sortOrder), desc(categories.createdAt))
        : db
            .select()
            .from(categories)
            .orderBy(asc(categories.sortOrder), desc(categories.createdAt)),
      publicOnly
        ? db
            .select()
            .from(mediaAssets)
            .where(and(eq(mediaAssets.visibility, 'public'), isNull(mediaAssets.archivedAt)))
            .orderBy(desc(mediaAssets.uploadedAt), desc(mediaAssets.createdAt))
        : db
            .select()
            .from(mediaAssets)
            .orderBy(desc(mediaAssets.uploadedAt), desc(mediaAssets.createdAt)),
      db.select().from(mediaCategoryLinks),
      publicOnly
        ? db
            .select()
            .from(impactStories)
            .where(eq(impactStories.visibility, 'public'))
            .orderBy(desc(impactStories.updatedAt))
        : db.select().from(impactStories).orderBy(desc(impactStories.updatedAt)),
      db
        .select()
        .from(storyPhotos)
        .orderBy(asc(storyPhotos.phase), asc(storyPhotos.sortOrder)),
    ])

  const districtMap = new Map(districtRows.map((d) => [d.id, d]))
  const schoolMap = new Map(schoolRows.map((s) => [s.id, s]))

  const linksByAsset = new Map<string, { categoryIds: string[]; primaryCategoryId: string | null }>()
  const visibleCategoryIds = new Set(categoryRows.map((c) => c.id))
  for (const link of linkRows) {
    if (!visibleCategoryIds.has(link.categoryId)) continue
    const entry = linksByAsset.get(link.assetId) ?? {
      categoryIds: [],
      primaryCategoryId: null,
    }
    entry.categoryIds.push(link.categoryId)
    if (link.isPrimary) entry.primaryCategoryId = link.categoryId
    linksByAsset.set(link.assetId, entry)
  }

  const mapAssetToMediaItem = (asset: (typeof assetRows)[number]) => {
    const school = asset.schoolId ? schoolMap.get(asset.schoolId) : undefined
    const district = school ? districtMap.get(school.districtId) : undefined
    const links = linksByAsset.get(asset.id)
    const deliveryUrl = resolveGalleryPublicUrl(asset.objectKey)
    const thumbUrl = asset.thumbnailKey
      ? resolveGalleryPublicUrl(asset.thumbnailKey)
      : deliveryUrl

    const isPlayableVideo =
      asset.mediaType === 'video' && /\.(mp4|webm|mov|m4v|ogg)$/i.test(asset.objectKey)

    return {
      id: asset.id,
      objectKey: asset.objectKey,
      title: asset.title ?? school?.name ?? 'Untitled Media',
      hasTitle: asset.title !== null,
      schoolName: school?.name,
      subtitle: school
        ? `${district?.shortName ?? ''} • ${school.community}`.replace(/^ • /, '')
        : 'Western Region',
      districtShort: district?.shortName ?? '',
      date: asset.uploadedAt,
      archivedAt: asset.archivedAt ? asset.archivedAt.toISOString() : null,
      thumbnail: asset.mediaType === 'video' ? thumbUrl : deliveryUrl,
      videoUrl: isPlayableVideo ? deliveryUrl : undefined,
      mediaType: asset.mediaType as 'image' | 'video',
      duration: formatDuration(asset.durationSeconds),
      visibility: asset.visibility as 'public' | 'private',
      fileSizeBytes: asset.fileSizeBytes,
      fileSizeLabel: formatFileSize(asset.fileSizeBytes),
      aspectClass: 'aspect-[4/3]',
      summary: asset.caption ?? '',
      categoryIds: links?.categoryIds ?? [],
      primaryCategoryId: links?.primaryCategoryId ?? links?.categoryIds[0] ?? null,
    }
  }

  const mediaLibrary = assetRows.filter((a) => !a.archivedAt).map(mapAssetToMediaItem)
  const archivedMedia = publicOnly
    ? []
    : [...assetRows.filter((a) => Boolean(a.archivedAt))]
        .sort((a, b) => (b.archivedAt?.getTime() ?? 0) - (a.archivedAt?.getTime() ?? 0))
        .map(mapAssetToMediaItem)

  const mediaById = new Map(mediaLibrary.map((m) => [m.id, m]))

  const photosByStory = new Map<
    string,
    {
      before: Array<{ id: string; img: string; caption: string; date?: string; isCover: boolean }>
      after: Array<{ id: string; img: string; caption: string; date?: string; isCover: boolean }>
    }
  >()
  for (const p of photoRows) {
    const bucket = photosByStory.get(p.storyId) ?? { before: [], after: [] }
    const photoItem = {
      id: p.id,
      img: resolveGalleryPublicUrl(p.objectKey),
      caption: p.caption ?? '',
      date: p.dateLabel ?? undefined,
      isCover: p.isCover,
    }
    if (p.phase === 'before') {
      bucket.before.push(photoItem)
    } else {
      bucket.after.push(photoItem)
    }
    photosByStory.set(p.storyId, bucket)
  }

  const categoryById = new Map(categoryRows.map((c) => [c.id, c]))

  const stories = storyRows.map((s) => {
    const school = s.schoolId ? schoolMap.get(s.schoolId) : undefined
    const district = school ? districtMap.get(school.districtId) : undefined
    const photos = photosByStory.get(s.id) ?? { before: [], after: [] }
    const cat = s.categoryId ? categoryById.get(s.categoryId) : undefined

    return {
      id: s.id,
      title: s.title,
      categoryId: s.categoryId,
      pillar: cat?.name ?? 'Teaching & Learning Materials',
      schoolName: school?.name ?? '',
      districtShort: district?.shortName ?? '',
      community: school?.community ?? '',
      beforeDate: s.beforeDateLabel,
      afterDate: s.afterDateLabel,
      beforeImages: photos.before,
      afterImages: photos.after,
      beforeSummary: s.beforeSummary,
      afterSummary: s.afterSummary,
      beforeStory: s.beforeStory,
      intervention: s.intervention,
      afterStory: s.afterStory,
      impactMetric: s.impactMetric ?? undefined,
      quote:
        s.quoteText && s.quoteAuthor
          ? { text: s.quoteText, author: s.quoteAuthor, role: '' }
          : undefined,
      visibility: s.visibility as 'public' | 'private',
      updatedAt: s.updatedAt.toISOString().slice(0, 10),
      updatedLabel: relativeTimeLabel(s.updatedAt),
    }
  })

  const storyLinkedItemMap = new Map(
    stories.map((s) => {
      const coverPhoto =
        s.afterImages.find((p) => p.isCover)?.img ??
        s.beforeImages.find((p) => p.isCover)?.img ??
        s.afterImages[0]?.img ??
        s.beforeImages[0]?.img ??
        '/teach.png'
      return [
        s.id,
        {
          id: s.id,
          title: s.title,
          hasTitle: true,
          schoolName: s.schoolName,
          subtitle: 'Before & After Impact Story',
          districtShort: s.districtShort,
          date: `${s.beforeDate} → ${s.afterDate}`,
          thumbnail: coverPhoto,
          visibility: s.visibility,
          aspectClass: 'aspect-[4/3]',
          summary: s.afterSummary || s.beforeSummary || s.afterStory,
        },
      ] as const
    }),
  )

  const galleryCategories = categoryRows
    .filter((c) => c.scope === 'gallery')
    .map((c) => {
      const linkedIds = linkRows
        .filter((l) => l.categoryId === c.id)
        .map((l) => l.assetId)
      const linkedItems = linkedIds
        .map((id) => mediaById.get(id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        color: c.accentColor,
        itemCount: linkedItems.length,
        visibility: c.visibility as 'public' | 'private',
        isSystem: c.isSystem,
        createdAt: c.createdAt.toISOString().slice(0, 10),
        updatedLabel: relativeTimeLabel(c.updatedAt),
        linkedItems,
      }
    })

  const storyCategories = categoryRows
    .filter((c) => c.scope === 'stories')
    .map((c) => {
      const linkedItems = stories
        .filter((s) => s.categoryId === c.id)
        .map((s) => storyLinkedItemMap.get(s.id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        color: c.accentColor,
        itemCount: linkedItems.length,
        visibility: c.visibility as 'public' | 'private',
        isSystem: c.isSystem,
        createdAt: c.createdAt.toISOString().slice(0, 10),
        updatedLabel: relativeTimeLabel(c.updatedAt),
        linkedItems,
      }
    })

  return {
    mediaLibrary,
    ...(publicOnly ? {} : { archivedMedia }),
    stories,
    galleryCategories,
    storyCategories,
  }
}

// Public read-only endpoint (HTTP cache + ETag revalidation)
galleryRoutes.get('/gallery', async (c) => {
  const snapshot = await buildGallerySnapshot(true)
  return sendCachedJson(c, snapshot, 'public, max-age=30, stale-while-revalidate=300')
})

// Admin snapshot endpoint
galleryRoutes.get('/admin/gallery', requireAdmin, async (c) => {
  const snapshot = await buildGallerySnapshot(false)
  return c.json(snapshot)
})

// Admin media creation (single or batch)
const createMediaItemSchema = z.object({
  title: z.string().max(120).nullable().optional(),
  hasTitle: z.boolean().optional(),
  schoolName: z.string().nullable().optional(),
  caption: z.string().max(500).optional(),
  mediaType: z.enum(['image', 'video']),
  objectKey: z.string().min(1).max(255),
  thumbnailKey: z.string().max(255).nullable().optional(),
  duration: z.string().optional(),
  fileSizeBytes: z.number().int().positive(),
  visibility: z.enum(['public', 'private']).default('private'),
  uploadedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  categoryIds: z.array(z.string().uuid()).optional(),
  primaryCategoryId: z.string().uuid().nullable().optional(),
})

galleryRoutes.post('/admin/gallery/media', requireAdmin, async (c) => {
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({ items: z.array(createMediaItemSchema).min(1) })
    .safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid media payload', details: parsed.error.flatten() }, 400)
  }

  const createdIds: string[] = []
  await db.transaction(async (tx) => {
    for (const item of parsed.data.items) {
      const schoolId = await resolveSchoolIdByName(item.schoolName)
      const cleanTitle =
        item.hasTitle === false || !item.title?.trim() ? null : item.title.trim()

      const [inserted] = await tx
        .insert(mediaAssets)
        .values({
          schoolId,
          title: cleanTitle,
          caption: item.caption?.trim() || null,
          mediaType: item.mediaType,
          objectKey: toObjectKey(item.objectKey),
          thumbnailKey: item.thumbnailKey ? toObjectKey(item.thumbnailKey) : null,
          durationSeconds: parseDuration(item.duration),
          fileSizeBytes: item.fileSizeBytes,
          visibility: item.visibility,
          uploadedBy: user.id,
          uploadedAt: item.uploadedAt,
        })
        .returning({ id: mediaAssets.id })

      createdIds.push(inserted.id)

      const catIds = [...new Set(item.categoryIds ?? [])]
      if (catIds.length > 0) {
        const primaryId =
          item.primaryCategoryId && catIds.includes(item.primaryCategoryId)
            ? item.primaryCategoryId
            : catIds[0]
        await tx.insert(mediaCategoryLinks).values(
          catIds.map((categoryId) => ({
            assetId: inserted.id,
            categoryId,
            isPrimary: categoryId === primaryId,
          })),
        )
      }
    }
  })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'media.uploaded',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    entityId: createdIds.length === 1 ? createdIds[0] : null,
    metadata: { count: createdIds.length },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, createdIds, ...snapshot }, 201)
})

const updateMediaSchema = z.object({
  title: z.string().max(120).nullable().optional(),
  hasTitle: z.boolean().optional(),
  schoolName: z.string().nullable().optional(),
  caption: z.string().max(500).nullable().optional(),
  visibility: z.enum(['public', 'private']).optional(),
  uploadedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  categoryIds: z.array(z.string().uuid()).optional(),
  primaryCategoryId: z.string().uuid().nullable().optional(),
})

galleryRoutes.patch('/admin/gallery/media/:id', requireAdmin, async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = updateMediaSchema.safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid media update payload' }, 400)
  }

  const data = parsed.data
  const updates: Partial<typeof mediaAssets.$inferInsert> = {
    updatedAt: new Date(),
  }

  if (data.hasTitle === false) {
    updates.title = null
  } else if (data.title !== undefined) {
    updates.title = data.title?.trim() || null
  }
  if (data.caption !== undefined) updates.caption = data.caption?.trim() || null
  if (data.visibility !== undefined) updates.visibility = data.visibility
  if (data.uploadedAt !== undefined) updates.uploadedAt = data.uploadedAt
  if (data.schoolName !== undefined) {
    updates.schoolId = await resolveSchoolIdByName(data.schoolName)
  }

  await db.transaction(async (tx) => {
    await tx
      .update(mediaAssets)
      .set(updates)
      .where(and(eq(mediaAssets.id, id), isNull(mediaAssets.archivedAt)))

    if (data.categoryIds !== undefined) {
      await tx.delete(mediaCategoryLinks).where(eq(mediaCategoryLinks.assetId, id))
      const uniqueCats = [...new Set(data.categoryIds)]
      if (uniqueCats.length > 0) {
        const primaryId =
          data.primaryCategoryId && uniqueCats.includes(data.primaryCategoryId)
            ? data.primaryCategoryId
            : uniqueCats[0]
        await tx.insert(mediaCategoryLinks).values(
          uniqueCats.map((categoryId) => ({
            assetId: id,
            categoryId,
            isPrimary: categoryId === primaryId,
          })),
        )
      }
    }
  })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: data.visibility ? 'media.visibility_changed' : 'media.updated',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    entityId: id,
    metadata: data.visibility ? { visibility: data.visibility } : null,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.patch('/admin/gallery/media-visibility', requireAdmin, async (c) => {
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({
      ids: z.array(z.string().uuid()).min(1),
      visibility: z.enum(['public', 'private']),
    })
    .safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid batch visibility payload' }, 400)
  }

  await db
    .update(mediaAssets)
    .set({ visibility: parsed.data.visibility, updatedAt: new Date() })
    .where(and(inArray(mediaAssets.id, parsed.data.ids), isNull(mediaAssets.archivedAt)))

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'media.visibility_changed',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    metadata: { visibility: parsed.data.visibility, count: parsed.data.ids.length },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.post('/admin/gallery/media/archive', requireAdmin, async (c) => {
  await ensureArchiveSchema()
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({ ids: z.array(z.string().uuid()).min(1) })
    .safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid archive payload' }, 400)
  }

  const now = new Date()
  const archivedRows = await db
    .update(mediaAssets)
    .set({ archivedAt: now, updatedAt: now })
    .where(and(inArray(mediaAssets.id, parsed.data.ids), isNull(mediaAssets.archivedAt)))
    .returning({ id: mediaAssets.id })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'media.archived',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    entityId: archivedRows.length === 1 ? archivedRows[0].id : null,
    metadata: { count: archivedRows.length },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.post('/admin/gallery/media/restore', requireAdmin, async (c) => {
  await ensureArchiveSchema()
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({ ids: z.array(z.string().uuid()).min(1) })
    .safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid restore payload' }, 400)
  }

  const now = new Date()
  const restoredRows = await db
    .update(mediaAssets)
    .set({ archivedAt: null, updatedAt: now })
    .where(and(inArray(mediaAssets.id, parsed.data.ids), isNotNull(mediaAssets.archivedAt)))
    .returning({ id: mediaAssets.id })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'media.restored',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    entityId: restoredRows.length === 1 ? restoredRows[0].id : null,
    metadata: { count: restoredRows.length },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.delete('/admin/gallery/media', requireAdmin, async (c) => {
  await ensureArchiveSchema()
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({ ids: z.array(z.string().uuid()).min(1) })
    .safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid delete payload' }, 400)
  }

  const deletedRows = await db
    .delete(mediaAssets)
    .where(and(inArray(mediaAssets.id, parsed.data.ids), isNotNull(mediaAssets.archivedAt)))
    .returning({
      id: mediaAssets.id,
      objectKey: mediaAssets.objectKey,
      thumbnailKey: mediaAssets.thumbnailKey,
    })

  if (deletedRows.length === 0) {
    return c.json(
      { error: 'Archive media items before permanently deleting them.' },
      400,
    )
  }

  const candidateKeys = Array.from(
    new Set(
      deletedRows
        .flatMap((row) => [row.objectKey, row.thumbnailKey])
        .filter(
          (key): key is string =>
            typeof key === 'string' && key.length > 0 && !key.startsWith('legacy/'),
        ),
    ),
  )

  if (candidateKeys.length > 0) {
    // Only delete an S3 object when no remaining media asset, story photo, school, district, or partner still uses it.
    const [remainingMedia, usedByStories, usedBySchools, usedByDistricts, usedByPartners] =
      await Promise.all([
        db
          .select({ key: mediaAssets.objectKey, thumbKey: mediaAssets.thumbnailKey })
          .from(mediaAssets)
          .where(
            or(
              inArray(mediaAssets.objectKey, candidateKeys),
              inArray(mediaAssets.thumbnailKey, candidateKeys),
            ),
          ),
        db
          .select({ key: storyPhotos.objectKey })
          .from(storyPhotos)
          .where(inArray(storyPhotos.objectKey, candidateKeys)),
        db
          .select({ key: schools.coverImageKey })
          .from(schools)
          .where(inArray(schools.coverImageKey, candidateKeys)),
        db
          .select({ key: districts.logoKey })
          .from(districts)
          .where(inArray(districts.logoKey, candidateKeys)),
        db
          .select({ logoKey: partners.logoKey, photoKey: partners.photoKey })
          .from(partners)
          .where(
            or(
              inArray(partners.logoKey, candidateKeys),
              inArray(partners.photoKey, candidateKeys),
            ),
          ),
      ])

    const stillReferenced = new Set<string>()
    for (const r of remainingMedia) {
      stillReferenced.add(r.key)
      if (r.thumbKey) stillReferenced.add(r.thumbKey)
    }
    for (const r of usedByStories) stillReferenced.add(r.key)
    for (const r of usedBySchools) if (r.key) stillReferenced.add(r.key)
    for (const r of usedByDistricts) if (r.key) stillReferenced.add(r.key)
    for (const r of usedByPartners) {
      if (r.logoKey) stillReferenced.add(r.logoKey)
      if (r.photoKey) stillReferenced.add(r.photoKey)
    }

    for (const key of candidateKeys) {
      if (!stillReferenced.has(key)) {
        await deleteObject(env.s3GalleryBucket, key).catch(() => {})
      }
    }
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'media.deleted',
    entitySchema: 'gallery',
    entityTable: 'media_assets',
    metadata: { count: deletedRows.length },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

// Stories CRUD
const storyPhotoInputSchema = z.object({
  img: z.string().min(1),
  caption: z.string().max(1000).optional(),
  date: z.string().max(40).optional(),
  isCover: z.boolean().optional(),
})

const storyBodySchema = z.object({
  title: z.string().trim().min(1, 'Story title is required.').max(150),
  categoryId: z.string().uuid().nullable().optional(),
  schoolName: z.string().nullable().optional(),
  beforeDate: z.string().trim().min(1).max(40).default('2024 Baseline'),
  afterDate: z.string().trim().min(1).max(40).default('2026'),
  beforeSummary: z.string().trim().default(''),
  afterSummary: z.string().trim().default(''),
  beforeStory: z.string().trim().default(''),
  intervention: z.string().trim().default(''),
  afterStory: z.string().trim().default(''),
  impactMetric: z.string().max(60).nullable().optional(),
  quote: z
    .object({
      text: z.string().trim().min(1),
      author: z.string().trim().min(1).max(100),
    })
    .nullable()
    .optional(),
  visibility: z.enum(['public', 'private']).default('private'),
  beforeImages: z.array(storyPhotoInputSchema),
  afterImages: z.array(storyPhotoInputSchema),
})

galleryRoutes.post('/admin/stories', requireAdmin, async (c) => {
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = storyBodySchema.safeParse(raw)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    const fieldLabel = firstIssue?.path?.join('.') || 'story'
    return c.json(
      {
        error: firstIssue ? `${fieldLabel}: ${firstIssue.message}` : 'Invalid story payload',
        details: parsed.error.flatten(),
      },
      400,
    )
  }

  const data = parsed.data
  const schoolId = await resolveSchoolIdByName(data.schoolName)

  const [created] = await db.transaction(async (tx) => {
    const [story] = await tx
      .insert(impactStories)
      .values({
        schoolId,
        categoryId: data.categoryId ?? null,
        title: data.title,
        beforeDateLabel: data.beforeDate,
        afterDateLabel: data.afterDate,
        beforeSummary: data.beforeSummary,
        afterSummary: data.afterSummary,
        beforeStory: data.beforeStory,
        intervention: data.intervention,
        afterStory: data.afterStory,
        impactMetric: data.impactMetric?.trim() || null,
        quoteText: data.quote?.text ?? null,
        quoteAuthor: data.quote?.author ?? null,
        visibility: data.visibility,
        authoredBy: user.id,
      })
      .returning()

    const photoInserts = [
      ...data.beforeImages.map((p, idx) => ({
        storyId: story.id,
        phase: 'before',
        objectKey: toObjectKey(p.img),
        caption: p.caption?.trim() || null,
        dateLabel: p.date?.trim() || null,
        isCover: false,
        sortOrder: idx,
      })),
      ...data.afterImages.map((p, idx) => ({
        storyId: story.id,
        phase: 'after',
        objectKey: toObjectKey(p.img),
        caption: p.caption?.trim() || null,
        dateLabel: p.date?.trim() || null,
        isCover: Boolean(p.isCover),
        sortOrder: idx,
      })),
    ]

    if (photoInserts.length > 0) {
      let sawCover = false
      for (const p of photoInserts) {
        if (p.isCover) {
          if (sawCover) p.isCover = false
          sawCover = true
        }
      }
      await tx.insert(storyPhotos).values(photoInserts)
    }

    return [story]
  })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: data.visibility === 'public' ? 'story.published' : 'story.created',
    entitySchema: 'gallery',
    entityTable: 'impact_stories',
    entityId: created.id,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, id: created.id, ...snapshot }, 201)
})

galleryRoutes.patch('/admin/stories/:id', requireAdmin, async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = storyBodySchema.partial().safeParse(raw)
  if (!parsed.success) {
    return c.json({ error: 'Invalid story update payload' }, 400)
  }

  const data = parsed.data
  const updates: Partial<typeof impactStories.$inferInsert> = {
    updatedAt: new Date(),
  }

  if (data.title !== undefined) updates.title = data.title
  if (data.categoryId !== undefined) updates.categoryId = data.categoryId
  if (data.schoolName !== undefined) {
    updates.schoolId = await resolveSchoolIdByName(data.schoolName)
  }
  if (data.beforeDate !== undefined) updates.beforeDateLabel = data.beforeDate
  if (data.afterDate !== undefined) updates.afterDateLabel = data.afterDate
  if (data.beforeSummary !== undefined) updates.beforeSummary = data.beforeSummary
  if (data.afterSummary !== undefined) updates.afterSummary = data.afterSummary
  if (data.beforeStory !== undefined) updates.beforeStory = data.beforeStory
  if (data.intervention !== undefined) updates.intervention = data.intervention
  if (data.afterStory !== undefined) updates.afterStory = data.afterStory
  if (data.impactMetric !== undefined) updates.impactMetric = data.impactMetric?.trim() || null
  if (data.quote !== undefined) {
    updates.quoteText = data.quote?.text ?? null
    updates.quoteAuthor = data.quote?.author ?? null
  }
  if (data.visibility !== undefined) updates.visibility = data.visibility

  await db.transaction(async (tx) => {
    await tx.update(impactStories).set(updates).where(eq(impactStories.id, id))

    if (data.beforeImages !== undefined || data.afterImages !== undefined) {
      await tx.delete(storyPhotos).where(eq(storyPhotos.storyId, id))
      const photoInserts = [
        ...(data.beforeImages ?? []).map((p, idx) => ({
          storyId: id,
          phase: 'before',
          objectKey: toObjectKey(p.img),
          caption: p.caption?.trim() || null,
          dateLabel: p.date?.trim() || null,
          isCover: false,
          sortOrder: idx,
        })),
        ...(data.afterImages ?? []).map((p, idx) => ({
          storyId: id,
          phase: 'after',
          objectKey: toObjectKey(p.img),
          caption: p.caption?.trim() || null,
          dateLabel: p.date?.trim() || null,
          isCover: Boolean(p.isCover),
          sortOrder: idx,
        })),
      ]
      if (photoInserts.length > 0) {
        let sawCover = false
        for (const p of photoInserts) {
          if (p.isCover) {
            if (sawCover) p.isCover = false
            sawCover = true
          }
        }
        await tx.insert(storyPhotos).values(photoInserts)
      }
    }
  })

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: data.visibility === 'public' ? 'story.published' : 'story.updated',
    entitySchema: 'gallery',
    entityTable: 'impact_stories',
    entityId: id,
    metadata: data.visibility ? { visibility: data.visibility } : null,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.delete('/admin/stories/:id', requireAdmin, async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')

  const [deleted] = await db
    .delete(impactStories)
    .where(eq(impactStories.id, id))
    .returning({ id: impactStories.id })

  if (!deleted) {
    return c.json({ error: 'Story not found' }, 404)
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'story.deleted',
    entitySchema: 'gallery',
    entityTable: 'impact_stories',
    entityId: id,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

// Categories CRUD (enforcing is_system protection)
galleryRoutes.post('/admin/categories', requireAdmin, async (c) => {
  const user = c.get('user')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({
      scope: z.enum(['gallery', 'stories']),
      name: z.string().trim().min(1).max(60),
      color: z.string().regex(/^#[0-9a-f]{6}$/),
    })
    .safeParse(raw)

  if (!parsed.success) {
    return c.json({ error: 'Invalid category payload' }, 400)
  }

  const { scope, name, color } = parsed.data
  const slug = toSlug(name)

  const [created] = await db
    .insert(categories)
    .values({
      scope,
      name,
      slug,
      accentColor: color,
      visibility: 'public',
      isSystem: false,
    })
    .returning()

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'category.created',
    entitySchema: 'gallery',
    entityTable: 'categories',
    entityId: created.id,
    metadata: { scope, slug },
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, id: created.id, ...snapshot }, 201)
})

galleryRoutes.patch('/admin/categories/:id', requireAdmin, async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')
  const raw: unknown = await c.req.json().catch(() => null)
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(60).optional(),
      color: z.string().regex(/^#[0-9a-f]{6}$/).optional(),
      visibility: z.enum(['public', 'private']).optional(),
    })
    .safeParse(raw)

  if (!parsed.success) {
    return c.json({ error: 'Invalid category update payload' }, 400)
  }

  const [existing] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1)

  if (!existing) {
    return c.json({ error: 'Category not found' }, 404)
  }
  if (existing.isSystem && parsed.data.name !== undefined && parsed.data.name !== existing.name) {
    return c.json({ error: 'System pillar categories cannot be renamed' }, 403)
  }

  await db
    .update(categories)
    .set({
      name: parsed.data.name ?? existing.name,
      accentColor: parsed.data.color ?? existing.accentColor,
      visibility: parsed.data.visibility ?? existing.visibility,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'category.updated',
    entitySchema: 'gallery',
    entityTable: 'categories',
    entityId: id,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

galleryRoutes.delete('/admin/categories/:id', requireAdmin, async (c) => {
  const user = c.get('user')
  const id = c.req.param('id')

  const [existing] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1)

  if (!existing) {
    return c.json({ error: 'Category not found' }, 404)
  }
  if (existing.isSystem) {
    return c.json({ error: 'System pillar categories cannot be deleted' }, 403)
  }

  await db.delete(categories).where(eq(categories.id, id))

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'category.deleted',
    entitySchema: 'gallery',
    entityTable: 'categories',
    entityId: id,
  })

  const snapshot = await buildGallerySnapshot(false)
  return c.json({ ok: true, ...snapshot })
})

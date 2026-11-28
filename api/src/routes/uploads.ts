import crypto from 'node:crypto'
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { profileMedia, users } from '@brightstart/db'
import { env } from '../env.ts'
import { recordAuditLog } from '../lib/audit.ts'
import { db } from '../lib/db.ts'
import {
  PRIVATE_AVATAR_CACHE_CONTROL,
  PUBLIC_IMMUTABLE_CACHE_CONTROL,
  deleteObject,
  getSignedProfileObjectUrl,
  resolveGalleryPublicUrl,
  uploadObject,
} from '../lib/s3.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'

export const uploadRoutes = new Hono<{ Variables: AuthVariables }>()

const ALLOWED_GALLERY_MIME_PREFIXES = ['image/', 'video/']
const ALLOWED_AVATAR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

function extForMime(mime: string, fallbackName: string): string {
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  if (mime === 'image/gif') return 'gif'
  if (mime === 'video/mp4') return 'mp4'
  if (mime === 'video/webm') return 'webm'
  const dot = fallbackName.lastIndexOf('.')
  if (dot >= 0) {
    const ext = fallbackName
      .slice(dot + 1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    if (ext && ext.length <= 6) return ext
  }
  return 'bin'
}

uploadRoutes.post('/admin/uploads', requireAdmin, async (c) => {
  const form = await c.req.formData()
  const file = form.get('file')
  const folder = String(form.get('folder') ?? 'media').replace(/[^a-z0-9_-]/gi, '') || 'media'

  if (!(file instanceof File)) {
    return c.json({ error: 'Missing file in form data' }, 400)
  }

  const mime = file.type || 'application/octet-stream'
  if (!ALLOWED_GALLERY_MIME_PREFIXES.some((p) => mime.startsWith(p))) {
    return c.json({ error: `Unsupported media type: ${mime}` }, 400)
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const ext = extForMime(mime, file.name)
  const datePrefix = new Date().toISOString().slice(0, 7)
  const objectKey = `gallery/${folder}/${datePrefix}/${crypto.randomUUID()}.${ext}`

  await uploadObject({
    bucket: env.s3GalleryBucket,
    key: objectKey,
    body: bytes,
    contentType: mime,
    cacheControl: PUBLIC_IMMUTABLE_CACHE_CONTROL,
  })

  return c.json({
    ok: true,
    objectKey,
    url: resolveGalleryPublicUrl(objectKey),
    fileSizeBytes: bytes.byteLength,
    mediaType: mime.startsWith('video/') ? 'video' : 'image',
  })
})

uploadRoutes.get('/admin/profile/avatar', requireAdmin, async (c) => {
  const user = c.get('user')
  if (!user.avatarMediaAssetId) {
    return c.json({ avatarUrl: null })
  }

  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, user.avatarMediaAssetId))
    .limit(1)

  if (!asset || asset.status !== 'ready') {
    return c.json({ avatarUrl: null })
  }

  const avatarUrl = await getSignedProfileObjectUrl(asset.objectKey)
  return c.json({ avatarUrl })
})

uploadRoutes.post('/admin/profile/avatar', requireAdmin, async (c) => {
  const user = c.get('user')
  const form = await c.req.formData()
  const file = form.get('file')

  if (!(file instanceof File)) {
    return c.json({ error: 'Missing file in form data' }, 400)
  }
  if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
    return c.json({ error: 'Avatar must be JPEG, PNG, or WebP' }, 400)
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_AVATAR_BYTES) {
    return c.json({ error: 'Avatar must be between 1 byte and 5 MB' }, 400)
  }

  const ext = extForMime(file.type, file.name)
  const assetId = crypto.randomUUID()
  const objectKey = `avatars/${user.id}/${assetId}.${ext}`

  const [pending] = await db
    .insert(profileMedia)
    .values({
      userId: user.id,
      objectKey,
      mimeType: file.type,
      fileSizeBytes: bytes.byteLength,
      status: 'pending',
    })
    .returning()

  await uploadObject({
    bucket: env.s3ProfileBucket,
    key: objectKey,
    body: bytes,
    contentType: file.type,
    cacheControl: PRIVATE_AVATAR_CACHE_CONTROL,
  })

  const previousAvatarId = user.avatarMediaAssetId
  await db.transaction(async (tx) => {
    await tx
      .update(profileMedia)
      .set({ status: 'ready' })
      .where(eq(profileMedia.id, pending.id))
    await tx
      .update(users)
      .set({ avatarMediaAssetId: pending.id, updatedAt: new Date() })
      .where(eq(users.id, user.id))
  })

  if (previousAvatarId) {
    const [oldAsset] = await db
      .select()
      .from(profileMedia)
      .where(eq(profileMedia.id, previousAvatarId))
      .limit(1)
    if (oldAsset) {
      await db.delete(profileMedia).where(eq(profileMedia.id, oldAsset.id))
      await deleteObject(env.s3ProfileBucket, oldAsset.objectKey).catch(() => {})
    }
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'user.avatar_updated',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: user.id,
  })

  const avatarUrl = await getSignedProfileObjectUrl(objectKey)
  return c.json({ ok: true, avatarMediaAssetId: pending.id, avatarUrl })
})

uploadRoutes.delete('/admin/profile/avatar', requireAdmin, async (c) => {
  const user = c.get('user')
  if (!user.avatarMediaAssetId) {
    return c.json({ ok: true, avatarUrl: null })
  }

  const [asset] = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.id, user.avatarMediaAssetId))
    .limit(1)

  await db
    .update(users)
    .set({ avatarMediaAssetId: null, updatedAt: new Date() })
    .where(eq(users.id, user.id))

  if (asset) {
    await db.delete(profileMedia).where(eq(profileMedia.id, asset.id))
    await deleteObject(env.s3ProfileBucket, asset.objectKey).catch(() => {})
  }

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: 'user.avatar_removed',
    entitySchema: 'identity',
    entityTable: 'users',
    entityId: user.id,
  })

  return c.json({ ok: true, avatarUrl: null })
})

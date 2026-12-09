import crypto from 'node:crypto'
import { GetObjectCommand } from '@aws-sdk/client-s3'
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { profileMedia } from '@brightstart/db'
import { env } from '../env.ts'
import { db } from '../lib/db.ts'
import {
  ALLOWED_AVATAR_MIMES,
  extForMime,
  removeUserAvatar,
  uploadUserAvatarFile,
} from '../lib/profile.ts'
import {
  PUBLIC_IMMUTABLE_CACHE_CONTROL,
  getSignedProfileObjectUrl,
  resolveGalleryPublicUrl,
  s3,
  uploadObject,
} from '../lib/s3.ts'
import { requireAdmin, type AuthVariables } from '../lib/session.ts'

export const uploadRoutes = new Hono<{ Variables: AuthVariables }>()

const ALLOWED_GALLERY_MIME_PREFIXES = ['image/', 'video/']

uploadRoutes.get('/media/*', async (c) => {
  const prefix = '/api/media/'
  const rawKey = c.req.path.startsWith(prefix) ? c.req.path.slice(prefix.length) : ''
  const objectKey = decodeURIComponent(rawKey).replace(/^\/+/, '')

  if (!objectKey || objectKey.includes('..') || objectKey.startsWith('avatars/')) {
    return c.json({ error: 'Not found' }, 404)
  }

  try {
    const obj = await s3.send(
      new GetObjectCommand({
        Bucket: env.s3GalleryBucket,
        Key: objectKey,
      }),
    )

    if (!obj.Body) {
      return c.json({ error: 'Not found' }, 404)
    }

    const bytes = await obj.Body.transformToByteArray()
    const headers: Record<string, string> = {
      'Content-Type': obj.ContentType ?? 'application/octet-stream',
      'Cache-Control': obj.CacheControl ?? PUBLIC_IMMUTABLE_CACHE_CONTROL,
      'X-Content-Type-Options': 'nosniff',
    }
    if (obj.ETag) headers.ETag = obj.ETag

    return new Response(bytes as BodyInit, { status: 200, headers })
  } catch (err) {
    const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode
    if (status === 404 || status === 403) {
      return c.json({ error: 'Not found' }, 404)
    }
    throw err
  }
})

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

  const result = await uploadUserAvatarFile(user, file)
  if (!result.ok) {
    return c.json({ error: result.error }, 400)
  }
  return c.json(result)
})

uploadRoutes.delete('/admin/profile/avatar', requireAdmin, async (c) => {
  await removeUserAvatar(c.get('user'))
  return c.json({ ok: true, avatarUrl: null })
})

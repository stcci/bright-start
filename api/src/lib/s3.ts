import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env } from '../env.ts'

export const s3 = new S3Client({
  endpoint: env.s3Endpoint,
  region: env.s3Region,
  forcePathStyle: env.s3ForcePathStyle,
  credentials: {
    accessKeyId: env.s3AccessKeyId,
    secretAccessKey: env.s3SecretAccessKey,
  },
})

export const PUBLIC_IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable'
export const PRIVATE_AVATAR_CACHE_CONTROL = 'private, max-age=300'

export async function uploadObject(params: {
  bucket: string
  key: string
  body: Uint8Array
  contentType: string
  cacheControl?: string
}): Promise<void> {
  await s3.send(
    new PutObjectCommand({
      Bucket: params.bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
      CacheControl: params.cacheControl ?? PUBLIC_IMMUTABLE_CACHE_CONTROL,
    }),
  )
}

export async function deleteObject(bucket: string, key: string): Promise<void> {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  )
}

export async function getSignedProfileObjectUrl(
  key: string,
  expiresInSeconds = 300,
): Promise<string> {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: env.s3ProfileBucket,
      Key: key,
    }),
    { expiresIn: expiresInSeconds },
  )
}

/**
 * Resolves a stored object_key to a browser-usable delivery URL.
 * Keys prefixed with `/` or `legacy/` point to bundled static assets in `public/`;
 * S3/R2 object keys resolve against `S3_GALLERY_PUBLIC_URL`.
 */
export function resolveGalleryPublicUrl(objectKey: string): string {
  if (objectKey.startsWith('http://') || objectKey.startsWith('https://')) {
    return objectKey
  }
  if (objectKey.startsWith('/')) {
    return objectKey
  }
  if (objectKey.startsWith('legacy/')) {
    return `/${objectKey.slice('legacy/'.length)}`
  }
  const base = env.s3GalleryPublicUrl.replace(/\/$/, '')
  return `${base}/${objectKey}`
}

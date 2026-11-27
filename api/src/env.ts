export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://brightstart:brightstart@localhost:5433/brightstart',
  s3Endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:9000',
  s3Region: process.env.S3_REGION ?? 'auto',
  s3AccessKeyId: process.env.S3_ACCESS_KEY_ID ?? 'brightstart',
  s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? 'brightstart-dev-secret',
  s3GalleryBucket: process.env.S3_GALLERY_BUCKET ?? 'brightstart-gallery',
  s3ProfileBucket: process.env.S3_PROFILE_BUCKET ?? 'brightstart-profile',
  s3GalleryPublicUrl:
    process.env.S3_GALLERY_PUBLIC_URL ?? 'http://localhost:9000/brightstart-gallery',
  s3ForcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? 'true') !== 'false',
  sessionSecret:
    process.env.SESSION_SECRET ?? 'brightstart-local-dev-session-secret-change-in-prod',
  allowDevAuth:
    (process.env.NODE_ENV ?? 'development') !== 'production' &&
    process.env.ALLOW_DEV_AUTH !== 'false',
  corsOrigins: (
    process.env.CORS_ORIGINS ?? 'http://localhost:5174,http://localhost:5175'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
} as const

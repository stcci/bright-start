/**
 * One-time script: uploads all school cover photos and district logos from
 * public/images/ into the S3 gallery bucket under the same relative key the
 * seed already stored in the DB (e.g. "schools/cape3.jpg", "districts/stma.png").
 *
 * Run from repo root:
 *   npx tsx --env-file=.env scripts/uploadDirectoryAssets.ts
 *
 * Safe to re-run — it overwrites existing objects with the same key.
 */

import fs from 'node:fs'
import path from 'node:path'
import { PutBucketPolicyCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const S3_ENDPOINT = process.env.S3_ENDPOINT ?? 'http://localhost:9000'
const S3_REGION = process.env.S3_REGION ?? 'auto'
const S3_ACCESS_KEY_ID = process.env.S3_ACCESS_KEY_ID ?? 'brightstart'
const S3_SECRET_ACCESS_KEY = process.env.S3_SECRET_ACCESS_KEY ?? 'brightstart-dev-secret'
const S3_GALLERY_BUCKET = process.env.S3_GALLERY_BUCKET ?? 'brightstart-gallery'
const S3_FORCE_PATH_STYLE = (process.env.S3_FORCE_PATH_STYLE ?? 'true') !== 'false'

const s3 = new S3Client({
  endpoint: S3_ENDPOINT,
  region: S3_REGION,
  forcePathStyle: S3_FORCE_PATH_STYLE,
  credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
})

const PUBLIC_ROOT = path.resolve(import.meta.dirname, '../public')

// Map local relative paths → S3 object keys (must match what seed.ts stores in DB)
const ASSETS: { localPath: string; objectKey: string; mime: string }[] = [
  // School covers
  { localPath: 'images/schools/cape3.jpg',          objectKey: 'schools/cape3.jpg',          mime: 'image/jpeg' },
  { localPath: 'images/schools/miemia.jpg',         objectKey: 'schools/miemia.jpg',         mime: 'image/jpeg' },
  { localPath: 'images/schools/shama-junction.jpg', objectKey: 'schools/shama-junction.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/abuesi.jpg',         objectKey: 'schools/abuesi.jpg',         mime: 'image/jpeg' },
  { localPath: 'images/schools/stjohn.jpg',         objectKey: 'schools/stjohn.jpg',         mime: 'image/jpeg' },
  { localPath: 'images/schools/gethsemane.jpg',     objectKey: 'schools/gethsemane.jpg',     mime: 'image/jpeg' },
  { localPath: 'images/schools/tanokrom.jpg',       objectKey: 'schools/tanokrom.jpg',       mime: 'image/jpeg' },
  { localPath: 'images/schools/whindo.jpg',         objectKey: 'schools/whindo.jpg',         mime: 'image/jpeg' },
  { localPath: 'images/schools/Brawire.jpg',        objectKey: 'schools/Brawire.jpg',        mime: 'image/jpeg' },
  { localPath: 'images/schools/apewosika.jpg',      objectKey: 'schools/apewosika.jpg',      mime: 'image/jpeg' },
  { localPath: 'images/schools/ankobra.jpg',        objectKey: 'schools/ankobra.jpg',        mime: 'image/jpeg' },
  { localPath: 'images/schools/santaso.jpg',        objectKey: 'schools/santaso.jpg',        mime: 'image/jpeg' },
  { localPath: 'images/schools/ayebie.jpg',         objectKey: 'schools/ayebie.jpg',         mime: 'image/jpeg' },
  { localPath: 'images/schools/efasu.jpg',          objectKey: 'schools/efasu.jpg',          mime: 'image/jpeg' },
  // District logos
  { localPath: 'images/districts/ahanta-west.png',  objectKey: 'districts/ahanta-west.png',  mime: 'image/png' },
  { localPath: 'images/districts/shama.png',        objectKey: 'districts/shama.png',        mime: 'image/png' },
  { localPath: 'images/districts/stma.png',         objectKey: 'districts/stma.png',         mime: 'image/png' },
  { localPath: 'images/districts/ekma.png',         objectKey: 'districts/ekma.png',         mime: 'image/png' },
  { localPath: 'images/districts/nzema-east.png',   objectKey: 'districts/nzema-east.png',   mime: 'image/png' },
  { localPath: 'images/districts/ellembele.png',    objectKey: 'districts/ellembele.png',    mime: 'image/png' },
  { localPath: 'images/districts/jomoro.png',       objectKey: 'districts/jomoro.png',       mime: 'image/png' },
  // Partner photos
  { localPath: 'images/partners/tullow.jpg',        objectKey: 'partners/tullow.jpg',        mime: 'image/jpeg' },
  { localPath: 'images/partners/kosmos.jpg',        objectKey: 'partners/kosmos.jpg',        mime: 'image/jpeg' },
  { localPath: 'images/partners/petrosa.jpg',       objectKey: 'partners/petrosa.jpg',       mime: 'image/jpeg' },
  { localPath: 'images/partners/gnpc.jpg',          objectKey: 'partners/gnpc.jpg',          mime: 'image/jpeg' },
  { localPath: 'images/partners/explorco.jpg',      objectKey: 'partners/explorco.jpg',      mime: 'image/jpeg' },
  // Partner logos
  { localPath: 'tullow.PNG',                        objectKey: 'partners/logos/tullow.png',  mime: 'image/png' },
  { localPath: 'kosmos.png',                        objectKey: 'partners/logos/kosmos.png',  mime: 'image/png' },
  { localPath: 'petrosa.png',                       objectKey: 'partners/logos/petrosa.png', mime: 'image/png' },
  { localPath: 'gnpc.png',                          objectKey: 'partners/logos/gnpc.png',    mime: 'image/png' },
  { localPath: 'explorco.png',                      objectKey: 'partners/logos/explorco.png',mime: 'image/png' },
  { localPath: 'stcci.png',                         objectKey: 'partners/logos/stcci.png',   mime: 'image/png' },
]

let uploaded = 0
let skipped = 0

for (const asset of ASSETS) {
  const fullPath = path.join(PUBLIC_ROOT, asset.localPath)
  if (!fs.existsSync(fullPath)) {
    console.warn(`  ⚠  Missing local file, skipping: ${asset.localPath}`)
    skipped++
    continue
  }

  const body = fs.readFileSync(fullPath)
  await s3.send(
    new PutObjectCommand({
      Bucket: S3_GALLERY_BUCKET,
      Key: asset.objectKey,
      Body: body,
      ContentType: asset.mime,
    }),
  )
  console.log(`  ✓  ${asset.objectKey} (${(body.byteLength / 1024).toFixed(0)} KB)`)
  uploaded++
}

// Ensure the gallery bucket allows public read (GetObject) for browser delivery
await s3.send(
  new PutBucketPolicyCommand({
    Bucket: S3_GALLERY_BUCKET,
    Policy: JSON.stringify({
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: '*',
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${S3_GALLERY_BUCKET}/*`],
        },
      ],
    }),
  }),
)

console.log(`\nDone. ${uploaded} uploaded, ${skipped} skipped.`)

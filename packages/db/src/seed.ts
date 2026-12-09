import fs from 'node:fs'
import path from 'node:path'
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { eq, sql } from 'drizzle-orm'
import { createDb } from './index.ts'
import {
  categories,
  districts,
  impactStories,
  mediaAssets,
  mediaCategoryLinks,
  partners,
  schools,
  storyPhotos,
} from './schema/index.ts'
import {
  CUSTOM_SEED_CATEGORIES,
  SEED_MEDIA_ASSETS,
  SEED_S3_ASSETS,
  SEED_STORIES,
} from './seedGalleryData.ts'

function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const SEED_DISTRICTS = [
  {
    slug: 'ahanta-west',
    shortName: 'Ahanta-West',
    name: 'Ahanta-West Municipal Assembly',
    accentColor: '#15803d',
    logoKey: 'districts/ahanta-west.png',
    schools: [
      {
        name: 'Cape 3 Points M/A Basic School',
        community: 'Cape Three Points',
        coverImageKey: 'schools/cape3.jpg',
      },
      {
        name: 'Miemia M/A Basic School',
        community: 'Miemia',
        coverImageKey: null,
      },
    ],
  },
  {
    slug: 'shama',
    shortName: 'Shama',
    name: 'Shama District Assembly',
    accentColor: '#0e6b40',
    logoKey: 'districts/shama.png',
    schools: [
      {
        name: 'Shama Junction D/A Primary School',
        community: 'Shama Junction',
        coverImageKey: 'schools/shama-junction.jpg',
      },
      {
        name: 'Abuesi Methodist Basic School (A & B)',
        community: 'Abuesi',
        coverImageKey: 'schools/abuesi.jpg',
      },
    ],
  },
  {
    slug: 'stma',
    shortName: 'STMA',
    name: 'Sekondi-Takoradi Metropolitan Assembly',
    accentColor: '#28458b',
    logoKey: 'districts/stma.png',
    schools: [
      {
        name: 'St. John The Baptist Catholic Primary (Essaman)',
        community: 'Essaman',
        coverImageKey: 'schools/stjohn.jpg',
      },
      {
        name: 'Gethsemane M/A Basic School',
        community: 'Sekondi-Takoradi',
        coverImageKey: 'schools/gethsemane.jpg',
      },
    ],
  },
  {
    slug: 'ekma',
    shortName: 'EKMA',
    name: 'Effia-Kwesimintsim Municipal Assembly',
    accentColor: '#7e22ce',
    logoKey: 'districts/ekma.png',
    schools: [
      {
        name: 'Tanokrom M/A Basic School (A & B)',
        community: 'Tanokrom',
        coverImageKey: 'schools/tanokrom.jpg',
      },
      {
        name: 'Whindo Methodist Primary/KG School',
        community: 'Whindo',
        coverImageKey: 'schools/whindo.jpg',
      },
    ],
  },
  {
    slug: 'nzema-east',
    shortName: 'Nzema-East',
    name: 'Nzema-East Municipal Assembly',
    accentColor: '#b45309',
    logoKey: 'districts/nzema-east.png',
    schools: [
      {
        name: 'Brawire/Akyinim M/A Basic School',
        community: 'Brawire • Akyinim',
        coverImageKey: 'schools/Brawire.jpg',
      },
      {
        name: 'Apewosika M/A Basic School',
        community: 'Apewosika',
        coverImageKey: 'schools/apewosika.jpg',
      },
    ],
  },
  {
    slug: 'ellembele',
    shortName: 'Ellembele',
    name: 'Ellembelle District Assembly',
    accentColor: '#0369a1',
    logoKey: 'districts/ellembele.png',
    schools: [
      {
        name: 'Ankobra Catholic Basic School',
        community: 'Ankobra',
        coverImageKey: 'schools/ankobra.jpg',
      },
      {
        name: 'Santaso M/A Primary/JHS School',
        community: 'Santaso',
        coverImageKey: 'schools/santaso.jpg',
      },
    ],
  },
  {
    slug: 'jomoro',
    shortName: 'Jomoro',
    name: 'Jomoro Municipal Assembly',
    accentColor: '#ea580c',
    logoKey: 'districts/jomoro.png',
    schools: [
      {
        name: 'Nana Ayebie Amihere M/A Basic School',
        community: 'Half Assini',
        coverImageKey: 'schools/ayebie.jpg',
      },
      {
        name: 'Effasu M/A Primary and JHS',
        community: 'Effasu',
        coverImageKey: 'schools/efasu.jpg',
      },
    ],
  },
] as const

const SEED_PARTNERS = [
  {
    slug: 'tullow',
    name: 'Tullow Ghana',
    shortName: 'Tullow',
    roleType: 'sponsor',
    tagline: 'Lead Field Operator',
    logoKey: 'partners/logos/tullow.png',
    photoKey: 'partners/tullow.jpg',
    websiteUrl: 'https://www.tullowoil.com',
    accentColor: '#28458b',
  },
  {
    slug: 'kosmos',
    name: 'Kosmos Energy',
    shortName: 'Kosmos',
    roleType: 'sponsor',
    tagline: 'Jubilee Pioneer',
    logoKey: 'partners/logos/kosmos.png',
    photoKey: 'partners/kosmos.jpg',
    websiteUrl: 'https://www.kosmosenergy.com/',
    accentColor: '#0284c7',
  },
  {
    slug: 'petrosa',
    name: 'PetroSA',
    shortName: 'PetroSA',
    roleType: 'sponsor',
    tagline: 'Deepwater JV Partner',
    logoKey: 'partners/logos/petrosa.png',
    photoKey: 'partners/petrosa.jpg',
    websiteUrl: 'https://www.petrosa.co.za/',
    accentColor: '#0e6b40',
  },
  {
    slug: 'gnpc',
    name: 'GNPC',
    shortName: 'GNPC',
    roleType: 'sponsor',
    tagline: 'National Oil Company',
    logoKey: 'partners/logos/gnpc.png',
    photoKey: 'partners/gnpc.jpg',
    websiteUrl: 'https://www.gnpcghana.com/',
    accentColor: '#b45309',
  },
  {
    slug: 'explorco',
    name: 'Explorco',
    shortName: 'Explorco',
    roleType: 'sponsor',
    tagline: 'Upstream E&P Arm',
    logoKey: 'partners/logos/explorco.png',
    photoKey: 'partners/explorco.jpg',
    websiteUrl: 'https://gnpcexplorco.com',
    accentColor: '#cc2222',
  },
  {
    slug: 'stcci',
    name: 'Sekondi-Takoradi Chamber of Commerce & Industry',
    shortName: 'STCCI',
    roleType: 'implementing_partner',
    tagline: 'Implementing Partner',
    logoKey: 'partners/logos/stcci.png',
    photoKey: null,
    websiteUrl: 'https://stcci.org',
    accentColor: '#0e6b40',
  },
] as const

const SYSTEM_PILLAR_CATEGORIES = [
  {
    slug: 'teacher-capacity-building',
    name: 'Teacher Capacity Building',
    accentColor: '#28458b',
  },
  {
    slug: 'teaching-learning-materials',
    name: 'Teaching & Learning Materials',
    accentColor: '#e58d0b',
  },
  {
    slug: 'infrastructural-support',
    name: 'Infrastructural Support',
    accentColor: '#0e6b40',
  },
] as const

async function seed() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required to run db:seed')
  }

  const { pool, db } = createDb(connectionString)

  try {
    await db.transaction(async (tx) => {
      for (const [dIdx, d] of SEED_DISTRICTS.entries()) {
        await tx
          .insert(districts)
          .values({
            slug: d.slug,
            name: d.name,
            shortName: d.shortName,
            accentColor: d.accentColor,
            logoKey: d.logoKey,
            sortOrder: dIdx,
          })
          .onConflictDoUpdate({
            target: districts.slug,
            set: {
              name: d.name,
              shortName: d.shortName,
              accentColor: d.accentColor,
              logoKey: d.logoKey,
              sortOrder: dIdx,
            },
          })

        const [districtRow] = await tx
          .select({ id: districts.id })
          .from(districts)
          .where(eq(districts.slug, d.slug))
          .limit(1)

        if (!districtRow) {
          throw new Error(`District not found after upsert: ${d.slug}`)
        }

        for (const [sIdx, s] of d.schools.entries()) {
          const slug = toSlug(s.name)
          await tx
            .insert(schools)
            .values({
              districtId: districtRow.id,
              slug,
              name: s.name,
              community: s.community,
              coverImageKey: s.coverImageKey,
              sortOrder: sIdx,
            })
            .onConflictDoUpdate({
              target: schools.slug,
              set: {
                districtId: districtRow.id,
                name: s.name,
                community: s.community,
                coverImageKey: s.coverImageKey,
                sortOrder: sIdx,
              },
            })
        }
      }

      for (const [pIdx, p] of SEED_PARTNERS.entries()) {
        await tx
          .insert(partners)
          .values({
            slug: p.slug,
            name: p.name,
            shortName: p.shortName,
            roleType: p.roleType,
            tagline: p.tagline,
            logoKey: p.logoKey,
            photoKey: p.photoKey,
            websiteUrl: p.websiteUrl,
            accentColor: p.accentColor,
            sortOrder: pIdx,
          })
          .onConflictDoUpdate({
            target: partners.slug,
            set: {
              name: p.name,
              shortName: p.shortName,
              roleType: p.roleType,
              tagline: p.tagline,
              logoKey: p.logoKey,
              photoKey: p.photoKey,
              websiteUrl: p.websiteUrl,
              accentColor: p.accentColor,
              sortOrder: pIdx,
            },
          })
      }

      for (const scope of ['gallery', 'stories'] as const) {
        for (const [cIdx, c] of SYSTEM_PILLAR_CATEGORIES.entries()) {
          await tx
            .insert(categories)
            .values({
              scope,
              slug: c.slug,
              name: c.name,
              accentColor: c.accentColor,
              visibility: 'public',
              isSystem: true,
              sortOrder: cIdx,
            })
            .onConflictDoUpdate({
              target: [categories.scope, categories.slug],
              set: {
                name: c.name,
                accentColor: c.accentColor,
                isSystem: true,
                sortOrder: cIdx,
              },
            })
        }
      }

      for (const c of CUSTOM_SEED_CATEGORIES) {
        await tx
          .insert(categories)
          .values({
            scope: c.scope,
            slug: c.slug,
            name: c.name,
            accentColor: c.accentColor,
            visibility: 'public',
            isSystem: false,
            sortOrder: c.sortOrder,
          })
          .onConflictDoNothing({
            target: [categories.scope, categories.slug],
          })
      }

      const schoolRows = await tx.select({ id: schools.id, name: schools.name }).from(schools)
      const schoolIdByName = new Map(schoolRows.map((s) => [s.name, s.id]))

      const categoryRows = await tx
        .select({ id: categories.id, scope: categories.scope, slug: categories.slug })
        .from(categories)
      const categoryIdByScopeSlug = new Map(
        categoryRows.map((c) => [`${c.scope}:${c.slug}`, c.id]),
      )

      const [{ count: mediaCount }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(mediaAssets)

      if (mediaCount === 0) {
        for (const asset of SEED_MEDIA_ASSETS) {
          const [inserted] = await tx
            .insert(mediaAssets)
            .values({
              schoolId: schoolIdByName.get(asset.schoolName) ?? null,
              title: asset.title,
              caption: asset.caption,
              mediaType: asset.mediaType,
              objectKey: asset.objectKey,
              durationSeconds: asset.durationSeconds,
              fileSizeBytes: asset.fileSizeBytes,
              visibility: asset.visibility,
              uploadedAt: asset.uploadedAt,
            })
            .returning({ id: mediaAssets.id })

          for (const [idx, slug] of asset.categorySlugs.entries()) {
            const catId = categoryIdByScopeSlug.get(`gallery:${slug}`)
            if (!catId) continue
            await tx.insert(mediaCategoryLinks).values({
              assetId: inserted.id,
              categoryId: catId,
              isPrimary: idx === 0,
            })
          }
        }
      }

      const [{ count: storyCount }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(impactStories)

      if (storyCount === 0) {
        for (const story of SEED_STORIES) {
          const categoryId = story.categorySlug
            ? (categoryIdByScopeSlug.get(`stories:${story.categorySlug}`) ?? null)
            : null
          const [insertedStory] = await tx
            .insert(impactStories)
            .values({
              title: story.title,
              categoryId,
              schoolId: schoolIdByName.get(story.schoolName) ?? null,
              beforeDateLabel: story.beforeDateLabel,
              afterDateLabel: story.afterDateLabel,
              beforeSummary: story.beforeSummary,
              afterSummary: story.afterSummary,
              beforeStory: story.beforeNarrative,
              intervention: story.interventionSummary,
              afterStory: story.afterNarrative,
              impactMetric: story.impactMetric,
              quoteText: story.quoteText,
              quoteAuthor: story.quoteAuthor,
              visibility: story.visibility,
            })
            .returning({ id: impactStories.id })

          const photoRows = [
            ...story.beforePhotos.map((p, idx) => ({
              storyId: insertedStory.id,
              phase: 'before' as const,
              objectKey: p.objectKey,
              caption: p.caption,
              dateLabel: p.dateLabel,
              isCover: false,
              sortOrder: idx,
            })),
            ...story.afterPhotos.map((p, idx) => ({
              storyId: insertedStory.id,
              phase: 'after' as const,
              objectKey: p.objectKey,
              caption: p.caption,
              dateLabel: p.dateLabel,
              isCover: idx === 0,
              sortOrder: idx,
            })),
          ]

          if (photoRows.length > 0) {
            await tx.insert(storyPhotos).values(photoRows)
          }
        }
      }
    })

    await seedObjectStorage()
    console.log(
      'Seeded 7 districts, 14 schools, 6 partners, categories, gallery media, impact stories, and S3 object storage.',
    )
  } finally {
    await pool.end()
  }
}

async function seedObjectStorage() {
  const endpoint = process.env.S3_ENDPOINT
  if (!endpoint) return

  const galleryBucket = process.env.S3_GALLERY_BUCKET ?? 'brightstart-gallery'
  const profileBucket = process.env.S3_PROFILE_BUCKET ?? 'brightstart-profile'

  const s3 = new S3Client({
    endpoint,
    region: process.env.S3_REGION ?? 'auto',
    forcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? 'true') !== 'false',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? 'brightstart',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? 'brightstart-dev-secret',
    },
  })

  for (const bucket of new Set([galleryBucket, profileBucket])) {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: bucket }))
    } catch {
      await s3.send(new CreateBucketCommand({ Bucket: bucket }))
    }
  }

  try {
    await s3.send(
      new PutBucketPolicyCommand({
        Bucket: galleryBucket,
        Policy: JSON.stringify({
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: '*',
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${galleryBucket}/*`],
            },
          ],
        }),
      }),
    )
  } catch {
    console.warn(`Skipping bucket policy update for "${galleryBucket}" (not supported by provider).`)
  }

  const publicRoot = path.resolve(import.meta.dirname, '../../../public')
  let uploaded = 0
  for (const asset of SEED_S3_ASSETS) {
    const fullPath = path.join(publicRoot, asset.localPath)
    if (!fs.existsSync(fullPath)) continue
    const body = fs.readFileSync(fullPath)
    await s3.send(
      new PutObjectCommand({
        Bucket: galleryBucket,
        Key: asset.objectKey,
        Body: body,
        ContentType: asset.mime,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    )
    uploaded++
  }
  console.log(`Synced ${uploaded} default assets to S3 bucket "${galleryBucket}".`)
}

await seed()

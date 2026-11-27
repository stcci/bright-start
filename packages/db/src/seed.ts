import { eq } from 'drizzle-orm'
import { createDb } from './index.ts'
import { categories, districts, partners, schools } from './schema/index.ts'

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
        coverImageKey: 'schools/miemia.jpg',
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
    })

    console.log('Seeded 7 districts, 14 schools, 6 partners, and 6 system categories.')
  } finally {
    await pool.end()
  }
}

await seed()

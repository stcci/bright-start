import { Hono } from 'hono'
import { asc, eq } from 'drizzle-orm'
import { districts, partners, schools } from '@brightstart/db'
import { db } from '../lib/db.ts'
import { sendCachedJson } from '../lib/httpCache.ts'
import { resolveGalleryPublicUrl } from '../lib/s3.ts'

export const directoryRoutes = new Hono()

directoryRoutes.get('/directory', async (c) => {
  const [districtRows, schoolRows, partnerRows] = await Promise.all([
    db.select().from(districts).orderBy(asc(districts.sortOrder)),
    db.select().from(schools).orderBy(asc(schools.sortOrder)),
    db
      .select()
      .from(partners)
      .where(eq(partners.isActive, true))
      .orderBy(asc(partners.sortOrder)),
  ])

  const schoolsByDistrict = new Map<string, typeof schoolRows>()
  for (const s of schoolRows) {
    const list = schoolsByDistrict.get(s.districtId) ?? []
    list.push(s)
    schoolsByDistrict.set(s.districtId, list)
  }

  return sendCachedJson(
    c,
    {
      districts: districtRows.map((d) => ({
        id: d.id,
        slug: d.slug,
        name: d.name,
        shortName: d.shortName,
        accentColor: d.accentColor,
        logoUrl: d.logoKey ? resolveGalleryPublicUrl(d.logoKey) : null,
        schools: (schoolsByDistrict.get(d.id) ?? []).map((s) => ({
          id: s.id,
          slug: s.slug,
          name: s.name,
          community: s.community,
          coverImageUrl: s.coverImageKey ? resolveGalleryPublicUrl(s.coverImageKey) : null,
        })),
      })),
      partners: partnerRows.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        shortName: p.shortName,
        roleType: p.roleType,
        tagline: p.tagline,
        websiteUrl: p.websiteUrl,
        accentColor: p.accentColor,
        logoKey: p.logoKey,
        photoKey: p.photoKey,
        logoUrl: p.logoKey ? resolveGalleryPublicUrl(p.logoKey) : null,
        photoUrl: p.photoKey ? resolveGalleryPublicUrl(p.photoKey) : null,
      })),
    },
    'public, max-age=60, stale-while-revalidate=300',
  )
})

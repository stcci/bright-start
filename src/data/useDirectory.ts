import { useEffect, useState } from 'react'
import {
  DISTRICTS,
  PARTNERS,
  STCCI_PROFILE,
  type District,
  type PartnerProfile,
} from '@/data/brightstart'

interface ApiSchool {
  id: string
  slug: string
  name: string
  community: string
  coverImageUrl: string | null
}

interface ApiDistrict {
  id: string
  slug: string
  name: string
  shortName: string
  accentColor: string
  logoUrl: string | null
  schools: ApiSchool[]
}

interface ApiPartner {
  id: string
  slug: string
  name: string
  shortName: string
  roleType: string
  tagline: string | null
  websiteUrl: string | null
  accentColor: string
  logoUrl: string | null
  photoUrl: string | null
}

interface ApiDirectoryResponse {
  districts?: ApiDistrict[]
  partners?: ApiPartner[]
}

export interface StcciLinkProfile {
  name: string
  short: string
  logo: string
  url: string
}

export interface DirectoryState {
  districts: District[]
  partners: PartnerProfile[]
  stcci: StcciLinkProfile
  fromApi: boolean
}

const STATIC_DISTRICT_BY_KEY = new Map(DISTRICTS.map((d) => [d.key, d]))
const STATIC_PARTNER_BY_KEY = new Map(PARTNERS.map((p) => [p.key, p]))

function mapApiDistricts(apiDistricts: ApiDistrict[]): District[] {
  return apiDistricts.map((d) => {
    const fallback = STATIC_DISTRICT_BY_KEY.get(d.slug)
    return {
      key: d.slug,
      short: d.shortName,
      name: d.name,
      capital: fallback?.capital ?? d.shortName,
      logo: d.logoUrl ?? fallback?.logo ?? '',
      accent: d.accentColor || fallback?.accent || '#28458b',
      schools: d.schools.map((s) => {
        const fallbackSchool = fallback?.schools.find(
          (fs) => fs.name.toLowerCase() === s.name.toLowerCase(),
        )
        return {
          name: s.name,
          community: s.community,
          img: s.coverImageUrl ?? fallbackSchool?.img ?? '',
        }
      }),
    }
  })
}

function mapApiPartners(apiPartners: ApiPartner[]): {
  partners: PartnerProfile[]
  stcci: StcciLinkProfile
} {
  const sponsors = apiPartners
    .filter((p) => p.roleType === 'sponsor')
    .map((p): PartnerProfile => {
      const fallback = STATIC_PARTNER_BY_KEY.get(p.slug)
      return {
        key: p.slug,
        name: p.name,
        short: p.shortName,
        shortContext: p.tagline ?? fallback?.shortContext ?? '',
        logo: p.logoUrl ?? fallback?.logo ?? '',
        photo: p.photoUrl ?? fallback?.photo ?? '',
        photoPos: fallback?.photoPos,
        darkLogoSurface: fallback?.darkLogoSurface,
        url: p.websiteUrl ?? fallback?.url ?? '#',
        accent: p.accentColor || fallback?.accent || '#28458b',
      }
    })

  const apiStcci = apiPartners.find((p) => p.slug === 'stcci')
  const stcci: StcciLinkProfile = apiStcci
    ? {
        name: apiStcci.name,
        short: apiStcci.shortName,
        logo: apiStcci.logoUrl ?? STCCI_PROFILE.logo,
        url: apiStcci.websiteUrl ?? STCCI_PROFILE.url,
      }
    : STCCI_PROFILE

  return {
    partners: sponsors.length > 0 ? sponsors : PARTNERS,
    stcci,
  }
}

let cachedState: DirectoryState | null = null
let inflightPromise: Promise<DirectoryState> | null = null

async function fetchDirectoryState(): Promise<DirectoryState> {
  if (cachedState) return cachedState
  if (inflightPromise) return inflightPromise

  const promise = fetch('/api/directory')
    .then(async (res) => {
      if (!res.ok) throw new Error(`API ${res.status}`)
      return res.json() as Promise<ApiDirectoryResponse>
    })
    .then((data): DirectoryState => {
      const districts =
        Array.isArray(data.districts) && data.districts.length > 0
          ? mapApiDistricts(data.districts)
          : DISTRICTS
      const mappedPartners =
        Array.isArray(data.partners) && data.partners.length > 0
          ? mapApiPartners(data.partners)
          : { partners: PARTNERS, stcci: STCCI_PROFILE }

      const resolved: DirectoryState = {
        districts,
        partners: mappedPartners.partners,
        stcci: mappedPartners.stcci,
        fromApi: true,
      }
      cachedState = resolved
      return resolved
    })
    .catch((): DirectoryState => ({
      districts: DISTRICTS,
      partners: PARTNERS,
      stcci: STCCI_PROFILE,
      fromApi: false,
    }))
    .finally(() => {
      inflightPromise = null
    })

  inflightPromise = promise
  return promise
}

export function useDirectory(): DirectoryState {
  const [state, setState] = useState<DirectoryState>(
    () =>
      cachedState ?? {
        districts: DISTRICTS,
        partners: PARTNERS,
        stcci: STCCI_PROFILE,
        fromApi: false,
      },
  )

  useEffect(() => {
    if (cachedState?.fromApi) return
    let cancelled = false
    void fetchDirectoryState().then((next) => {
      if (!cancelled && next.fromApi) {
        setState(next)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

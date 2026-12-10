import { FAQS } from '@/data/brightstart'

export type PublicView = 'landing' | 'faq' | 'gallery' | 'login'

const SITE_ORIGIN = 'https://stccijubileebrightstart.org'

interface RouteSeoSpec {
  title: string
  description: string
  canonicalUrl: string
  robots: string
  jsonLd?: Record<string, unknown>
}

const ROUTE_SEO: Record<PublicView, RouteSeoSpec> = {
  landing: {
    title: "Bright Start (Jubilee & TEN Partners) — STEM Education in Ghana's Western Region",
    description:
      "The Jubilee & TEN Bright Start Project is a 3-year STEM education initiative implemented by STCCI across 14 partner schools and 7 coastal districts in Ghana's Western Region.",
    canonicalUrl: `${SITE_ORIGIN}/`,
    robots: 'index, follow, max-image-preview:large',
  },
  gallery: {
    title: 'Gallery & Impact Stories — Bright Start STEM Initiative',
    description:
      "Explore classroom moments, robotics workshops, partner school milestones, and STEM impact stories across 7 coastal districts in Ghana's Western Region.",
    canonicalUrl: `${SITE_ORIGIN}/gallery`,
    robots: 'index, follow, max-image-preview:large',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${SITE_ORIGIN}/gallery#webpage`,
      url: `${SITE_ORIGIN}/gallery`,
      name: 'Bright Start Gallery & Impact Stories',
      description:
        "Visual stories and school highlights from the Bright Start STEM initiative across Ghana's Western Region.",
      isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    },
  },
  faq: {
    title: 'Frequently Asked Questions — Bright Start',
    description:
      'Answers to common questions about the Bright Start STEM education initiative, the Learning Management System (LMS) portal, user roles, and technical support.',
    canonicalUrl: `${SITE_ORIGIN}/faq`,
    robots: 'index, follow, max-image-preview:large',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${SITE_ORIGIN}/faq#webpage`,
      url: `${SITE_ORIGIN}/faq`,
      mainEntity: FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  },
  login: {
    title: 'Portal Log In — Bright Start',
    description:
      'Sign in to the Bright Start LMS & M&E Portal for educators, coordinators, headteachers, and directors.',
    canonicalUrl: `${SITE_ORIGIN}/login`,
    robots: 'noindex, nofollow',
  },
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonicalLink(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function setRouteJsonLd(payload?: Record<string, unknown>): void {
  const id = 'bs-route-jsonld'
  const existing = document.getElementById(id)
  if (!payload) {
    existing?.remove()
    return
  }
  const script = existing ?? document.createElement('script')
  script.id = id
  script.setAttribute('type', 'application/ld+json')
  script.textContent = JSON.stringify(payload)
  if (!existing) {
    document.head.appendChild(script)
  }
}

export function applyPageSeo(view: PublicView): void {
  const spec = ROUTE_SEO[view]
  document.title = spec.title
  setMetaTag('name', 'description', spec.description)
  setMetaTag('name', 'robots', spec.robots)
  setMetaTag('property', 'og:title', spec.title)
  setMetaTag('property', 'og:description', spec.description)
  setMetaTag('property', 'og:url', spec.canonicalUrl)
  setMetaTag('name', 'twitter:title', spec.title)
  setMetaTag('name', 'twitter:description', spec.description)
  setCanonicalLink(spec.canonicalUrl)
  setRouteJsonLd(spec.jsonLd)
}

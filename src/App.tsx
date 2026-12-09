import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { GalleryApp } from '@/apps/gallery/GalleryApp'
import { AboutJourneySection } from '@/components/brightstart/AboutJourneySection'
import { CoastalDistrictsSection } from '@/components/brightstart/CoastalDistrictsSection'
import { FaqPage } from '@/components/brightstart/FaqPage'
import { HeroSection } from '@/components/brightstart/HeroSection'
import { LmsPortalSection } from '@/components/brightstart/LmsPortalSection'
import { PartnersShowcase } from '@/components/brightstart/PartnersShowcase'
import { PillarsSection } from '@/components/brightstart/PillarsSection'
import { PortalLoginPage } from '@/components/brightstart/PortalLoginPage'
import {
  SchoolLightboxModal,
  type SchoolLightboxTarget,
} from '@/components/brightstart/SchoolLightboxModal'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'
import { SectionHeading } from '@/components/brightstart/SectionHeading'
import { SectionRailNav } from '@/components/brightstart/SectionRailNav'
import { SiteFooter } from '@/components/brightstart/SiteFooter'
import { SplashScreen } from '@/components/brightstart/SplashScreen'
import { SubpageHeader } from '@/components/brightstart/SubpageHeader'
import { applyPageSeo, type PublicView } from '@/lib/seo'

type ViewMode = PublicView

function getViewFromLocation(): ViewMode {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  if (pathname === '/faq') return 'faq'
  if (pathname === '/gallery') return 'gallery'
  if (pathname === '/login') return 'login'

  const hash = window.location.hash
  if (hash === '#/faq') return 'faq'
  if (hash === '#/gallery') return 'gallery'
  if (hash === '#/login') return 'login'
  return 'landing'
}

function getPathForView(view: ViewMode): string {
  if (view === 'faq') return '/faq'
  if (view === 'gallery') return '/gallery'
  if (view === 'login') return '/login'
  return '/'
}

const CURRENT_YEAR = new Date().getFullYear()

const PORTAL_LOGIN_URL = (() => {
  const configured = (import.meta.env.VITE_PORTAL_APP_URL ?? '').trim().replace(/\/$/, '')
  if (configured) return `${configured}/login`
  return import.meta.env.DEV ? 'http://localhost:5176/login' : null
})()

const HOMEPAGE_CRITICAL_ASSETS = [
  '/hero-student.png',
  '/logo.PNG',
  '/lms-elearning.jpg',
  '/images/schools/stjohn.jpg',
  '/images/schools/abuesi.jpg',
  '/images/schools/tanokrom.jpg',
  '/images/schools/cape3.jpg',
  '/images/schools/ankobra.jpg',
]

export function App() {
  const [view, setView] = useState<ViewMode>(() => getViewFromLocation())
  const [previousView, setPreviousView] = useState<Exclude<ViewMode, 'login'>>('landing')
  const [showInitialSplash] = useState(() => getViewFromLocation() === 'landing')
  const [heroRevealed, setHeroRevealed] = useState(() => getViewFromLocation() !== 'landing')
  const [scrolledPastHero, setScrolledPastHero] = useState(false)
  const [lightboxTarget, setLightboxTarget] = useState<SchoolLightboxTarget | null>(null)

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 560)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    // Normalize legacy hash routes (#/faq, #/gallery) to clean canonical paths.
    const hash = window.location.hash
    if (hash === '#/faq' || hash === '#/gallery') {
      const cleanPath = hash === '#/faq' ? '/faq' : '/gallery'
      window.history.replaceState(null, '', cleanPath + window.location.search)
    }

    const syncLocation = () => {
      setView(getViewFromLocation())
    }
    window.addEventListener('popstate', syncLocation)
    window.addEventListener('hashchange', syncLocation)
    return () => {
      window.removeEventListener('popstate', syncLocation)
      window.removeEventListener('hashchange', syncLocation)
    }
  }, [])

  useEffect(() => {
    applyPageSeo(view)
  }, [view])

  const navigateToPage = useCallback((nextView: ViewMode) => {
    setView(nextView)
    const targetPath = getPathForView(nextView)
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath + window.location.search)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (view !== 'landing') {
        setView('landing')
        window.history.pushState(null, '', '/' + window.location.search)
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          })
        })
        return
      }
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    [view]
  )

  const openLoginScreen = useCallback(() => {
    if (PORTAL_LOGIN_URL) {
      window.location.assign(PORTAL_LOGIN_URL)
      return
    }
    if (view !== 'login') {
      setPreviousView(view)
    }
    navigateToPage('login')
  }, [navigateToPage, view])

  useEffect(() => {
    if (view === 'login' && PORTAL_LOGIN_URL) {
      window.location.replace(PORTAL_LOGIN_URL)
    }
  }, [view])

  const handleSplashRevealStart = useCallback(() => {
    setHeroRevealed(true)
  }, [])

  // Dedicated Full-Screen Portal Login Route (#/login)
  if (view === 'login') {
    const returnLabel =
      previousView === 'gallery'
        ? 'Back to Gallery'
        : previousView === 'faq'
          ? 'Back to FAQs'
          : 'Back to BrightStart'
    return (
      <PortalLoginPage
        returnLabel={returnLabel}
        onBack={() => navigateToPage(previousView)}
      />
    )
  }

  // Isolated Sub-App Route: BrightStart Gallery App (owns its own topbar, theme, viewer & footer)
  if (view === 'gallery') {
    return (
      <div key="route-gallery" className="bs-page-enter min-h-screen bg-white">
        <GalleryApp
          onExitToSite={() => navigateToPage('landing')}
          onOpenLogin={openLoginScreen}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f6f6f3] text-[#17243a]">
      {/* Initial Loading Splash Curtain (min 2s + waits for homepage assets) */}
      {showInitialSplash && (
        <SplashScreen
          minDurationMs={2000}
          assets={HOMEPAGE_CRITICAL_ASSETS}
          onRevealStart={handleSplashRevealStart}
        />
      )}

      {/* Right-Side Floating Section Flow Rail (Landing Page only) */}
      {view === 'landing' && <SectionRailNav />}

      {/* Floating Sticky Pill Header (appears smoothly after scrolling past the hero) */}
      {view === 'landing' && (
        <div
          className={`fixed inset-x-0 top-2.5 z-40 flex justify-center px-3 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:top-4 sm:px-4 ${
            scrolledPastHero
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none -translate-y-4 opacity-0'
          }`}
        >
          <div className="flex w-full max-w-[1040px] items-center justify-between gap-2 rounded-full border border-[#e5e3dc] bg-white/92 py-1.5 pr-1.5 pl-3.5 shadow-[0_18px_42px_-16px_rgba(23,36,58,0.22)] backdrop-blur-md sm:gap-4 sm:py-2.5 sm:pr-2.5 sm:pl-6">
            <a href="#hero" className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden sm:h-11 sm:w-11">
                <img
                  src="/logo.PNG"
                  alt="BrightStart"
                  className="h-full w-full scale-[2.15] object-contain"
                />
              </span>
              <span className="font-heading text-[16.5px] font-extrabold tracking-tight text-[#17243a] sm:text-[21px]">
                Bright<span className="text-[#f08a18]">Start</span>
              </span>
            </a>

            <div className="flex-1" />

            <div className="flex items-center gap-3 sm:gap-8">
              <nav aria-label="Floating header pages" className="hidden items-center gap-6 md:flex md:gap-8">
                <button
                  type="button"
                  onClick={() => navigateToPage('faq')}
                  className="bs-tactile text-[16px] font-semibold text-[#475569] hover:text-[#17243a] sm:text-[17px]"
                >
                  FAQs
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('gallery')}
                  className="bs-tactile text-[16px] font-semibold text-[#475569] hover:text-[#17243a] sm:text-[17px]"
                >
                  Our Gallery
                </button>
              </nav>

              <button
                type="button"
                onClick={openLoginScreen}
                className="bs-tactile group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#17243a] py-1.5 pr-1.5 pl-3.5 font-heading text-[12.5px] font-semibold text-white hover:bg-[#28458b] sm:gap-2.5 sm:py-2 sm:pr-2 sm:pl-5 sm:text-[16px]"
              >
                <span>Portal Log In</span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-8 sm:w-8">
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Standalone FAQ Subpage Header */}
      {view === 'faq' && (
        <SubpageHeader
          activePage="faq"
          onGoHome={() => navigateToPage('landing')}
          onOpenFaq={() => navigateToPage('faq')}
          onOpenGallery={() => navigateToPage('gallery')}
          onOpenLogin={openLoginScreen}
        />
      )}

      <main key={`route-${view}`} className="bs-page-enter">
          {view === 'faq' ? (
            <FaqPage />
          ) : (
            <>
              <div className="hero-about-gradient">
                {/* Sculpted Editorial Hero */}
                <HeroSection
                  onOpenLogin={openLoginScreen}
                  onOpenGallery={() => navigateToPage('gallery')}
                  onOpenFaq={() => navigateToPage('faq')}
                  revealed={heroRevealed}
                />
              </div>

              {/* About Section */}
              <section id="about" className="px-3 py-10 sm:px-5 lg:px-7 lg:py-16">
                <div className="mx-auto max-w-[1380px]">
                  <ScrollReveal>
                    <SectionHeading
                      kicker="Learn more about the initiative"
                      firstLine="ABOUT"
                      secondLine="THE PROJECT"
                      className="mb-8 border-b border-[#e5e3dc] pb-8 lg:mb-10 lg:pb-10"
                    />
                  </ScrollReveal>

                  <AboutJourneySection />
                </div>
              </section>

              {/* Three Pillars — Full-Width Rectangular Warm Sandstone-Brown Band */}
              <section
                id="pillars"
                className="relative my-8 w-full overflow-hidden border-y border-[#dfd1be] bg-[#efe5d8] py-16 sm:py-20 lg:my-12 lg:py-24"
              >
                {/* Subtle Multi-Color Top Architectural Accent Strip */}
                <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-[3px]">
                  <span className="flex-1 bg-[#cc2222]" />
                  <span className="flex-1 bg-[#7c3f1d]" />
                  <span className="flex-1 bg-[#28458b]" />
                  <span className="flex-1 bg-[#0e6b40]" />
                  <span className="flex-1 bg-[#f08a18]" />
                </div>

                {/* Soft Warm Ambient Glows */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#ffffff]/45 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -bottom-24 h-80 w-80 rounded-full bg-[#cc2222]/[0.06] blur-3xl"
                />

                <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
                  <ScrollReveal>
                    <SectionHeading
                      kicker="The foundation of our approach"
                      kickerPosition="right"
                      firstLine="OUR"
                      secondLine="PILLARS"
                      firstLineClassName="text-[#2c1d15]"
                      secondLineClassName="text-[#cc2222]"
                      kickerClassName="text-[#7c3f1d]"
                      dotClassName="bg-[#cc2222]"
                      className="mb-12 border-b border-[#dfd1be] pb-10 lg:mb-14 lg:pb-12"
                    />
                  </ScrollReveal>

                  <PillarsSection />
                </div>
              </section>

              {/* Covered Coastal Districts */}
              <section id="districts" className="px-3 py-14 sm:px-5 lg:px-7 lg:py-20">
                <div className="mx-auto max-w-[1380px]">
                  <ScrollReveal>
                    <SectionHeading
                      kicker="Regional reach • 7 coastal districts"
                      firstLine="COASTAL"
                      secondLine="DISTRICTS"
                      description="Select any of the seven coastal districts to explore its partner schools across Ghana's Western Region."
                      className="mb-12 border-b border-[#e5e3dc] pb-10 lg:mb-14 lg:pb-12"
                    />
                  </ScrollReveal>

                  <CoastalDistrictsSection onOpenLightbox={setLightboxTarget} />
                </div>
              </section>

              {/* Continuous 3-Color Gradient Band (Royal Blue -> Golden Amber -> Coastal Emerald) */}
              <div className="lms-partners-gradient">
                {/* STEM & Digital LMS Spotlight */}
                <LmsPortalSection
                  onOpenLogin={openLoginScreen}
                  onOpenFaq={() => navigateToPage('faq')}
                />

                {/* Partners Section */}
                <section id="partners" className="px-3 pt-12 pb-20 sm:px-5 lg:px-7 lg:pt-16 lg:pb-24">
                  <div className="mx-auto max-w-[1380px]">
                    <ScrollReveal>
                      <SectionHeading
                        kicker="Collaborating for transformation"
                        firstLine="OUR"
                        secondLine="PARTNERS"
                        description="Backed by the Jubilee and TEN Partners consortium and implemented by STCCI across coastal Western Region."
                        className="mb-12 lg:mb-14"
                      />
                    </ScrollReveal>

                    <PartnersShowcase />
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Closing Collapsible Footer */}
          <SiteFooter
            currentYear={CURRENT_YEAR}
            onOpenLogin={openLoginScreen}
            onNavigateSection={navigateToSection}
            onNavigatePage={navigateToPage}
          />
        </main>

      {/* Expanding Accordion School & District Photo Lightbox */}
      <SchoolLightboxModal
        target={lightboxTarget}
        onClose={() => setLightboxTarget(null)}
        onOpenGallery={() => navigateToPage('gallery')}
      />
    </div>
  )
}

export default App

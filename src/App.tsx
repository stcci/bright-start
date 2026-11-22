import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
} from 'lucide-react'
import { GalleryApp } from '@/apps/gallery/GalleryApp'
import { AboutJourneySection } from '@/components/brightstart/AboutJourneySection'
import { CoastalDistrictsSection } from '@/components/brightstart/CoastalDistrictsSection'
import { FaqPage } from '@/components/brightstart/FaqPage'
import { FoundationsShowcase } from '@/components/brightstart/FoundationsShowcase'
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
import { WidgetCardsShowcase } from '@/components/brightstart/WidgetCardsShowcase'

type ViewMode = 'landing' | 'faq' | 'gallery' | 'login' | 'foundations' | 'widgets'

function getViewFromHash(): ViewMode {
  const hash = window.location.hash
  if (hash === '#/faq') return 'faq'
  if (hash === '#/gallery') return 'gallery'
  if (hash === '#/login') return 'login'
  if (hash === '#/foundations') return 'foundations'
  if (hash === '#/widgets') return 'widgets'
  return 'landing'
}

const CURRENT_YEAR = new Date().getFullYear()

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
  const [view, setView] = useState<ViewMode>(() => getViewFromHash())
  const [previousView, setPreviousView] = useState<Exclude<ViewMode, 'login'>>('landing')
  const [showInitialSplash] = useState(() => getViewFromHash() === 'landing')
  const [heroRevealed, setHeroRevealed] = useState(() => getViewFromHash() !== 'landing')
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
    const onHashChange = () => {
      setView(getViewFromHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigateToPage = useCallback((nextView: ViewMode) => {
    setView(nextView)
    const targetHash =
      nextView === 'landing' ? '' : `#/${nextView}`
    if (window.location.hash !== targetHash) {
      if (targetHash) {
        window.location.hash = targetHash
      } else {
        window.history.pushState(null, '', window.location.pathname + window.location.search)
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (view !== 'landing') {
        setView('landing')
        window.history.pushState(null, '', window.location.pathname + window.location.search)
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
    if (view !== 'login') {
      setPreviousView(view)
    }
    navigateToPage('login')
  }, [navigateToPage, view])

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
          className={`fixed inset-x-0 top-4 z-40 flex justify-center px-4 transition-all duration-300 ${
            scrolledPastHero
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none -translate-y-4 opacity-0'
          }`}
        >
          <div className="flex w-full max-w-[1040px] items-center justify-between gap-4 rounded-full border border-[#e5e3dc] bg-white/92 py-2.5 pr-2.5 pl-6 shadow-[0_18px_42px_-16px_rgba(23,36,58,0.22)] backdrop-blur-md">
            <a href="#hero" className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden sm:h-11 sm:w-11">
                <img
                  src="/logo.PNG"
                  alt="BrightStart"
                  className="h-full w-full scale-[2.15] object-contain"
                />
              </span>
              <span className="font-heading text-[19px] font-extrabold tracking-tight text-[#17243a] sm:text-[21px]">
                Bright<span className="text-[#f08a18]">Start</span>
              </span>
            </a>

            <div className="flex-1" />

            <div className="flex items-center gap-6 sm:gap-8">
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
                className="bs-tactile group inline-flex items-center gap-2.5 rounded-full bg-[#17243a] py-2 pr-2 pl-5 font-heading text-[15px] font-semibold text-white hover:bg-[#28458b] sm:text-[16px]"
              >
                <span>Portal Log In</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#17243a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Design System Showcase Top Bar (when inspecting Foundations or Widget Kit) */}
      {(view === 'foundations' || view === 'widgets') && (
        <header className="sticky top-0 z-40 border-b border-[#e5e3dc] bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6">
            <button
              type="button"
              onClick={() => navigateToPage('landing')}
              className="inline-flex items-center gap-2 rounded-full border border-[#e5e3dc] bg-[#f6f6f3] px-4 py-2 text-xs font-semibold text-[#17243a] transition-colors hover:bg-[#ebe8e0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Website
            </button>
            <div className="flex items-center gap-1 rounded-full border border-[#e5e3dc] bg-[#f6f6f3] p-1">
              <button
                type="button"
                onClick={() => navigateToPage('foundations')}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  view === 'foundations'
                    ? 'bg-[#17243a] text-white'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Foundations
              </button>
              <button
                type="button"
                onClick={() => navigateToPage('widgets')}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  view === 'widgets'
                    ? 'bg-[#17243a] text-white'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Widget Kit
              </button>
            </div>
          </div>
        </header>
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

      {view === 'widgets' ? (
        <div key="route-widgets" className="bs-page-enter">
          <WidgetCardsShowcase />
        </div>
      ) : view === 'foundations' ? (
        <div key="route-foundations" className="bs-page-enter">
          <FoundationsShowcase />
        </div>
      ) : (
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
      )}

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

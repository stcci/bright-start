import { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Menu,
  Play,
  X,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'

interface HeroSectionProps {
  onOpenLogin: () => void
  onOpenGallery: () => void
  onOpenFaq: () => void
  revealed?: boolean
}

const SCHOOL_AVATARS = [
  { src: '/images/schools/stjohn.jpg', alt: 'St. John The Baptist Primary' },
  { src: '/images/schools/abuesi.jpg', alt: 'Abuesi Methodist Basic' },
  { src: '/images/schools/tanokrom.jpg', alt: 'Tanokrom M/A Basic' },
  { src: '/images/schools/cape3.jpg', alt: 'Cape 3 Points M/A Basic' },
  { src: '/images/schools/ankobra.jpg', alt: 'Ankobra Catholic Basic' },
]

const MOBILE_SECTION_LINKS = [
  { label: 'About Project', href: '#about' },
  { label: 'Our Pillars', href: '#pillars' },
  { label: 'Coastal Districts', href: '#districts' },
  { label: 'LMS Portal', href: '#lms' },
  { label: 'Our Partners', href: '#partners' },
]

export function HeroSection({
  onOpenLogin,
  onOpenGallery,
  onOpenFaq,
  revealed = true,
}: HeroSectionProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const revealClass = (delayClass: string) =>
    `transition-all duration-700 ease-out ${delayClass} ${
      revealed ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
    }`

  return (
    <section id="hero" className="px-3 pt-3 pb-4 sm:px-5 sm:pt-5 lg:px-7 lg:pt-6">
      {/* SVG organic clip-path definition for the sweeping left photo panel */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none absolute"
      >
        <defs>
          <clipPath id="hero-organic-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0 L 0.46,0 C 0.56,0 0.61,0.04 0.67,0.10 C 0.73,0.16 0.80,0.16 0.88,0.21 C 0.97,0.26 1.0,0.40 0.99,0.58 C 0.98,0.77 0.91,0.98 0.76,1 L 0,1 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Main Rounded Architectural Hero Canvas */}
      <div className="relative mx-auto max-w-[1380px] overflow-hidden rounded-[26px] border border-white/20 bg-white shadow-[0_32px_88px_-28px_rgba(10,16,28,0.45)] lg:min-h-[720px] lg:rounded-[34px] xl:min-h-[760px]">
        {/* Desktop Sculpted Left Photo Backdrop (underlays the top-left logo seamlessly) */}
        <div className="hero-organic-mask pointer-events-none absolute inset-y-0 left-0 hidden w-[53.5%] overflow-hidden lg:block">
          <ShimmerImage
            src="/hero-student.png"
            alt="Young student solving math equations on a classroom chalkboard"
            toneKey="hero-desktop"
            className="h-full w-full object-cover object-[56%_8%]"
          />
          {/* Soft top-left luminous mist so the logo blends naturally with the photo's white top fade */}
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/80 via-white/30 to-transparent" />
          {/* Gentle bottom warmth scrim so floating white cards pop cleanly */}
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#17243a]/35 via-[#17243a]/10 to-transparent" />
        </div>

        {/* Desktop Floating Overlays over the Left Sculpted Image */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-[53.5%] lg:block">
          {/* Bottom-Left Community Social Proof Card */}
          <button
            type="button"
            onClick={onOpenGallery}
            className="pointer-events-auto group absolute bottom-7 left-[78px] w-[238px] rounded-[20px] border border-white/80 bg-white/95 px-4 py-3.5 text-center shadow-[0_22px_48px_-14px_rgba(23,36,58,0.34)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-white xl:bottom-8 xl:left-[86px]"
          >
            <div className="flex items-center justify-center -space-x-2">
              {SCHOOL_AVATARS.map((avatar) => (
                <ShimmerImage
                  key={avatar.alt}
                  src={avatar.src}
                  alt={avatar.alt}
                  toneKey={`hero-avatar-${avatar.alt}`}
                  wrapperClassName="relative block h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-xs"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              ))}
            </div>
            <p className="mt-2.5 font-heading text-[15px] font-bold text-[#17243a]">
              14 Partner Schools
            </p>
            <p className="mt-0.5 text-[13px] font-semibold text-[#f08a18]">
              +1,000 Students Reached
            </p>
          </button>

          {/* Bottom-Left Vertical STCCI Identity Notch with Scrolling Marquee & Concave Fillets */}
          <a
            href="https://stcci.org"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit Sekondi-Takoradi Chamber of Commerce & Industry (stcci.org)"
            className="pointer-events-auto group absolute bottom-0 left-0 flex h-[282px] w-[58px] flex-col items-center justify-between rounded-tr-[28px] bg-white pt-4 pb-5 transition-colors"
          >
            {/* Top concave inverted fillet */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute -top-6 left-0 h-6 w-6 text-white"
            >
              <path d="M0 0 L0 24 L24 24 A24 24 0 0 1 0 0 Z" fill="currentColor" />
            </svg>
            {/* Bottom-right concave inverted fillet */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute bottom-0 -right-6 h-6 w-6 text-white"
            >
              <path d="M0 0 L0 24 L24 24 A24 24 0 0 1 0 0 Z" fill="currentColor" />
            </svg>

            {/* Subtle left STCCI bi-color identity bar */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-7 bottom-6 left-0 flex w-[3px] flex-col overflow-hidden rounded-r-full"
            >
              <span className="flex-1 bg-[#0e6b40]" />
              <span className="h-14 bg-[#dc3509]" />
            </span>

            {/* Scrolling Chamber Name in STCCI Deep Forest Green */}
            <div className="stcci-marquee-mask relative w-full flex-1 overflow-hidden">
              <div className="animate-stcci-marquee flex flex-col items-center group-hover:[animation-play-state:paused]">
                {[0, 1].map((copy) => (
                  <span
                    key={copy}
                    aria-hidden={copy === 1}
                    className="writing-vertical flex shrink-0 items-center gap-3 py-2 text-[11px] font-bold tracking-[0.02em] whitespace-nowrap text-[#0e6b40]"
                  >
                    <span>Sekondi-Takoradi Chamber of Commerce &amp; Industry</span>
                    <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-[1.5px] bg-[#dc3509]" />
                  </span>
                ))}
              </div>
            </div>

            {/* Signature STCCI Vermilion Square Accent */}
            <span className="my-1.5 h-1.5 w-1.5 shrink-0 rounded-[1.5px] bg-[#dc3509]" />

            {/* Bottom: Bold STCCI Mark in Official Vermilion Red-Orange */}
            <span className="writing-vertical shrink-0 font-heading text-[15px] font-black tracking-[0.08em] text-[#dc3509] transition-transform duration-200 group-hover:scale-105">
              STCCI
            </span>
          </a>
        </div>

        {/* Integrated Top Navigation Bar */}
        <header className="relative z-30 flex items-center justify-between gap-2 px-3.5 py-3 sm:gap-4 sm:px-8 sm:py-5 lg:px-10 lg:py-6">
          {/* Brand Logo */}
          <a href="#hero" className="group flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden sm:h-14 sm:w-14">
              <img
                src="/logo.PNG"
                alt="BrightStart Logo"
                className="h-full w-full scale-[2.15] object-contain transition-transform duration-200 group-hover:scale-[2.25]"
              />
            </span>
            <span className="font-heading text-[18px] font-extrabold tracking-tight text-[#17243a] sm:text-[27px]">
              Bright<span className="text-[#f08a18]">Start</span>
            </span>
          </a>

          {/* Spacer between Brand Logo and Trailing Items */}
          <div className="flex-1" />

          {/* Trailing Pages (FAQs, Our Gallery) + Portal Log In + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-8">
            <nav aria-label="Primary pages" className="hidden items-center gap-7 lg:flex lg:gap-9">
              <button
                type="button"
                onClick={onOpenFaq}
                className="bs-tactile pb-1 text-[17px] font-semibold text-[#475569] hover:text-[#17243a] xl:text-[18px]"
              >
                FAQs
              </button>
              <button
                type="button"
                onClick={onOpenGallery}
                className="bs-tactile pb-1 text-[17px] font-semibold text-[#475569] hover:text-[#17243a] xl:text-[18px]"
              >
                Our Gallery
              </button>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenLogin}
                className="bs-tactile group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#17243a] py-1.5 pr-1.5 pl-3.5 font-heading text-[12.5px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(23,36,58,0.45)] hover:bg-[#28458b] sm:gap-3 sm:py-2 sm:pr-2 sm:pl-6 sm:text-[16.5px]"
              >
                <span>Portal Log In</span>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-9 sm:w-9">
                  <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </button>

              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="bs-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e7e5df] bg-white text-[#17243a] sm:h-11 sm:w-11 lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="relative z-30 border-y border-[#ebe8e0] bg-white/95 px-6 py-4 backdrop-blur-md lg:hidden">
            <div className="flex flex-col gap-3">
              {MOBILE_SECTION_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[15px] font-semibold text-[#334155] hover:text-[#17243a]"
                >
                  {item.label}
                </a>
              ))}
              <div className="my-1 border-t border-[#ebe8e0]" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenFaq()
                }}
                className="text-left text-[15px] font-semibold text-[#17243a] hover:text-[#f08a18]"
              >
                FAQs
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenGallery()
                }}
                className="text-left text-[15px] font-semibold text-[#17243a] hover:text-[#f08a18]"
              >
                Our Gallery
              </button>
            </div>
          </div>
        )}

        {/* Mobile / Tablet Sculpted Photo Card (visible below lg) */}
        <div className="px-5 pt-2 sm:px-8 lg:hidden">
          <div className="relative h-[340px] overflow-hidden rounded-[24px] sm:h-[400px]">
            <ShimmerImage
              src="/hero-student.png"
              alt="Young student solving math equations on a classroom chalkboard"
              toneKey="hero-mobile"
              className="h-full w-full object-cover object-[58%_18%]"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#17243a]/50 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
              <div className="rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
                <p className="font-heading text-xs font-bold text-[#17243a]">14 Partner Schools</p>
                <p className="text-[11px] font-semibold text-[#f08a18]">
                  7 Coastal Districts • Western Region
                </p>
              </div>
              <a
                href="https://stcci.org"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-2xl bg-white/95 px-3.5 py-2 text-right shadow-lg backdrop-blur-md sm:block"
              >
                <p className="font-heading text-xs font-black tracking-wide text-[#dc3509]">
                  STCCI
                </p>
                <p className="text-[10px] font-semibold text-[#0e6b40]">
                  Sekondi-Takoradi Chamber
                </p>
              </a>
            </div>
          </div>
        </div>

        {/* Right Editorial Content Column */}
        <div className="relative z-20 flex flex-col justify-between px-5 pt-8 pb-7 sm:px-8 lg:ml-[54.5%] lg:min-h-[630px] lg:px-8 lg:pt-10 lg:pb-10 xl:min-h-[670px] xl:px-12">
          <div className="max-w-[540px]">
            {/* STCCI Green Pill Eyebrow Badge */}
            <div
              className={`inline-flex items-center gap-2 rounded-full bg-[#0e6b40] px-4 py-1.5 shadow-sm shadow-[#0e6b40]/20 ${revealClass('delay-150')}`}
            >
              <span className="h-2 w-2 rounded-full bg-[#f9a21a]" />
              <span className="text-[13.5px] font-semibold tracking-wide text-white">
                Inspires
              </span>
            </div>

            {/* Bold Editorial Display Headline */}
            <h1
              className={`mt-5 font-heading text-[36px] leading-[1.08] font-bold tracking-[-0.03em] text-[#17243a] sm:text-[44px] lg:text-[44px] xl:text-[50px] ${revealClass('delay-200')}`}
            >
              Excellence Through
              <br />
              <span className="text-[#f08a18]">STEM Education</span>
            </h1>

            {/* Crisp Muted Description */}
            <p
              className={`mt-5 max-w-[500px] text-[16.5px] leading-[1.7] text-[#64748b] sm:text-[17.5px] ${revealClass('delay-300')}`}
            >
              The Bright Start Project is an initiative aimed at revolutionizing public education
              through STEM education, teacher training, and infrastructure development in the 7
              coastal districts of the Western Region of Ghana.
            </p>

            {/* Primary & Secondary Action Row */}
            <div
              className={`mt-7 flex flex-wrap items-center gap-5 sm:gap-6 ${revealClass('delay-[380ms]')}`}
            >
              <a
                href="#about"
                className="bs-tactile group inline-flex items-center gap-2.5 rounded-full bg-[#17243a] px-7 py-3.5 font-heading text-[15.5px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(23,36,58,0.45)] hover:-translate-y-0.5 hover:bg-[#28458b]"
              >
                <span>Learn More</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>

              <button
                type="button"
                onClick={onOpenGallery}
                className="bs-tactile group inline-flex items-center gap-2.5 text-[15.5px] font-semibold text-[#17243a]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#cbd5e1] bg-white text-[#17243a] transition-all duration-200 group-hover:border-[#17243a] group-hover:bg-[#17243a] group-hover:text-white">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
                <span className="border-b border-[#17243a]/50 pb-0.5 transition-colors group-hover:border-[#f08a18] group-hover:text-[#f08a18]">
                  Explore Gallery
                </span>
              </button>
            </div>
          </div>

          {/* Bottom-Right Horizontal Warm Feature Preview Card */}
          <div
            className={`relative mt-9 flex flex-col gap-4 rounded-[22px] border border-[#ebe8e0] bg-[#f4f2ec] p-3.5 sm:flex-row sm:items-center sm:gap-5 sm:pr-5 lg:mt-10 ${revealClass('delay-[460ms]')}`}
          >
            <div className="h-[130px] w-full shrink-0 overflow-hidden rounded-[16px] sm:h-[116px] sm:w-[178px]">
              <ShimmerImage
                src="/STEM.jpg"
                alt="Hands-on STEM laboratory session in the Western Region"
                toneKey="hero-stem-preview"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between pr-12 sm:py-1">
              <p className="text-[15px] leading-[1.6] font-medium text-[#475569]">
                Get lesson plan clarity and real-time STEM progress tracking across all 7 coastal
                districts of the Western Region of Ghana.
              </p>
              <span className="mt-2 inline-block text-[12.5px] font-semibold tracking-wide text-[#94a3b8] uppercase">
                Jubilee &amp; TEN Partners Initiative
              </span>
            </div>

            <a
              href="#about"
              aria-label="Scroll to About the Project"
              className="absolute right-4 bottom-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#17243a] text-white shadow-md transition-all duration-200 hover:translate-y-0.5 hover:bg-[#f08a18]"
            >
              <ArrowDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { STCCI_PROFILE } from '@/data/brightstart'
import { useDirectory } from '@/data/useDirectory'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'

function handleLogoFallback(e: React.SyntheticEvent<HTMLImageElement>) {
  const el = e.currentTarget
  if (!el.dataset.fallbackApplied) {
    el.dataset.fallbackApplied = 'true'
    el.src = '/logo.PNG'
  }
}

export function PartnersShowcase() {
  const { partners, stcci } = useDirectory()
  const [expandedIdx, setExpandedIdx] = useState(0)

  return (
    <div className="space-y-14 lg:space-y-20">
      {/* PART 1: 5 Hover-Expanding Partner Photo Cards + Stacked Editorial Statement */}
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: 5 Hover-Expanding Photo Cards with Vertical-to-Horizontal Label Transition */}
        <ScrollReveal className="lg:col-span-8" scale>
          {/* Desktop & Tablet Accordion Strip (>= md) */}
          <div className="hidden h-[470px] gap-3.5 md:flex lg:h-[510px]">
            {partners.map((partner, idx) => {
              const isExpanded = idx === expandedIdx
              return (
                <article
                  key={partner.key}
                  tabIndex={0}
                  onMouseEnter={() => setExpandedIdx(idx)}
                  onFocus={() => setExpandedIdx(idx)}
                  onClick={() => setExpandedIdx(idx)}
                  style={{
                    flexGrow: isExpanded ? 3.25 : 0.78,
                    flexShrink: 1,
                    flexBasis: '0%',
                    transition:
                      'flex-grow 680ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 450ms ease',
                  }}
                  className={`group relative cursor-pointer overflow-hidden rounded-[22px] bg-[#17243a] will-change-[flex-grow] ${
                    isExpanded
                      ? 'shadow-[0_24px_54px_-18px_rgba(23,36,58,0.34)]'
                      : 'shadow-[0_12px_30px_-18px_rgba(23,36,58,0.2)]'
                  }`}
                >
                  {/* Full-Bleed Real Company Photograph */}
                  <ShimmerImage
                    src={partner.photo}
                    alt={`${partner.name} operations`}
                    toneKey={`partner-desktop-${partner.key}`}
                    className={`h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      partner.photoPos ?? 'object-center'
                    } ${isExpanded ? 'scale-[1.04]' : 'scale-100 brightness-[0.86] group-hover:scale-[1.03]'}`}
                    loading="lazy"
                  />

                  {/* Bottom Scrim for Crisp White Label & Button Contrast */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/22 to-black/10"
                  />

                  {/* Expanded Top-Left Partner Brand Logo Badge */}
                  <div
                    className={`absolute top-5 left-5 z-20 transition-all duration-400 ${
                      isExpanded
                        ? 'translate-y-0 opacity-100 delay-150'
                        : 'pointer-events-none -translate-y-2 opacity-0'
                    }`}
                  >
                    <div
                      className={`inline-flex items-center justify-center rounded-2xl px-5 py-3 shadow-lg backdrop-blur-md ${
                        partner.darkLogoSurface
                          ? 'bg-[#17243a]/92 ring-1 ring-white/15'
                          : 'bg-white/96 ring-1 ring-black/5'
                      }`}
                    >
                      <img
                        src={partner.logo || '/logo.PNG'}
                        alt={partner.name}
                        onError={handleLogoFallback}
                        className="max-h-11 w-auto max-w-[220px] object-contain sm:max-h-12 sm:max-w-[245px]"
                      />
                    </div>
                  </div>

                  {/* Single Pivoting Partner Title: smoothly swings 90° from vertical (-90deg) to horizontal (0deg) */}
                  <h3
                    style={{
                      transformOrigin: '0% 100%',
                      transform: isExpanded
                        ? 'translate3d(0px, -9px, 0) rotate(0deg)'
                        : 'translate3d(30px, -4px, 0) rotate(-90deg)',
                      transition:
                        'transform 660ms cubic-bezier(0.22, 1, 0.36, 1), font-size 500ms ease',
                    }}
                    className="pointer-events-none absolute bottom-6 left-6 z-20 font-heading text-[22px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-white drop-shadow-sm will-change-transform"
                  >
                    {partner.name}
                  </h3>

                  {/* Expanded Bottom Row: Direct Visit Button */}
                  <div
                    className={`absolute inset-x-0 bottom-0 z-20 flex items-end justify-end px-6 pb-5 text-white transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isExpanded
                        ? 'translate-y-0 opacity-100 delay-200'
                        : 'pointer-events-none translate-y-4 opacity-0'
                    }`}
                  >
                    <a
                      href={partner.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="bs-tactile group/btn inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4.5 py-2.5 font-heading text-[13.5px] font-bold text-[#17243a] shadow-lg hover:bg-[#f08a18] hover:text-white"
                    >
                      <span>Visit</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </a>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Mobile Horizontal Snap Cards (< md) */}
          <div className="flex gap-3.5 overflow-x-auto pb-2 md:hidden">
            {partners.map((partner) => (
              <article
                key={partner.key}
                className="relative h-[340px] w-[275px] shrink-0 overflow-hidden rounded-[22px] bg-[#17243a] shadow-lg"
              >
                <ShimmerImage
                  src={partner.photo}
                  alt={partner.name}
                  toneKey={`partner-mobile-${partner.key}`}
                  className={`h-full w-full object-cover ${partner.photoPos ?? 'object-center'}`}
                  loading="lazy"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                />
                <div className="absolute top-4 left-4">
                  <div
                    className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 shadow-md ${
                      partner.darkLogoSurface
                        ? 'bg-[#17243a]/92 ring-1 ring-white/15'
                        : 'bg-white/96 ring-1 ring-black/5'
                    }`}
                  >
                    <img
                      src={partner.logo || '/logo.PNG'}
                      alt={partner.name}
                      onError={handleLogoFallback}
                      className="max-h-9 w-auto max-w-[180px] object-contain"
                    />
                  </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 p-5 text-white">
                  <h3 className="min-w-0 truncate font-heading text-lg font-bold">
                    {partner.name}
                  </h3>
                  <a
                    href={partner.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-2 font-heading text-xs font-bold text-[#17243a]"
                  >
                    <span>Visit</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </ScrollReveal>

        {/* Right: Bold Stacked Editorial Statement */}
        <ScrollReveal className="lg:col-span-4 lg:pl-4" delayMs={130}>
          <p className="font-heading text-[48px] leading-[1.02] font-bold tracking-[-0.04em] text-[#17243a] sm:text-[58px] xl:text-[66px]">
            <span className="block">Partners</span>
            <span className="block">Bringing It</span>
            <span className="block font-editorial font-semibold italic text-[#f08a18]">
              To Life.
            </span>
          </p>

          <p className="mt-5 max-w-[320px] text-[16.5px] leading-[1.68] text-[#475569]">
            The Jubilee &amp; TEN Joint Venture partners powering STEM education across seven
            coastal districts.
          </p>
        </ScrollReveal>
      </div>

      {/* PART 2: Implementing Partner — Clean STCCI-Inspired Open Section */}
      <ScrollReveal className="relative overflow-hidden py-12 sm:py-16 lg:py-20" distance={30}>
        {/* Subtle Architectural Grid Backdrop fading softly into page surface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(16, 36, 31, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 36, 31, 0.055) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 75% 75% at 50% 45%, #000 40%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 75% at 50% 45%, #000 40%, transparent 100%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1160px]">
          {/* Centered STCCI Eyebrow & Editorial Headline */}
          <header className="mx-auto mb-11 max-w-[820px] text-center sm:mb-14">
            <p className="mb-4 inline-flex items-center gap-2.5 text-[13px] font-bold tracking-[0.08em] text-[#dc3509] uppercase">
              <span aria-hidden="true" className="relative inline-flex h-[18px] w-[31px] items-center">
                <span className="block h-[18px] w-[18px] rounded-full bg-[#ff7043]" />
                <span
                  className="-ml-[5px] block h-[18px] w-[18px] rounded-full bg-[#0e6b40]"
                  style={{ clipPath: 'inset(0 0 0 45%)' }}
                />
              </span>
              <span>Implemented By {STCCI_PROFILE.short}</span>
            </p>

            <h3 className="font-editorial text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-[#10241f] sm:text-[46px] lg:text-[54px]">
              {STCCI_PROFILE.headlineTop}
              <br />
              {STCCI_PROFILE.headlineBottom}
            </h3>
          </header>

          {/* Two-Column Content: Simple Context + CTA (Left) & Effort Bars (Right) */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="flex flex-col items-start gap-7 lg:col-span-6">
              <p className="text-[19px] leading-[1.58] font-normal tracking-[-0.015em] text-[#10241f]/85 sm:text-[23px]">
                {STCCI_PROFILE.summary}
              </p>

              <div className="flex flex-wrap items-center gap-6">
                <a
                  href={stcci.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#ea5426] px-7 py-3.5 font-heading text-[16px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(234,84,38,0.45)] hover:-translate-y-0.5 hover:bg-[#dc3509]"
                >
                  <span>Visit stcci.org</span>
                  <ChevronRight className="h-4 w-4" />
                </a>

                <img
                  src={stcci.logo || '/logo.PNG'}
                  alt={stcci.name}
                  onError={handleLogoFallback}
                  className="h-16 w-auto object-contain sm:h-20"
                  loading="lazy"
                />
              </div>
            </div>

            {/* Three STCCI Effort Tracks (Green Track + Coral Ring Bead) */}
            <ul
              aria-label="STCCI implementation efforts for Bright Start"
              className="flex flex-col gap-6 sm:gap-8 lg:col-span-6"
            >
              {STCCI_PROFILE.efforts.map((effort) => (
                <li key={effort} className="group grid gap-3">
                  <span className="font-sans text-[17px] font-bold tracking-[-0.015em] text-[#10241f] transition-colors group-hover:text-[#ea5426] sm:text-[19px]">
                    {effort}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative block h-[6px] w-full rounded-full bg-[#10241f]/[0.08]"
                  >
                    <span className="absolute inset-y-0 left-0 w-[calc(100%-16px)] rounded-full bg-[#0e6b40] transition-all duration-300 ease-out group-hover:w-full" />
                    <span className="absolute top-1/2 right-0 h-5 w-5 -translate-y-1/2 rounded-full border-4 border-[#ff7043] bg-white shadow-[0_0_0_4px_rgba(255,112,67,0.14)] transition-transform duration-200 group-hover:scale-115 group-hover:shadow-[0_0_0_6px_rgba(255,112,67,0.22)]" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </ScrollReveal>
    </div>
  )
}

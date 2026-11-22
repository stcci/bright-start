import { ArrowRight } from 'lucide-react'
import {
  EducatorCoachingIcon,
  LearningPavilionIcon,
  StemDiscoveryIcon,
} from '@/components/brightstart/BrightStartIcons'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'

const JOURNEY_STEPS = [
  {
    number: '01',
    shortNum: '1',
    phase: 'Educators',
    title: 'Teacher Capacity Building',
    description:
      'Empowering educators with modern STEM pedagogy, hands-on workshops, and continuous classroom coaching.',
    icon: EducatorCoachingIcon,
    accentHex: '#28458b',
    badgeBgClass: 'bg-[#e8edf8] text-[#28458b] border-[#c7d6f5]',
    phaseClass: 'text-[#28458b]',
    tileClass:
      'border-white bg-gradient-to-b from-white to-[#f1f5fb] text-[#28458b] shadow-[0_14px_30px_-8px_rgba(40,69,139,0.26),0_2px_6px_rgba(23,36,58,0.06)]',
    watermarkClass: 'text-[#28458b]/[0.08]',
    underlineClass: 'bg-[#28458b]',
    desktopPos: { left: '19%', top: '70%' },
    textOffsetClass: 'w-[275px]',
    watermarkPosClass: '-top-14 left-[155px]',
  },
  {
    number: '02',
    shortNum: '2',
    phase: 'Resources',
    title: 'Teaching & Learning Materials',
    description:
      'Supplying essential STEM kits, structured lesson guides, and digital tools that spark everyday curiosity.',
    icon: StemDiscoveryIcon,
    accentHex: '#e58d0b',
    badgeBgClass: 'bg-[#fef3dc] text-[#b45309] border-[#fde1a9]',
    phaseClass: 'text-[#d97706]',
    tileClass:
      'border-white bg-gradient-to-b from-white to-[#fef7e8] text-[#d97706] shadow-[0_14px_30px_-8px_rgba(240,138,24,0.28),0_2px_6px_rgba(23,36,58,0.06)]',
    watermarkClass: 'text-[#f08a18]/[0.11]',
    underlineClass: 'bg-[#f08a18]',
    desktopPos: { left: '51%', top: '50%' },
    textOffsetClass: 'w-[285px]',
    watermarkPosClass: '-top-14 left-[165px]',
  },
  {
    number: '03',
    shortNum: '3',
    phase: 'Spaces',
    title: 'Classroom & Lab Infrastructure',
    description:
      'Upgrading public classrooms and science spaces into safe, modern environments where learners thrive.',
    icon: LearningPavilionIcon,
    accentHex: '#0e6b40',
    badgeBgClass: 'bg-[#e6f4ec] text-[#0e6b40] border-[#bce3cd]',
    phaseClass: 'text-[#0e6b40]',
    tileClass:
      'border-white bg-gradient-to-b from-white to-[#eef8f2] text-[#0e6b40] shadow-[0_14px_30px_-8px_rgba(14,107,64,0.26),0_2px_6px_rgba(23,36,58,0.06)]',
    watermarkClass: 'text-[#0e6b40]/[0.09]',
    underlineClass: 'bg-[#0e6b40]',
    desktopPos: { left: '76%', top: '17%' },
    textOffsetClass: 'w-[265px]',
    watermarkPosClass: '-top-14 left-[145px]',
  },
] as const

export function AboutJourneySection() {
  return (
    <div className="relative py-2 sm:py-4">
      {/* Chromatic Ambient Halos tying Blue -> Amber -> Emerald gently into the open canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 -right-6 hidden h-[360px] w-[360px] rounded-full bg-[#e6f4ec]/85 blur-sm lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-[10%] hidden h-[260px] w-[260px] rounded-full bg-[#e8edf8]/75 blur-md lg:block"
      />

      {/* Desktop Ascending Chromatic Wave Canvas */}
      <div className="relative hidden h-[650px] w-full lg:block xl:h-[680px]">
        {/* Top-Left Editorial Story Block */}
        <ScrollReveal className="relative z-20 max-w-[490px] pt-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c7d6f5] bg-[#e8edf8]/90 px-4 py-1.5">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#28458b]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#f08a18]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#0e6b40]" />
            </span>
            <span className="font-heading text-[12.5px] font-bold tracking-[0.12em] text-[#28458b] uppercase">
              Jubilee &amp; TEN Partners • STCCI
            </span>
          </div>

          <h3 className="mt-4 font-heading text-[34px] leading-[1.12] font-extrabold tracking-[-0.03em] text-[#17243a] xl:text-[42px]">
            Transforming public education across{' '}
            <span className="relative inline-block font-editorial font-semibold italic text-[#0e6b40]">
              coastal Ghana
              <span
                aria-hidden="true"
                className="absolute right-0 -bottom-0.5 left-0 h-[5px] rounded-full bg-[#f9a21a]/45"
              />
            </span>
          </h3>

          <p className="mt-4 text-[17px] leading-[1.75] text-[#334155]">
            Sponsored by <strong className="font-semibold text-[#17243a]">Jubilee and TEN partners</strong> and
            implemented by <strong className="font-semibold text-[#0e6b40]">STCCI</strong>, the{' '}
            <strong className="font-semibold text-[#28458b]">Bright Start Project</strong> strengthens
            public schools across seven coastal districts through sustainable STEM foundations.
          </p>

          <a
            href="#pillars"
            className="bs-tactile group mt-6 inline-flex items-center gap-3 rounded-full bg-[#28458b] py-2.5 pr-2.5 pl-6 font-heading text-[15px] font-bold text-white shadow-[0_14px_30px_-10px_rgba(40,69,139,0.45)] hover:-translate-y-0.5 hover:bg-[#17243a]"
          >
            <span>Explore Our Pillars</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f9a21a] text-[#17243a] transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
        </ScrollReveal>

        {/* Chromatic Ascending Wave Ribbon (Royal Blue -> Vibrant Amber -> STCCI Emerald) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 620"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
        >
          <defs>
            <filter id="about-wave-shadow" x="-10%" y="-15%" width="120%" height="145%">
              <feDropShadow
                dx="0"
                dy="14"
                stdDeviation="10"
                floodColor="#28458b"
                floodOpacity="0.2"
              />
            </filter>
            <linearGradient id="about-wave-stroke" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#28458b" />
              <stop offset="30%" stopColor="#3254a0" />
              <stop offset="56%" stopColor="#f08a18" />
              <stop offset="82%" stopColor="#0e6b40" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <path
            d="M 38,376 C 106,412 164,438 228,434 C 312,431 330,322 436,308 C 510,298 548,318 612,310 C 728,295 768,108 912,105 C 954,104 980,108 1002,114"
            fill="none"
            stroke="url(#about-wave-stroke)"
            strokeWidth="4.5"
            strokeLinecap="round"
            filter="url(#about-wave-shadow)"
          />
        </svg>

        {/* Three Color-Coded Editorial Milestones Anchored on the Curve */}
        {JOURNEY_STEPS.map((step, idx) => {
          const Icon = step.icon
          return (
            <div
              key={step.number}
              style={{ left: step.desktopPos.left, top: step.desktopPos.top }}
              className="group absolute z-20"
            >
              <ScrollReveal delayMs={idx * 120} distance={22}>
                {/* Floating Minimalist Squircle Icon Tile Centered on the Curve */}
                <div
                  className={`flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[18px] border transition-transform duration-300 group-hover:scale-110 ${step.tileClass}`}
                >
                  <Icon className="h-6 w-6" />
                </div>

                {/* Expressive Editorial Watermark Numeral + High-Contrast Story Copy */}
                <div className={`relative -ml-6 mt-3 ${step.textOffsetClass}`}>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute font-editorial text-[142px] leading-none font-bold italic select-none ${step.watermarkClass} ${step.watermarkPosClass}`}
                  >
                    {step.shortNum}
                  </span>

                  <div className="relative z-10 flex items-center gap-2">
                    <span
                      className={`font-heading text-[12.5px] font-extrabold tracking-[0.14em] uppercase ${step.phaseClass}`}
                    >
                      {step.number} · {step.phase}
                    </span>
                    <span
                      className={`h-[2px] w-6 rounded-full opacity-60 transition-all duration-300 group-hover:w-10 group-hover:opacity-100 ${step.underlineClass}`}
                    />
                  </div>

                  <h4 className="relative z-10 mt-1.5 font-editorial text-[22px] leading-[1.22] font-semibold tracking-[-0.01em] text-[#17243a]">
                    {step.title}
                  </h4>

                  <p className="relative z-10 mt-2 text-[15.5px] leading-[1.68] text-[#334155]">
                    {step.description}
                  </p>
                </div>
              </ScrollReveal>
            </div>
          )
        })}
      </div>

      {/* Responsive Mobile & Tablet Layout (< lg) */}
      <div className="lg:hidden">
        <ScrollReveal>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#c7d6f5] bg-[#e8edf8]/90 px-4 py-1.5">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#28458b]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#f08a18]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#0e6b40]" />
            </span>
            <span className="font-heading text-[12.5px] font-bold tracking-[0.12em] text-[#28458b] uppercase">
              Jubilee &amp; TEN Partners • STCCI
            </span>
          </div>

          <h3 className="mt-4 font-heading text-2xl leading-[1.15] font-extrabold tracking-[-0.025em] text-[#17243a] sm:text-3xl">
            Transforming public education across{' '}
            <span className="font-editorial font-semibold italic text-[#0e6b40]">
              coastal Ghana
            </span>
          </h3>

          <p className="mt-4 text-[16.5px] leading-[1.75] text-[#334155]">
            Sponsored by <strong className="font-semibold text-[#17243a]">Jubilee and TEN partners</strong> and
            implemented by <strong className="font-semibold text-[#0e6b40]">STCCI</strong>, the{' '}
            <strong className="font-semibold text-[#28458b]">Bright Start Project</strong> strengthens
            public schools across seven coastal districts through sustainable STEM foundations.
          </p>

          <a
            href="#pillars"
            className="bs-tactile mt-6 inline-flex items-center gap-3 rounded-full bg-[#28458b] py-2.5 pr-2.5 pl-6 font-heading text-[15px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(40,69,139,0.45)] hover:bg-[#17243a]"
          >
            <span>Explore Our Pillars</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f9a21a] text-[#17243a]">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
        </ScrollReveal>

        {/* Chromatic Vertical Spine Journey for Small Screens */}
        <div className="relative mt-10 space-y-8 pl-11 before:absolute before:top-4 before:bottom-4 before:left-[21px] before:w-[3px] before:rounded-full before:bg-gradient-to-b before:from-[#28458b] before:via-[#f08a18] before:to-[#0e6b40]">
          {JOURNEY_STEPS.map((step, idx) => {
            const Icon = step.icon
            return (
              <ScrollReveal key={step.number} delayMs={idx * 90} className="relative pt-0.5">
                <div
                  className={`absolute top-0 -left-11 flex h-12 w-12 items-center justify-center rounded-[15px] border ${step.tileClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="relative overflow-hidden py-0.5 pr-2">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-3 right-1 font-editorial text-[76px] leading-none font-bold italic select-none ${step.watermarkClass}`}
                  >
                    {step.shortNum}
                  </span>
                  <span
                    className={`relative z-10 inline-block font-heading text-[12px] font-extrabold tracking-[0.14em] uppercase ${step.phaseClass}`}
                  >
                    {step.number} · {step.phase}
                  </span>
                  <h4 className="relative z-10 mt-1 font-editorial text-[21px] font-semibold text-[#17243a]">
                    {step.title}
                  </h4>
                  <p className="relative z-10 mt-1.5 text-[15.5px] leading-[1.68] text-[#334155]">
                    {step.description}
                  </p>
                </div>
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </div>
  )
}

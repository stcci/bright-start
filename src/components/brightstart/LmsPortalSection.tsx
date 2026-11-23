import { useState } from 'react'
import {
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  GraduationCap,
  HelpCircle,
  LogIn,
  ShieldCheck,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { SectionHeading } from '@/components/brightstart/SectionHeading'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'

interface LmsPortalSectionProps {
  onOpenLogin: () => void
  onOpenFaq: () => void
}

const PORTAL_ROLES = [
  {
    key: 'admin',
    label: 'Administrators',
    short: 'Admin',
    icon: ShieldCheck,
    accent: '#28458b',
    summary:
      'Administrators manage user accounts, regional analytics, and system-wide STEM curriculum distribution across all seven coastal districts.',
  },
  {
    key: 'coordinator',
    label: 'STEM Coordinators',
    short: 'STEM',
    icon: ClipboardCheck,
    accent: '#0e6b40',
    summary:
      'STEM Coordinators oversee district-level lesson implementation, monitor assessment trends, and mentor partner schools.',
  },
  {
    key: 'headteacher',
    label: 'Headteachers',
    short: 'Head',
    icon: Building2,
    accent: '#7c3f1d',
    summary:
      'Headteachers track school-level teaching activity, review uploaded materials, and support classroom excellence.',
  },
  {
    key: 'teacher',
    label: 'Teachers',
    short: 'Teacher',
    icon: GraduationCap,
    accent: '#f08a18',
    summary:
      'Teachers access structured STEM lesson plans, hands-on activity guides, and interactive quizzes for everyday classroom delivery.',
  },
  {
    key: 'director',
    label: 'District Directors',
    short: 'Director',
    icon: BookOpenCheck,
    accent: '#cc2222',
    summary:
      'District & Regional Directors view high-level engagement reports and student STEM progress across coastal partner schools.',
  },
] as const

export function LmsPortalSection({ onOpenLogin, onOpenFaq }: LmsPortalSectionProps) {
  const [activeRoleIdx, setActiveRoleIdx] = useState(3) // Default: Teachers
  const activeRole = PORTAL_ROLES[activeRoleIdx] ?? PORTAL_ROLES[0]

  return (
    <section id="lms" className="relative w-full pt-16 pb-12 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20">
      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <SectionHeading
            kickerPosition="right"
            kicker="STEM + Digital LMS Portal"
            firstLine="DIGITAL"
            secondLine="LMS PORTAL"
            firstLineClassName="text-[#17243a]"
            secondLineClassName="text-[#28458b]"
            kickerClassName="text-[#28458b]"
            dotClassName="bg-[#f08a18]"
            className="mb-10 pb-8 lg:mb-12"
          />
        </ScrollReveal>

        {/* Crisp Architectural Rectangular Card with Subtle 12px Borders */}
        <ScrollReveal delayMs={100} scale>
          <div className="rounded-[12px] border border-[#e5e7eb] bg-white p-6 shadow-[0_28px_72px_-26px_rgba(23,36,58,0.16)] sm:p-10 lg:p-14">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
              {/* Left Column: Crisp Framed Image + Floating Overlapping Role Icon Dock */}
              <div className="relative pb-6 lg:col-span-5 lg:pb-0">
                <div className="overflow-hidden rounded-[8px] border border-[#e5e7eb] bg-[#8fbdf1] shadow-xs">
                  <ShimmerImage
                    src="/lms-elearning.jpg"
                    alt="BrightStart Digital eLearning & STEM LMS platform"
                    toneKey="lms-elearning-preview"
                    wrapperClassName="relative block aspect-[4/3.3] w-full overflow-hidden"
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                </div>

                {/* Floating White Rectangular Role Dock straddling the bottom edge of the image */}
                <div
                  role="tablist"
                  aria-label="BrightStart LMS User Roles"
                  className="absolute -bottom-1 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-[10px] border border-[#e5e7eb] bg-white p-2 shadow-[0_16px_38px_-10px_rgba(23,36,58,0.22)] lg:-bottom-6"
                >
                  {PORTAL_ROLES.map((role, idx) => {
                    const Icon = role.icon
                    const isActive = idx === activeRoleIdx
                    return (
                      <button
                        key={role.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={role.label}
                        title={role.label}
                        onClick={() => setActiveRoleIdx(idx)}
                        style={
                          isActive
                            ? {
                                backgroundColor: role.accent,
                                boxShadow: `0 8px 18px -6px ${role.accent}88`,
                              }
                            : undefined
                        }
                        className={`bs-tactile flex h-11 w-11 items-center justify-center rounded-[7px] ${
                          isActive
                            ? 'text-white'
                            : 'text-[#475569] hover:bg-[#f1f5fb] hover:text-[#17243a]'
                        }`}
                      >
                        <Icon className="h-5 w-5 stroke-[1.85]" />
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Right Column: Editorial Copy + Crisp Rectangular Dual Buttons */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-[5px] bg-[#f1f5fb] px-3.5 py-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: activeRole.accent }}
                  />
                  <span
                    className="font-heading text-[13.5px] font-bold tracking-[0.1em] uppercase"
                    style={{ color: activeRole.accent }}
                  >
                    Role Focus: {activeRole.label}
                  </span>
                </div>

                <h3 className="mt-4 font-heading text-[28px] leading-[1.18] font-bold tracking-[-0.025em] text-[#17243a] sm:text-[34px] lg:text-[40px]">
                  Digital progress tracking built for{' '}
                  <span className="font-editorial font-semibold italic text-[#28458b]">
                    educators
                  </span>
                </h3>

                <p className="mt-5 text-[17px] leading-[1.75] text-[#475569] sm:text-[18px]">
                  Through teacher training workshops, our dedicated Learning Management System (LMS),
                  and STEM-focused teaching materials, both students and teachers gain structured
                  tools for meaningful scientific exploration.
                </p>

                <p
                  className="mt-4 border-l-2 pl-4 text-[16px] leading-[1.7] text-[#334155] transition-colors sm:text-[17px]"
                  style={{ borderColor: activeRole.accent }}
                >
                  {activeRole.summary}
                </p>

                {/* Sharp Rectangular Dual Action Buttons (matching reference border geometry) */}
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="bs-tactile inline-flex items-center gap-2.5 rounded-[6px] bg-[#28458b] px-7 py-3.5 font-heading text-[15.5px] font-semibold text-white shadow-[0_12px_26px_-10px_rgba(40,69,139,0.5)] hover:-translate-y-0.5 hover:bg-[#17243a]"
                  >
                    <LogIn className="h-[18px] w-[18px]" />
                    <span>Explore LMS Portal</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenFaq}
                    className="bs-tactile inline-flex items-center gap-2.5 rounded-[6px] border border-[#cbd5e1] bg-white px-7 py-3.5 font-heading text-[15.5px] font-semibold text-[#17243a] hover:-translate-y-0.5 hover:border-[#28458b] hover:text-[#28458b]"
                  >
                    <HelpCircle className="h-[18px] w-[18px]" />
                    <span>Portal Guide &amp; FAQs</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

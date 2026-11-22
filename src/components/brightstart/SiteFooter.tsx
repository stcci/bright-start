import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react'
import { ScrollReveal } from '@/components/brightstart/ScrollReveal'
import { SupportContactDialog } from '@/components/brightstart/SupportContactDialog'

interface SiteFooterProps {
  currentYear: number
  onOpenLogin: () => void
  onNavigateSection: (sectionId: string) => void
  onNavigatePage: (page: 'faq' | 'gallery' | 'foundations' | 'widgets') => void
}

export function SiteFooter({
  currentYear,
  onOpenLogin,
  onNavigateSection,
  onNavigatePage,
}: SiteFooterProps) {
  const [expanded, setExpanded] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)

  return (
    <footer id="footer" className="px-3 pb-6 sm:px-5 lg:px-7">
      <ScrollReveal distance={24}>
        <div className="mx-auto max-w-[1380px] overflow-hidden rounded-[28px] bg-[#17243a] text-[#94a3b8] lg:rounded-[34px]">
          {/* Top CTA Strip */}
          <div className="relative border-b border-white/10 px-6 py-12 text-center sm:px-12 lg:py-14">
            <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-40 w-[500px] rounded-full bg-[#f08a18]/12 blur-3xl" />
            <div className="relative z-10 mx-auto max-w-[720px]">
              <h2 className="font-heading text-3xl font-bold tracking-[-0.03em] text-white sm:text-[42px]">
                Join us in transforming <span className="text-[#f9a21a]">STEM education</span>
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-[#cbd5e1] sm:text-[18px]">
                Together, we can create sustainable and meaningful improvements in the educational
                landscape of Ghana&apos;s Western Region.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="bs-tactile group inline-flex items-center gap-3 rounded-full bg-[#f08a18] py-2.5 pr-2.5 pl-6 font-heading text-[15.5px] font-bold text-white hover:bg-[#e58d0b]"
                >
                  <span>Log In to Portal</span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#17243a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupportOpen(true)}
                  className="bs-tactile inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 font-heading text-[15.5px] font-semibold text-white hover:bg-white/10"
                >
                  Contact Support <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Collapsible Footer Header Bar */}
          <div className="px-6 py-6 sm:px-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/95">
                  <img
                    src="/logo.PNG"
                    alt="BrightStart"
                    className="h-full w-full scale-[2.15] object-contain"
                  />
                </span>
                <div>
                  <span className="font-heading text-[21px] font-extrabold tracking-tight text-white">
                    Bright<span className="text-[#f9a21a]">Start</span>
                  </span>
                  <p className="text-[14px] text-[#94a3b8]">
                    Sekondi-Takoradi, Ghana • STCCI
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="footer-collapsible-panel"
                onClick={() => setExpanded((prev) => !prev)}
                className="bs-tactile inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 font-heading text-[14.5px] font-semibold text-white hover:border-[#f9a21a]/60 hover:bg-white/10"
              >
                <span>{expanded ? 'Hide Links & Contact' : 'Quick Links & Contact'}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#f9a21a] transition-transform duration-300 ${
                    expanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {/* Smooth Collapsible Drawer (Quick Links & Contact Columns) */}
            <div
              id="footer-collapsible-panel"
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="mt-7 grid gap-10 border-t border-white/10 pt-8 pb-2 md:grid-cols-3">
                  <div>
                    <h4 className="font-heading text-[15.5px] font-bold tracking-wide text-white uppercase">
                      About Bright Start
                    </h4>
                    <p className="mt-3 max-w-sm text-[16px] leading-relaxed text-[#94a3b8]">
                      Transforming education in Ghana&apos;s Western Region through STEM education,
                      teacher training, and infrastructure development.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-heading text-[15.5px] font-bold tracking-wide text-white uppercase">
                      Quick Links
                    </h4>
                    <ul className="mt-4 space-y-3 text-[16px]">
                      <li>
                        <button
                          type="button"
                          onClick={() => onNavigateSection('hero')}
                          className="transition-colors hover:text-[#f9a21a]"
                        >
                          Home
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => onNavigatePage('gallery')}
                          className="transition-colors hover:text-[#f9a21a]"
                        >
                          Our Gallery
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => onNavigatePage('faq')}
                          className="transition-colors hover:text-[#f9a21a]"
                        >
                          FAQs &amp; Support
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-heading text-[15.5px] font-bold tracking-wide text-white uppercase">
                      Contact Us
                    </h4>
                    <ul className="mt-4 space-y-3.5 text-[16px]">
                      <li className="flex items-center gap-2.5">
                        <MapPin className="h-[18px] w-[18px] text-[#f9a21a]" /> Sekondi-Takoradi, Ghana
                      </li>
                      <li>
                        <a
                          href="mailto:stcci.ghana@gmail.com"
                          className="flex items-center gap-2.5 transition-colors hover:text-[#f9a21a]"
                        >
                          <Mail className="h-[18px] w-[18px] text-[#f9a21a]" /> stcci.ghana@gmail.com
                        </a>
                      </li>
                      <li>
                        <a
                          href="tel:+233244694781"
                          className="flex items-center gap-2.5 transition-colors hover:text-[#f9a21a]"
                        >
                          <Phone className="h-[18px] w-[18px] text-[#f9a21a]" /> +233 24 469 4781
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Copyright & UI Kit Bar */}
            <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-5 text-[14px] sm:flex-row">
              <p>
                &copy; {currentYear} Bright Start Project. All rights reserved. • Sponsored by Jubilee
                &amp; TEN Partners • Implemented by STCCI
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigatePage('foundations')}
                  className="text-[#94a3b8] underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  Foundations
                </button>
                <span className="text-white/20">•</span>
                <button
                  type="button"
                  onClick={() => onNavigatePage('widgets')}
                  className="text-[#94a3b8] underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  Widget Kit
                </button>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* STCCI Support & Inquiry Routing Overlay */}
      <SupportContactDialog open={supportOpen} onOpenChange={setSupportOpen} />
    </footer>
  )
}

import { useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'

interface SubpageHeaderProps {
  activePage: 'faq' | 'gallery'
  onGoHome: () => void
  onOpenFaq: () => void
  onOpenGallery: () => void
  onOpenLogin: () => void
}

export function SubpageHeader({
  activePage,
  onGoHome,
  onOpenFaq,
  onOpenGallery,
  onOpenLogin,
}: SubpageHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e3dc] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-4 sm:px-8 sm:py-3.5 lg:px-10">
        {/* App Logo */}
        <button
          type="button"
          onClick={onGoHome}
          className="group flex shrink-0 items-center gap-2 text-left sm:gap-3"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden sm:h-12 sm:w-12">
            <img
              src="/logo.PNG"
              alt="BrightStart Logo"
              className="h-full w-full scale-[2.15] object-contain transition-transform duration-200 group-hover:scale-[2.25]"
            />
          </span>
          <span className="font-heading text-[18px] font-extrabold tracking-tight text-[#17243a] sm:text-[24px]">
            Bright<span className="text-[#f08a18]">Start</span>
          </span>
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Trailing Items: FAQs, Our Gallery, Portal Log In */}
        <div className="flex items-center gap-1.5 sm:gap-8">
          <nav aria-label="Secondary pages" className="hidden items-center gap-7 lg:flex lg:gap-9">
            <button
              type="button"
              onClick={onOpenFaq}
              className={`bs-tactile relative pb-1 text-[17px] font-semibold ${
                activePage === 'faq'
                  ? 'text-[#17243a] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#f08a18]'
                  : 'text-[#475569] hover:text-[#17243a]'
              }`}
            >
              FAQs
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              className={`bs-tactile relative pb-1 text-[17px] font-semibold ${
                activePage === 'gallery'
                  ? 'text-[#17243a] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#f08a18]'
                  : 'text-[#475569] hover:text-[#17243a]'
              }`}
            >
              Our Gallery
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenLogin}
            className="bs-tactile group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#17243a] py-1.5 pr-1.5 pl-3.5 font-heading text-[12.5px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(23,36,58,0.45)] hover:bg-[#28458b] sm:gap-3 sm:py-2 sm:pr-2 sm:pl-6 sm:text-[16px]"
          >
            <span>Portal Log In</span>
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#17243a] transition-transform duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-9 sm:w-9">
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

      <div
        aria-hidden={!mobileMenuOpen}
        className={`bs-accordion-body lg:hidden ${
          mobileMenuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-[#ebe8e0] bg-white/95 px-6 py-4 backdrop-blur-md">
            <div className="flex flex-col gap-3">
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false)
                  onGoHome()
                }}
                className="bs-tactile rounded-lg py-1 text-left text-[15px] font-semibold text-[#334155] hover:text-[#17243a]"
              >
                Home
              </button>
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenFaq()
                }}
                className="bs-tactile rounded-lg py-1 text-left text-[15px] font-semibold text-[#334155] hover:text-[#17243a]"
              >
                FAQs
              </button>
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false)
                  onOpenGallery()
                }}
                className="bs-tactile rounded-lg py-1 text-left text-[15px] font-semibold text-[#334155] hover:text-[#17243a]"
              >
                Our Gallery
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

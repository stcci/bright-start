import { useEffect, useState } from 'react'
import {
  GraduationCap,
  Handshake,
  Home,
  Info,
  Layers,
  MapPin,
} from 'lucide-react'

const SECTIONS = [
  { id: 'hero', label: 'Home', icon: Home },
  { id: 'about', label: 'About Project', icon: Info },
  { id: 'pillars', label: 'Our Pillars', icon: Layers },
  { id: 'districts', label: 'Coastal Districts', icon: MapPin },
  { id: 'lms', label: 'LMS Portal', icon: GraduationCap },
  { id: 'partners', label: 'Our Partners', icon: Handshake },
] as const

export function SectionRailNav() {
  const [activeId, setActiveId] = useState<string>('hero')

  useEffect(() => {
    let rafId = 0

    const updateActiveSection = () => {
      rafId = 0
      const viewportHeight = document.documentElement.clientHeight || window.innerHeight
      const triggerY = viewportHeight * 0.38
      let currentId: string = SECTIONS[0].id

      for (const section of SECTIONS) {
        const el = document.getElementById(section.id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= triggerY) {
          currentId = section.id
        }
      }

      // Ensure the final section highlights if scrolled all the way down
      if (viewportHeight + window.scrollY >= document.documentElement.scrollHeight - 80) {
        currentId = SECTIONS[SECTIONS.length - 1].id
      }

      setActiveId(currentId)
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveSection)
      }
    }

    updateActiveSection()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  function scrollToSection(id: string) {
    setActiveId(id)
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <nav
      aria-label="Page sections"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-center md:flex xl:right-6"
    >
      <div className="relative flex flex-col items-center gap-4 py-1">
        {/* Continuous Vertical Connecting Spine */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-4 bottom-4 left-1/2 w-[1.5px] -translate-x-1/2 rounded-full bg-[#17243a]/18 ring-2 ring-white/50"
        />

        {SECTIONS.map((section) => {
          const Icon = section.icon
          const isActive = activeId === section.id
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id)}
              aria-label={`Jump to ${section.label}`}
              aria-current={isActive ? 'true' : undefined}
              className="group relative z-10 flex items-center justify-center focus:outline-none"
            >
              {/* Left Hover Tooltip Pill */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-full mr-3 translate-x-1 rounded-full px-3 py-1 font-heading text-[11px] font-semibold whitespace-nowrap opacity-0 shadow-md transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 ${
                  isActive
                    ? 'bg-[#17243a] text-[#f9a21a]'
                    : 'border border-[#e5e3dc] bg-white text-[#17243a]'
                }`}
              >
                {section.label}
              </span>

              {/* Circular Icon Node */}
              <span
                className={`flex items-center justify-center rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-10 w-10 bg-[#17243a] text-white shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] ring-2 ring-[#f08a18] ring-offset-2 ring-offset-white/80'
                    : 'h-8 w-8 border border-[#17243a]/15 bg-white/95 text-[#475569] shadow-xs backdrop-blur-sm group-hover:scale-110 group-hover:border-[#17243a]/40 group-hover:text-[#17243a]'
                }`}
              >
                <Icon className={isActive ? 'h-4 w-4 stroke-[2]' : 'h-3.5 w-3.5 stroke-[1.9]'} />
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

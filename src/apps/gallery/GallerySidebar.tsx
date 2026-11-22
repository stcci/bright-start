import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  ChevronDown,
  CircleUserRound,
  GalleryHorizontalEnd,
  Globe,
  Heart,
  Images,
  MapPin,
  Tags,
} from 'lucide-react'
import { SidebarToggleIcon } from '@brightstart/ui'
import { DISTRICTS } from '@/data/brightstart'
import type { GalleryCategory, GalleryCustomCategory } from '@/apps/gallery/galleryData'

interface GallerySidebarProps {
  activeCategory: GalleryCategory
  customCategories: GalleryCustomCategory[]
  selectedDistrictKey: string
  savedCount: number
  collapsed: boolean
  mobileExpanded: boolean
  onToggleCollapse: () => void
  onOpenMobileExpanded: () => void
  onCloseMobileExpanded: () => void
  onSelectCategory: (category: GalleryCategory) => void
  onSelectDistrict: (districtKey: string) => void
  onOpenLogin: () => void
  onExitToSite: () => void
}

export function GallerySidebar({
  activeCategory,
  customCategories,
  selectedDistrictKey,
  savedCount,
  collapsed,
  mobileExpanded,
  onToggleCollapse,
  onOpenMobileExpanded,
  onCloseMobileExpanded,
  onSelectCategory,
  onSelectDistrict,
  onOpenLogin,
  onExitToSite,
}: GallerySidebarProps) {
  const [categoriesExpanded, setCategoriesExpanded] = useState(true)
  const [districtsExpanded, setDistrictsExpanded] = useState(true)
  const [openFlyout, setOpenFlyout] = useState<'categories' | 'districts' | null>(null)
  const categoriesFlyoutRef = useRef<HTMLDivElement>(null)
  const districtsFlyoutRef = useRef<HTMLDivElement>(null)
  const desktopAsideRef = useRef<HTMLElement>(null)
  const mobileAsideRef = useRef<HTMLElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)

  // Completely isolate wheel scrolling over the sidebar so it never scrolls the main page
  useEffect(() => {
    const containers = [
      desktopAsideRef.current,
      mobileAsideRef.current,
      mobileDrawerRef.current,
    ].filter((el): el is HTMLElement => el !== null)
    if (containers.length === 0) return

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null
      const scrollArea = target?.closest<HTMLElement>('[data-sidebar-scroll]')

      if (scrollArea && scrollArea.scrollHeight > scrollArea.clientHeight) {
        const atTop = scrollArea.scrollTop <= 0
        const atBottom =
          scrollArea.scrollTop + scrollArea.clientHeight >= scrollArea.scrollHeight - 1

        if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
          return
        }
      }

      e.preventDefault()
    }

    containers.forEach((el) => el.addEventListener('wheel', handleWheel, { passive: false }))
    return () => {
      containers.forEach((el) => el.removeEventListener('wheel', handleWheel))
    }
  }, [mobileExpanded])

  // Close collapsed floating flyouts on outside click or Escape
  useEffect(() => {
    if (!openFlyout) return

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node
      const insideCategories = categoriesFlyoutRef.current?.contains(target)
      const insideDistricts = districtsFlyoutRef.current?.contains(target)
      if (!insideCategories && !insideDistricts) {
        setOpenFlyout(null)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenFlyout(null)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [openFlyout])

  // Close mobile expanded overlay on Escape and lock background page scroll while open
  useEffect(() => {
    if (!mobileExpanded) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobileExpanded()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [mobileExpanded, onCloseMobileExpanded])

  const primaryItems: {
    key: GalleryCategory
    label: string
    icon: typeof Images
    iconColorClass: string
    activeBgClass: string
    badgeActiveClass: string
    fillWhenActive?: boolean
    badge?: number
  }[] = [
    {
      key: 'all',
      label: 'Showcase',
      icon: Images,
      iconColorClass: 'text-[#28458b]',
      activeBgClass: 'bg-[#eff4fb]',
      badgeActiveClass: 'bg-[#28458b] text-white',
    },
    {
      key: 'schools',
      label: 'Partner Schools',
      icon: Building2,
      iconColorClass: 'text-[#0e6b40]',
      activeBgClass: 'bg-[#ecfdf3]',
      badgeActiveClass: 'bg-[#0e6b40] text-white',
    },
    {
      key: 'stories',
      label: 'Stories',
      icon: GalleryHorizontalEnd,
      iconColorClass: 'text-[#7e22ce]',
      activeBgClass: 'bg-[#f5f0ff]',
      badgeActiveClass: 'bg-[#7e22ce] text-white',
    },
    {
      key: 'saved',
      label: 'Saved',
      icon: Heart,
      iconColorClass: 'text-[#cc2222]',
      activeBgClass: 'bg-[#fef2f2]',
      badgeActiveClass: 'bg-[#cc2222] text-white',
      fillWhenActive: true,
      badge: savedCount > 0 ? savedCount : undefined,
    },
  ]

  const isDistrictFiltered = selectedDistrictKey !== 'all'
  const isCustomCategoryActive = customCategories.some((c) => c.slug === activeCategory)

  function handlePickPrimary(category: GalleryCategory) {
    onSelectCategory(category)
    if (category === 'all') {
      onSelectDistrict('all')
    }
    setOpenFlyout(null)
    onCloseMobileExpanded()
  }

  function handlePickDistrict(districtKey: string) {
    onSelectDistrict(districtKey)
    if (activeCategory === 'saved') {
      onSelectCategory('all')
    }
    setOpenFlyout(null)
    onCloseMobileExpanded()
  }

  function renderSidebarBody(
    isCollapsedRail: boolean,
    mode: 'desktop' | 'mobile-rail' | 'mobile-expanded'
  ) {
    return (
      <div className="flex h-full flex-col justify-between bg-white">
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Top Header Row: Full Brand + Collapse (Expanded) OR Expand Icon Only (Collapsed) */}
          <div
            className={`relative flex shrink-0 items-center border-b border-[#f1f3f6] py-4 sm:py-5 ${
              isCollapsedRail ? 'justify-center px-2.5' : 'justify-between px-5'
            }`}
          >
            {isCollapsedRail ? (
              <div className="group/expand relative flex w-full justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setOpenFlyout(null)
                    if (mode === 'mobile-rail') {
                      onOpenMobileExpanded()
                    } else {
                      onToggleCollapse()
                    }
                  }}
                  aria-label="Expand sidebar"
                  className="bs-tactile group/toggle inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#28458b] text-white shadow-[0_10px_22px_-6px_rgba(40,69,139,0.58),0_3px_8px_-2px_rgba(23,36,58,0.18)] ring-2 ring-white hover:bg-[#1e3670] hover:shadow-[0_14px_26px_-6px_rgba(40,69,139,0.68)]"
                >
                  <SidebarToggleIcon direction="expand" />
                </button>

                <span
                  role="tooltip"
                  className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/expand:translate-x-0 group-hover/expand:opacity-100"
                >
                  Expand sidebar
                </span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onExitToSite}
                  className="group flex min-w-0 items-center gap-3 text-left"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f8fafc] ring-1 ring-[#e2e8f0]/80 sm:h-11 sm:w-11">
                    <img
                      src="/logo.PNG"
                      alt="BrightStart Logo"
                      className="h-full w-full scale-[2.15] object-contain transition-transform duration-200 group-hover:scale-[2.25]"
                    />
                  </span>
                  <div className="min-w-0 leading-none">
                    <span className="block truncate font-heading text-[23px] font-extrabold tracking-tight text-[#17243a]">
                      Bright<span className="text-[#f08a18]">Start</span>
                    </span>
                    <span className="mt-1 block font-editorial text-[14px] font-medium italic text-[#64748b]">
                      Gallery
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenFlyout(null)
                    if (mode === 'mobile-expanded') {
                      onCloseMobileExpanded()
                    } else {
                      onToggleCollapse()
                    }
                  }}
                  aria-label="Collapse sidebar"
                  className="bs-tactile group/toggle inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#28458b] text-white shadow-[0_10px_22px_-6px_rgba(40,69,139,0.58),0_3px_8px_-2px_rgba(23,36,58,0.18)] ring-2 ring-white hover:bg-[#1e3670] hover:shadow-[0_14px_26px_-6px_rgba(40,69,139,0.68)]"
                >
                  <SidebarToggleIcon direction="collapse" />
                </button>
              </>
            )}
          </div>

          {/* Scrollable Primary Navigation + Expandable Districts Tree */}
          <nav
            data-sidebar-scroll={!isCollapsedRail ? '' : undefined}
            aria-label="Gallery navigation"
            className={`flex-1 space-y-1.5 py-4 ${
              isCollapsedRail
                ? 'overflow-visible px-2.5'
                : 'bs-sidebar-scroll overscroll-contain overflow-y-auto px-3.5'
            }`}
          >
            {primaryItems.map((item) => {
              const Icon = item.icon
              const isActive =
                activeCategory === item.key && !(item.key === 'all' && isDistrictFiltered)

              return (
                <div key={item.key} className="group/nav relative">
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handlePickPrimary(item.key)}
                    className={`bs-tactile flex w-full items-center rounded-xl text-[16.5px] ${
                      isCollapsedRail
                        ? 'h-12 justify-center px-0'
                        : 'justify-between gap-3.5 px-3.5 py-3'
                    } ${
                      isActive
                        ? `${item.activeBgClass} font-semibold text-[#17243a]`
                        : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3.5">
                      <Icon
                        className={`h-[23px] w-[23px] shrink-0 transition-transform duration-150 ${
                          item.iconColorClass
                        } ${isActive && item.fillWhenActive ? 'fill-current' : ''} ${
                          isActive ? 'opacity-100' : 'opacity-85 group-hover/nav:opacity-100'
                        }`}
                      />
                      {!isCollapsedRail && <span className="truncate">{item.label}</span>}
                    </span>

                    {!isCollapsedRail && item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${
                          isActive ? item.badgeActiveClass : 'bg-[#fef2f2] text-[#cc2222]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {isCollapsedRail && item.badge !== undefined && (
                      <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#cc2222] ring-2 ring-white" />
                    )}
                  </button>

                  {/* Crisp Floating Dark Tooltip (Collapsed Rail Mode) */}
                  {isCollapsedRail && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/nav:translate-x-0 group-hover/nav:opacity-100"
                    >
                      {item.label}
                      {item.badge !== undefined ? ` (${item.badge})` : ''}
                    </span>
                  )}
                </div>
              )
            })}

            {/* Subtle Group Divider */}
            <div className="my-2.5 border-t border-[#f1f3f6]" />

            {/* Expandable Custom Categories Tree Group (Admin-Defined Gallery Categories) */}
            {customCategories.length > 0 && (
              <div
                ref={isCollapsedRail ? categoriesFlyoutRef : undefined}
                className="group/categories relative"
              >
                <button
                  type="button"
                  aria-expanded={
                    isCollapsedRail ? openFlyout === 'categories' : categoriesExpanded
                  }
                  onClick={() => {
                    if (isCollapsedRail) {
                      setOpenFlyout((prev) => (prev === 'categories' ? null : 'categories'))
                    } else {
                      setCategoriesExpanded((prev) => !prev)
                    }
                  }}
                  className={`bs-tactile flex w-full items-center rounded-xl text-[16.5px] ${
                    isCollapsedRail
                      ? 'h-12 justify-center px-0'
                      : 'justify-between gap-3.5 px-3.5 py-3'
                  } ${
                    isCustomCategoryActive || (isCollapsedRail && openFlyout === 'categories')
                      ? 'bg-[#fef6e7] font-semibold text-[#17243a]'
                      : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3.5">
                    <Tags
                      className={`h-[23px] w-[23px] shrink-0 text-[#e58d0b] transition-opacity ${
                        isCustomCategoryActive || (isCollapsedRail && openFlyout === 'categories')
                          ? 'opacity-100'
                          : 'opacity-85 group-hover/categories:opacity-100'
                      }`}
                    />
                    {!isCollapsedRail && <span className="truncate">Categories</span>}
                  </span>

                  {!isCollapsedRail && (
                    <ChevronDown
                      className={`h-[18px] w-[18px] shrink-0 text-[#94a3b8] transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        categoriesExpanded ? 'rotate-180 text-[#e58d0b]' : ''
                      }`}
                    />
                  )}

                  {isCollapsedRail && isCustomCategoryActive && (
                    <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#e58d0b] ring-2 ring-white" />
                  )}
                </button>

                {isCollapsedRail && openFlyout !== 'categories' && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/categories:translate-x-0 group-hover/categories:opacity-100"
                  >
                    Categories
                  </span>
                )}

                {!isCollapsedRail && (
                  <div
                    aria-hidden={!categoriesExpanded}
                    className={`bs-accordion-body ${
                      categoriesExpanded
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="relative mt-1.5 ml-[24px] space-y-1 border-l border-[#e6e9ef] pl-3.5">
                        {customCategories.map((cat) => {
                          const isActive = activeCategory === cat.slug
                          return (
                            <button
                              key={cat.slug}
                              type="button"
                              tabIndex={categoriesExpanded ? 0 : -1}
                              onClick={() => handlePickPrimary(cat.slug)}
                              className={`bs-tactile relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] before:pointer-events-none before:absolute before:top-1/2 before:-left-3.5 before:h-px before:w-3 before:bg-[#e6e9ef] ${
                                isActive
                                  ? 'bg-[#fef6e7] font-semibold text-[#17243a]'
                                  : 'font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: cat.accentColor }}
                              />
                              <span className="truncate">{cat.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {isCollapsedRail && openFlyout === 'categories' && (
                  <div
                    role="menu"
                    aria-label="Filter by custom category"
                    className="bs-popover-down absolute top-0 left-full z-50 ml-3 w-[min(256px,calc(100vw-92px))] origin-top-left rounded-2xl border border-[#e5e7eb] bg-white p-2.5 shadow-[0_24px_60px_-14px_rgba(23,36,58,0.24),0_8px_20px_-6px_rgba(23,36,58,0.1)] ring-1 ring-[#17243a]/[0.05]"
                  >
                    <div className="mb-1.5 border-b border-[#f1f5f9] px-3 py-2">
                      <p className="font-heading text-[13px] font-bold tracking-[0.09em] text-[#64748b] uppercase">
                        Custom Categories
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      {customCategories.map((cat) => {
                        const isActive = activeCategory === cat.slug
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            role="menuitem"
                            onClick={() => handlePickPrimary(cat.slug)}
                            className={`bs-tactile flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] ${
                              isActive
                                ? 'bg-[#fef6e7] font-semibold text-[#17243a]'
                                : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.accentColor }}
                            />
                            <span className="truncate">{cat.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Expandable Coastal Districts Tree Group (or Floating Flyout when Collapsed) */}
            <div
              ref={isCollapsedRail ? districtsFlyoutRef : undefined}
              className="group/districts relative"
            >
              <button
                type="button"
                aria-expanded={isCollapsedRail ? openFlyout === 'districts' : districtsExpanded}
                onClick={() => {
                  if (isCollapsedRail) {
                    setOpenFlyout((prev) => (prev === 'districts' ? null : 'districts'))
                  } else {
                    setDistrictsExpanded((prev) => !prev)
                  }
                }}
                className={`bs-tactile flex w-full items-center rounded-xl text-[16.5px] ${
                  isCollapsedRail
                    ? 'h-12 justify-center px-0'
                    : 'justify-between gap-3.5 px-3.5 py-3'
                } ${
                  isDistrictFiltered || (isCollapsedRail && openFlyout === 'districts')
                    ? 'bg-[#f0f9ff] font-semibold text-[#17243a]'
                    : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <MapPin
                    className={`h-[23px] w-[23px] shrink-0 text-[#0369a1] transition-opacity ${
                      isDistrictFiltered || (isCollapsedRail && openFlyout === 'districts')
                        ? 'opacity-100'
                        : 'opacity-85 group-hover/districts:opacity-100'
                    }`}
                  />
                  {!isCollapsedRail && <span className="truncate">Districts</span>}
                </span>

                {!isCollapsedRail && (
                  <ChevronDown
                    className={`h-[18px] w-[18px] shrink-0 text-[#94a3b8] transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      districtsExpanded ? 'rotate-180 text-[#0369a1]' : ''
                    }`}
                  />
                )}

                {isCollapsedRail && isDistrictFiltered && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#0369a1] ring-2 ring-white" />
                )}
              </button>

              {/* Tooltip when collapsed and flyout is closed */}
              {isCollapsedRail && openFlyout !== 'districts' && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/districts:translate-x-0 group-hover/districts:opacity-100"
                >
                  Districts
                </span>
              )}

              {/* Expanded Tree Sub-List with Subtle Branch Lines */}
              {!isCollapsedRail && (
                <div
                  aria-hidden={!districtsExpanded}
                  className={`bs-accordion-body ${
                    districtsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="relative mt-1.5 ml-[24px] space-y-1 border-l border-[#e6e9ef] pl-3.5">
                      <button
                        type="button"
                        tabIndex={districtsExpanded ? 0 : -1}
                        onClick={() => handlePickDistrict('all')}
                        className={`bs-tactile relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] before:pointer-events-none before:absolute before:top-1/2 before:-left-3.5 before:h-px before:w-3 before:bg-[#e6e9ef] ${
                          selectedDistrictKey === 'all'
                            ? 'bg-[#f1f5f9] font-semibold text-[#17243a]'
                            : 'font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]'
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            selectedDistrictKey === 'all' ? 'bg-[#f08a18]' : 'bg-[#cbd5e1]'
                          }`}
                        />
                        <span className="truncate">All Districts</span>
                      </button>

                      {DISTRICTS.map((district) => {
                        const isActive = selectedDistrictKey === district.key
                        return (
                          <button
                            key={district.key}
                            type="button"
                            tabIndex={districtsExpanded ? 0 : -1}
                            onClick={() => handlePickDistrict(district.key)}
                            className={`bs-tactile relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] before:pointer-events-none before:absolute before:top-1/2 before:-left-3.5 before:h-px before:w-3 before:bg-[#e6e9ef] ${
                              isActive
                                ? 'bg-[#eff4fb] font-semibold text-[#17243a]'
                                : 'font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]'
                            }`}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                              <img
                                src={district.logo}
                                alt=""
                                className="h-full w-full object-contain"
                                loading="lazy"
                              />
                            </span>
                            <span className="truncate">{district.short}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Collapsed Rail: Floating Elevated White Flyout Panel for Coastal Districts */}
              {isCollapsedRail && openFlyout === 'districts' && (
                <div
                  role="menu"
                  aria-label="Filter by coastal district"
                  className="bs-popover-down absolute top-0 left-full z-50 ml-3 w-[min(268px,calc(100vw-92px))] origin-top-left rounded-2xl border border-[#e5e7eb] bg-white p-2.5 shadow-[0_24px_60px_-14px_rgba(23,36,58,0.24),0_8px_20px_-6px_rgba(23,36,58,0.1)] ring-1 ring-[#17243a]/[0.05]"
                >
                  <div className="mb-1.5 border-b border-[#f1f5f9] px-3 py-2">
                    <p className="font-heading text-[13px] font-bold tracking-[0.09em] text-[#64748b] uppercase">
                      Coastal Districts
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handlePickDistrict('all')}
                      className={`bs-tactile flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] ${
                        selectedDistrictKey === 'all'
                          ? 'bg-[#eff4fb] font-semibold text-[#17243a]'
                          : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          selectedDistrictKey === 'all' ? 'bg-[#f08a18]' : 'bg-[#cbd5e1]'
                        }`}
                      />
                      <span>All Districts</span>
                    </button>

                    {DISTRICTS.map((district) => {
                      const isActive = selectedDistrictKey === district.key
                      return (
                        <button
                          key={district.key}
                          type="button"
                          role="menuitem"
                          onClick={() => handlePickDistrict(district.key)}
                          className={`bs-tactile flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15.5px] ${
                            isActive
                              ? 'bg-[#eff4fb] font-semibold text-[#17243a]'
                              : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                          }`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                            <img
                              src={district.logo}
                              alt=""
                              className="h-full w-full object-contain"
                            />
                          </span>
                          <span className="truncate">{district.short}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom Trailing Utility Actions: Portal Profile + Back to Main Site (Globe) */}
        <div
          className={`space-y-1.5 border-t border-[#f1f3f6] py-4 ${
            isCollapsedRail ? 'px-2.5' : 'px-3.5'
          }`}
        >
          <div className="group/portal relative">
            <button
              type="button"
              onClick={() => {
                setOpenFlyout(null)
                onCloseMobileExpanded()
                onOpenLogin()
              }}
              className={`bs-tactile flex w-full items-center rounded-xl font-heading text-[16px] font-semibold text-[#17243a] hover:bg-[#eff4fb] hover:text-[#28458b] ${
                isCollapsedRail ? 'h-12 justify-center px-0' : 'gap-3.5 px-3.5 py-3 text-left'
              }`}
            >
              <CircleUserRound className="h-[23px] w-[23px] shrink-0 text-[#28458b]" />
              {!isCollapsedRail && <span className="truncate">Portal Log In</span>}
            </button>

            {isCollapsedRail && (
              <span
                role="tooltip"
                className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/portal:translate-x-0 group-hover/portal:opacity-100"
              >
                Portal Log In
              </span>
            )}
          </div>

          <div className="group/back relative">
            <button
              type="button"
              onClick={onExitToSite}
              className={`bs-tactile flex w-full items-center rounded-xl font-heading text-[16px] font-semibold text-[#475569] hover:bg-[#ecfdf3] hover:text-[#0e6b40] ${
                isCollapsedRail ? 'h-12 justify-center px-0' : 'gap-3.5 px-3.5 py-3 text-left'
              }`}
            >
              <Globe className="h-[23px] w-[23px] shrink-0 text-[#0e6b40]" />
              {!isCollapsedRail && <span className="truncate">Back to Main Site</span>}
            </button>

            {isCollapsedRail && (
              <span
                role="tooltip"
                className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 translate-x-1 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white opacity-0 shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)] transition-[opacity,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/back:translate-x-0 group-hover/back:opacity-100"
              >
                Back to Main Site
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Layout Spacers matching fixed sidebar widths so main workspace aligns cleanly */}
      <div aria-hidden="true" className="w-[68px] shrink-0 sm:w-[74px] md:hidden" />
      <div
        aria-hidden="true"
        className={`hidden shrink-0 transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${
          collapsed ? 'w-[84px]' : 'w-[286px]'
        }`}
      />

      {/* Persistent Collapsed Icon Rail on Mobile (< md) — always exact viewport height */}
      <aside
        ref={mobileAsideRef}
        className="overscroll-contain fixed inset-y-0 left-0 z-40 w-[68px] border-r border-[#e8ecf2] bg-white shadow-[6px_0_26px_-10px_rgba(23,36,58,0.14),1px_0_4px_rgba(23,36,58,0.04)] sm:w-[74px] md:hidden"
      >
        {renderSidebarBody(true, 'mobile-rail')}
      </aside>

      {/* Desktop Fixed Collapsible White Sidebar (>= md) — always exact viewport height */}
      <aside
        ref={desktopAsideRef}
        className={`overscroll-contain fixed inset-y-0 left-0 z-40 hidden border-r border-[#e8ecf2] bg-white shadow-[8px_0_32px_-12px_rgba(23,36,58,0.14),1px_0_6px_rgba(23,36,58,0.05)] transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${
          collapsed ? 'w-[84px]' : 'w-[286px]'
        }`}
      >
        {renderSidebarBody(collapsed, 'desktop')}
      </aside>

      {/* Mobile Expanded Overlay Drawer (fixed exact viewport height) */}
      {mobileExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded gallery sidebar"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          <div
            aria-hidden="true"
            onClick={onCloseMobileExpanded}
            className="bs-overlay-enter fixed inset-0 bg-[#0b1220]/35 backdrop-blur-xs"
          />
          <div
            ref={mobileDrawerRef}
            className="bs-surface-enter overscroll-contain relative z-10 h-full w-[292px] max-w-[85vw] shadow-2xl"
          >
            {renderSidebarBody(false, 'mobile-expanded')}
          </div>
        </div>
      )}
    </>
  )
}

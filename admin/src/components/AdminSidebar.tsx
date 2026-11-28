import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, CircleUserRound, Globe, LogOut } from 'lucide-react'
import { AutoHideScrollArea, SidebarToggleIcon, SmartPopover } from '@brightstart/ui'
import { ADMIN_MODULES, type AdminModuleDefinition } from '@/modules/registry'

export interface NoticeAnchor {
  top: number
  left: number
}

interface AdminSidebarProps {
  collapsed: boolean
  mobileExpanded: boolean
  publicSiteUrl: string
  onToggleCollapse: () => void
  onOpenMobileExpanded: () => void
  onCloseMobileExpanded: () => void
  onSelectComingSoon: (moduleLabel: string, anchor: NoticeAnchor | null) => void
  onSignOut: () => void
}

export function AdminSidebar({
  collapsed,
  mobileExpanded,
  publicSiteUrl,
  onToggleCollapse,
  onOpenMobileExpanded,
  onCloseMobileExpanded,
  onSelectComingSoon,
  onSignOut,
}: AdminSidebarProps) {
  const location = useLocation()
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => ({
    gallery: true,
    directory: true,
  }))
  const [flyoutState, setFlyoutState] = useState<{
    moduleKey: string
    mode: 'desktop' | 'mobile-rail'
  } | null>(null)
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    label: string
    top: number
    left: number
  } | null>(null)
  const flyoutAnchorRef = useRef<HTMLButtonElement | null>(null)
  const desktopAsideRef = useRef<HTMLElement>(null)
  const mobileAsideRef = useRef<HTMLElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)

  const activeModules = ADMIN_MODULES.filter((m) => m.status === 'active')
  const comingSoonModules = ADMIN_MODULES.filter((m) => m.status === 'coming_soon')

  function showCollapsedTooltip(label: string, el: HTMLElement) {
    const rect = el.getBoundingClientRect()
    setHoveredTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    })
  }

  function hideCollapsedTooltip() {
    setHoveredTooltip(null)
  }

  // Isolate wheel scrolling over the sidebar so it never scrolls the main workspace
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

  // Close mobile expanded drawer on Escape and lock background scroll while open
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

  function triggerComingSoon(
    label: string,
    mode: 'desktop' | 'mobile-rail' | 'mobile-expanded',
    buttonEl: HTMLButtonElement,
  ) {
    setFlyoutState(null)
    hideCollapsedTooltip()

    if (mode === 'mobile-expanded') {
      onCloseMobileExpanded()
      onSelectComingSoon(label, null)
      return
    }

    const rect = buttonEl.getBoundingClientRect()
    const asideRect = (
      mode === 'desktop' ? desktopAsideRef.current : mobileAsideRef.current
    )?.getBoundingClientRect()

    onSelectComingSoon(label, {
      top: rect.top + rect.height / 2,
      left: (asideRect?.right ?? rect.right) + 12,
    })
  }

  function renderModuleNavItem(
    mod: AdminModuleDefinition,
    isCollapsedRail: boolean,
    mode: 'desktop' | 'mobile-rail' | 'mobile-expanded',
  ) {
    const Icon = mod.icon
    const isSoon = mod.status === 'coming_soon'

    // Expandable Tree Module (Gallery, Directory, etc.)
    if (mod.children && mod.children.length > 0) {
      const isBranchActive = location.pathname.startsWith(mod.path)
      const isExpanded = expandedModules[mod.key] ?? isBranchActive
      const isFlyoutOpenHere =
        isCollapsedRail && flyoutState?.moduleKey === mod.key && flyoutState.mode === mode

      return (
        <div key={mod.key} className="group/tree relative">
          <button
            type="button"
            aria-expanded={isCollapsedRail ? isFlyoutOpenHere : isExpanded}
            onMouseEnter={(e) => {
              if (isCollapsedRail && !isFlyoutOpenHere) {
                showCollapsedTooltip(mod.label, e.currentTarget)
              }
            }}
            onMouseLeave={hideCollapsedTooltip}
            onFocus={(e) => {
              if (isCollapsedRail && !isFlyoutOpenHere) {
                showCollapsedTooltip(mod.label, e.currentTarget)
              }
            }}
            onBlur={hideCollapsedTooltip}
            onClick={(e) => {
              hideCollapsedTooltip()
              if (isCollapsedRail) {
                flyoutAnchorRef.current = e.currentTarget
                const nextMode = mode === 'desktop' ? 'desktop' : 'mobile-rail'
                setFlyoutState((prev) =>
                  prev && prev.moduleKey === mod.key && prev.mode === nextMode
                    ? null
                    : { moduleKey: mod.key, mode: nextMode },
                )
              } else {
                setExpandedModules((prev) => ({ ...prev, [mod.key]: !isExpanded }))
              }
            }}
            className={`bs-tactile relative flex w-full items-center rounded-xl text-[16px] ${
              isCollapsedRail
                ? 'h-12 justify-center px-0'
                : 'justify-between gap-3.5 px-3.5 py-3'
            } ${
              isBranchActive || isFlyoutOpenHere
                ? `${mod.activeBgClass} font-semibold text-[#17243a]`
                : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <Icon
                className={`h-[22px] w-[22px] shrink-0 ${mod.iconColorClass} ${
                  isBranchActive ? 'opacity-100' : 'opacity-85 group-hover/tree:opacity-100'
                }`}
              />
              {!isCollapsedRail && <span className="truncate">{mod.label}</span>}
            </span>

            {!isCollapsedRail && (
              <ChevronDown
                className={`h-[18px] w-[18px] shrink-0 text-[#94a3b8] transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExpanded ? `rotate-180 ${mod.iconColorClass}` : ''
                }`}
              />
            )}

            {isCollapsedRail && isBranchActive && (
              <span
                className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white"
                style={{ backgroundColor: mod.accentHex }}
              />
            )}
          </button>

          {!isCollapsedRail && (
            <div
              aria-hidden={!isExpanded}
              className={`bs-accordion-body ${
                isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="relative mt-1.5 ml-[23px] space-y-1 border-l border-[#e6e9ef] pl-3.5">
                  {mod.children.map((child) => {
                    const ChildIcon = child.icon
                    return (
                      <NavLink
                        key={child.key}
                        to={child.path}
                        end={child.end}
                        tabIndex={isExpanded ? 0 : -1}
                        onClick={onCloseMobileExpanded}
                        className={({ isActive }) =>
                          `bs-tactile relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] before:pointer-events-none before:absolute before:top-1/2 before:-left-3.5 before:h-px before:w-3 before:bg-[#e6e9ef] ${
                            isActive
                              ? 'bg-[#f1f5f9] font-semibold text-[#17243a]'
                              : 'font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <ChildIcon
                              className={`h-[17px] w-[17px] shrink-0 ${
                                isActive ? mod.iconColorClass : 'text-[#94a3b8]'
                              }`}
                            />
                            <span className="truncate">{child.label}</span>
                          </>
                        )}
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )
    }

    // Coming Soon Module Item -> Triggers NoticeCallout WITHOUT routing away from Gallery
    if (isSoon) {
      return (
        <div key={mod.key} className="group/nav relative">
          <button
            type="button"
            onMouseEnter={(e) => {
              if (isCollapsedRail) {
                showCollapsedTooltip(`${mod.label} · Soon`, e.currentTarget)
              }
            }}
            onMouseLeave={hideCollapsedTooltip}
            onFocus={(e) => {
              if (isCollapsedRail) {
                showCollapsedTooltip(`${mod.label} · Soon`, e.currentTarget)
              }
            }}
            onBlur={hideCollapsedTooltip}
            onClick={(e) => triggerComingSoon(mod.label, mode, e.currentTarget)}
            className={`bs-tactile flex w-full items-center rounded-xl text-[15.5px] font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a] ${
              isCollapsedRail
                ? 'h-12 justify-center px-0'
                : 'justify-between gap-2.5 px-3.5 py-2.5 text-left'
            }`}
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <Icon
                className={`h-[21px] w-[21px] shrink-0 opacity-65 transition-opacity duration-150 group-hover/nav:opacity-100 ${mod.iconColorClass}`}
              />
              {!isCollapsedRail && <span className="truncate">{mod.label}</span>}
            </span>

            {!isCollapsedRail && (
              <span className="shrink-0 rounded-full border border-[#e6e9ef] bg-[#f8fafc] px-2 py-0.5 text-[10.5px] font-bold tracking-[0.04em] text-[#64748b] uppercase">
                Soon
              </span>
            )}
          </button>
        </div>
      )
    }

    // Active flat module link (future active modules)
    return (
      <div key={mod.key} className="group/nav relative">
        <NavLink
          to={mod.path}
          end={mod.end}
          onMouseEnter={(e) => {
            if (isCollapsedRail) {
              showCollapsedTooltip(mod.label, e.currentTarget)
            }
          }}
          onMouseLeave={hideCollapsedTooltip}
          onFocus={(e) => {
            if (isCollapsedRail) {
              showCollapsedTooltip(mod.label, e.currentTarget)
            }
          }}
          onBlur={hideCollapsedTooltip}
          onClick={() => {
            hideCollapsedTooltip()
            setFlyoutState(null)
            onCloseMobileExpanded()
          }}
          className={({ isActive }) =>
            `bs-tactile flex w-full items-center rounded-xl text-[15.5px] ${
              isCollapsedRail
                ? 'h-12 justify-center px-0'
                : 'justify-between gap-2.5 px-3.5 py-2.5'
            } ${
              isActive
                ? `${mod.activeBgClass} font-semibold text-[#17243a]`
                : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
            }`
          }
        >
          {({ isActive }) => (
            <span className="flex min-w-0 items-center gap-3.5">
              <Icon
                className={`h-[21px] w-[21px] shrink-0 transition-opacity duration-150 ${
                  mod.iconColorClass
                } ${isActive ? 'opacity-100' : 'opacity-85 group-hover/nav:opacity-100'}`}
              />
              {!isCollapsedRail && <span className="truncate">{mod.label}</span>}
            </span>
          )}
        </NavLink>
      </div>
    )
  }

  function renderSidebarBody(
    isCollapsedRail: boolean,
    mode: 'desktop' | 'mobile-rail' | 'mobile-expanded',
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
                  onMouseEnter={(e) => showCollapsedTooltip('Expand sidebar', e.currentTarget)}
                  onMouseLeave={hideCollapsedTooltip}
                  onFocus={(e) => showCollapsedTooltip('Expand sidebar', e.currentTarget)}
                  onBlur={hideCollapsedTooltip}
                  onClick={() => {
                    hideCollapsedTooltip()
                    setFlyoutState(null)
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
              </div>
            ) : (
              <>
                <Link
                  to="/gallery"
                  onClick={onCloseMobileExpanded}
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
                    <span className="block truncate font-heading text-[22px] font-extrabold tracking-tight text-[#17243a]">
                      Bright<span className="text-[#f08a18]">Start</span>
                    </span>
                    <span className="mt-1 block font-editorial text-[14px] font-medium italic text-[#64748b]">
                      Admin
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    hideCollapsedTooltip()
                    setFlyoutState(null)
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

          {/* Scrollable Modular Monolith Navigation with Auto-Hiding Scrollbar */}
          <AutoHideScrollArea
            as="nav"
            dataSidebarScroll
            onScroll={hideCollapsedTooltip}
            ariaLabel="Admin modules navigation"
            className={`space-y-1.5 py-4 ${isCollapsedRail ? 'px-2.5' : 'px-3.5'}`}
          >
            {/* Active Focus Module (Gallery) */}
            {activeModules.map((mod) => renderModuleNavItem(mod, isCollapsedRail, mode))}

            {/* Divider + Label for Planned Modules */}
            <div className="pt-2.5 pb-1">
              <div className="border-t border-[#f1f3f6]" />
              {!isCollapsedRail && (
                <p className="mt-3 px-3.5 font-heading text-[11px] font-extrabold tracking-[0.11em] text-[#94a3b8] uppercase">
                  Upcoming Modules
                </p>
              )}
            </div>

            {comingSoonModules.map((mod) => renderModuleNavItem(mod, isCollapsedRail, mode))}
          </AutoHideScrollArea>
        </div>

        {/* Bottom Trailing Utility Actions: Account (Soon) + Public Website + Sign Out */}
        <div
          className={`shrink-0 space-y-1 border-t border-[#f1f3f6] py-3.5 ${
            isCollapsedRail ? 'px-2.5' : 'px-3.5'
          }`}
        >
          <div className="group/profile relative">
            <button
              type="button"
              onMouseEnter={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Account · Soon', e.currentTarget)
              }}
              onMouseLeave={hideCollapsedTooltip}
              onFocus={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Account · Soon', e.currentTarget)
              }}
              onBlur={hideCollapsedTooltip}
              onClick={(e) => triggerComingSoon('Account & Profile', mode, e.currentTarget)}
              className={`bs-tactile flex w-full items-center rounded-xl font-heading text-[15px] font-semibold text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b] ${
                isCollapsedRail
                  ? 'h-11 justify-center px-0'
                  : 'justify-between gap-2.5 px-3.5 py-2.5 text-left'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3.5">
                <CircleUserRound className="h-[21px] w-[21px] shrink-0 text-[#28458b]" />
                {!isCollapsedRail && <span className="truncate">Account</span>}
              </span>
              {!isCollapsedRail && (
                <span className="shrink-0 rounded-full border border-[#e6e9ef] bg-[#f8fafc] px-2 py-0.5 text-[10.5px] font-bold tracking-[0.04em] text-[#64748b] uppercase">
                  Soon
                </span>
              )}
            </button>
          </div>

          <div className="group/site relative">
            <a
              href={publicSiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Public Website', e.currentTarget)
              }}
              onMouseLeave={hideCollapsedTooltip}
              onFocus={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Public Website', e.currentTarget)
              }}
              onBlur={hideCollapsedTooltip}
              onClick={() => {
                hideCollapsedTooltip()
                onCloseMobileExpanded()
              }}
              className={`bs-tactile flex w-full items-center rounded-xl font-heading text-[15px] font-semibold text-[#475569] hover:bg-[#ecfdf3] hover:text-[#0e6b40] ${
                isCollapsedRail ? 'h-11 justify-center px-0' : 'gap-3.5 px-3.5 py-2.5 text-left'
              }`}
            >
              <Globe className="h-[21px] w-[21px] shrink-0 text-[#0e6b40]" />
              {!isCollapsedRail && <span className="truncate">Public Website</span>}
            </a>
          </div>

          <div className="group/signout relative">
            <button
              type="button"
              onMouseEnter={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Sign Out', e.currentTarget)
              }}
              onMouseLeave={hideCollapsedTooltip}
              onFocus={(e) => {
                if (isCollapsedRail) showCollapsedTooltip('Sign Out', e.currentTarget)
              }}
              onBlur={hideCollapsedTooltip}
              onClick={() => {
                hideCollapsedTooltip()
                setFlyoutState(null)
                onCloseMobileExpanded()
                onSignOut()
              }}
              className={`bs-tactile flex w-full items-center rounded-xl font-heading text-[15px] font-semibold text-[#475569] hover:bg-[#fef2f2] hover:text-[#cc2222] ${
                isCollapsedRail ? 'h-11 justify-center px-0' : 'gap-3.5 px-3.5 py-2.5 text-left'
              }`}
            >
              <LogOut className="h-[21px] w-[21px] shrink-0 text-[#cc2222]" />
              {!isCollapsedRail && <span className="truncate">Sign Out</span>}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const activeFlyoutModule = flyoutState
    ? activeModules.find(
        (m) => m.key === flyoutState.moduleKey && m.children && m.children.length > 0,
      )
    : undefined

  return (
    <>
      {/* Layout Spacers matching fixed sidebar widths */}
      <div aria-hidden="true" className="w-[68px] shrink-0 sm:w-[74px] md:hidden" />
      <div
        aria-hidden="true"
        className={`hidden shrink-0 transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${
          collapsed ? 'w-[84px]' : 'w-[286px]'
        }`}
      />

      {/* Persistent Collapsed Icon Rail on Mobile (< md) */}
      <aside
        ref={mobileAsideRef}
        className="overscroll-contain fixed inset-y-0 left-0 z-40 w-[68px] overflow-hidden border-r border-[#e8ecf2] bg-white shadow-[6px_0_26px_-10px_rgba(23,36,58,0.14),1px_0_4px_rgba(23,36,58,0.04)] sm:w-[74px] md:hidden"
      >
        {renderSidebarBody(true, 'mobile-rail')}
      </aside>

      {/* Desktop Fixed Collapsible White Sidebar (>= md) */}
      <aside
        ref={desktopAsideRef}
        className={`overscroll-contain fixed inset-y-0 left-0 z-40 hidden overflow-hidden border-r border-[#e8ecf2] bg-white shadow-[8px_0_32px_-12px_rgba(23,36,58,0.14),1px_0_6px_rgba(23,36,58,0.05)] transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${
          collapsed ? 'w-[84px]' : 'w-[286px]'
        }`}
      >
        {renderSidebarBody(collapsed, 'desktop')}
      </aside>

      {/* Portaled Collapsed Tree Module Flyout (Gallery, Directory, etc.) */}
      {activeFlyoutModule?.children && (
        <SmartPopover
          open={flyoutState !== null && !(flyoutState.mode === 'desktop' && !collapsed)}
          anchorRef={flyoutAnchorRef}
          width={248}
          preferredSide="right"
          align="start"
          offset={12}
          role="menu"
          ariaLabel={`${activeFlyoutModule.label} module sections`}
          onDismiss={() => setFlyoutState(null)}
          className="rounded-2xl border border-[#e5e7eb] bg-white p-2.5 shadow-[0_24px_60px_-14px_rgba(23,36,58,0.24),0_8px_20px_-6px_rgba(23,36,58,0.1)] ring-1 ring-[#17243a]/[0.05]"
        >
          <div className="mb-1.5 border-b border-[#f1f5f9] px-3 py-2">
            <p
              className={`font-heading text-[12.5px] font-bold tracking-[0.09em] uppercase ${activeFlyoutModule.iconColorClass}`}
            >
              {activeFlyoutModule.label} Module
            </p>
          </div>
          <div className="space-y-0.5">
            {activeFlyoutModule.children.map((child) => {
              const ChildIcon = child.icon
              return (
                <NavLink
                  key={child.key}
                  to={child.path}
                  end={child.end}
                  role="menuitem"
                  onClick={() => {
                    setFlyoutState(null)
                    onCloseMobileExpanded()
                  }}
                  className={({ isActive }) =>
                    `bs-tactile flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] ${
                      isActive
                        ? `${activeFlyoutModule.activeBgClass} font-semibold text-[#17243a]`
                        : 'font-medium text-[#475569] hover:bg-[#f8fafc] hover:text-[#17243a]'
                    }`
                  }
                >
                  <ChildIcon
                    className={`h-[18px] w-[18px] shrink-0 ${activeFlyoutModule.iconColorClass}`}
                  />
                  <span className="truncate">{child.label}</span>
                </NavLink>
              )
            })}
          </div>
        </SmartPopover>
      )}

      {/* Portaled Tooltip for Collapsed Sidebar Rail Items */}
      {hoveredTooltip &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${hoveredTooltip.top}px`,
              left: `${hoveredTooltip.left}px`,
            }}
            className="pointer-events-none z-[70] -translate-y-1/2 rounded-lg bg-[#17243a] px-3.5 py-2 text-[14px] font-semibold whitespace-nowrap text-white shadow-[0_10px_24px_-6px_rgba(23,36,58,0.45)]"
          >
            {hoveredTooltip.label}
          </span>,
          document.body,
        )}

      {/* Mobile Expanded Overlay Drawer */}
      {mobileExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded admin sidebar"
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

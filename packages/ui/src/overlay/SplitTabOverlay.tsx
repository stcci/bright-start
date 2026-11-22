import { useEffect, type ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'

export interface SplitTabItem<TKey extends string = string> {
  key: TKey
  label: string
  icon: LucideIcon
  badge?: string
  activeIconClass?: string
}

export interface SplitTabOverlayProps<TKey extends string = string> {
  /** Top editorial kicker row (string or custom node). */
  kicker: ReactNode
  /** Main modal title rendered in editorial serif typography. */
  title: string
  /** Optional context pills or quick-action buttons rendered to the left of the Close button. */
  headerActions?: ReactNode
  /** Tabs rendered in the desktop left rail and mobile horizontal pill strip. */
  tabs: SplitTabItem<TKey>[]
  activeTab: TKey
  onTabChange: (tab: TKey) => void
  /** Main scrollable content panel on the right. */
  children: ReactNode
  /** Optional nested modal/lightbox portal rendered above the overlay. */
  portalOverlay?: ReactNode
  /** Deliberate close handler — only triggered by clicking the Close button. */
  onClose: () => void
  /** Accessible label for the Close button. */
  closeAriaLabel?: string
  /** Accessible label for the tablist. */
  tabListAriaLabel?: string
}

/**
 * Shared BrightStart full-screen split-tab overlay (desktop left rail, mobile horizontal pill tabs).
 * Deliberately closes only via the explicit Close button.
 */
export function SplitTabOverlay<TKey extends string = string>({
  kicker,
  title,
  headerActions,
  tabs,
  activeTab,
  onTabChange,
  children,
  portalOverlay,
  onClose,
  closeAriaLabel = 'Close details',
  tabListAriaLabel = 'Sections',
}: SplitTabOverlayProps<TKey>) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bs-split-overlay-title"
      className="bs-overlay-enter fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-white"
    >
      {/* Full-Screen Editorial Workspace */}
      <div className="bs-surface-enter flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white">
        {/* Clean Top Editorial Header */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#eff1f5] px-4 py-3.5 sm:px-8 md:py-5">
          <div className="min-w-0">
            <div className="font-heading text-[12px] font-extrabold tracking-[0.12em] text-[#28458b] uppercase">
              {kicker}
            </div>
            <h2
              id="bs-split-overlay-title"
              className="mt-1.5 font-editorial text-[24px] leading-[1.18] font-semibold tracking-[-0.015em] text-[#17243a] sm:text-[32px]"
            >
              {title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {headerActions}

            {/* Deliberate Close Button — Icon turns red on hover */}
            <button
              type="button"
              onClick={onClose}
              aria-label={closeAriaLabel}
              title="Close"
              className="bs-tactile inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#17243a] hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#dc2626]"
            >
              <X className="h-[19px] w-[19px]" />
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Pill Tabs (< md) */}
        <div
          role="tablist"
          aria-label={tabListAriaLabel}
          className="bs-sidebar-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#eff1f5] bg-[#fafbfd] px-4 py-2.5 md:hidden"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.key)}
                className={`bs-tactile inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[13.5px] font-semibold ${
                  isActive
                    ? 'bg-[#28458b] text-white shadow-xs'
                    : 'bg-white text-[#475569] ring-1 ring-[#e2e8f0]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#f1f5f9] text-[#475569]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Main Split Body: Left Navigation Rail (Desktop) + Right Scrollable Panel */}
        <div className="flex min-h-0 flex-1">
          <nav
            role="tablist"
            aria-label={tabListAriaLabel}
            className="hidden w-[268px] shrink-0 flex-col gap-1.5 border-r border-[#eff1f5] bg-white p-5 md:flex"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onTabChange(tab.key)}
                  className={`bs-tactile flex w-full items-center justify-between gap-2.5 rounded-xl px-4 py-3 text-left text-[15.5px] ${
                    isActive
                      ? 'bg-[#f4f6fa] font-semibold text-[#17243a]'
                      : 'font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#17243a]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-[19px] w-[19px] shrink-0 ${
                        isActive ? (tab.activeIconClass ?? 'text-[#28458b]') : 'text-[#94a3b8]'
                      }`}
                    />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge && (
                    <span className="rounded-full bg-[#eef1f6] px-2.5 py-0.5 text-[12px] font-bold text-[#475569]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Scrollable Content Panel */}
          <div className="bs-sidebar-scroll overscroll-contain min-h-0 flex-1 overflow-y-auto px-4 py-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-7 lg:px-10">
            {children}
          </div>
        </div>
      </div>

      {portalOverlay}
    </div>
  )
}

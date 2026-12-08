import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, MapPin, X } from 'lucide-react'
import { SearchTopbarShell, SelectDropdown } from '@brightstart/ui'
import {
  DEFAULT_PORTAL_FILTERS,
  PORTAL_ROLE_OPTIONS,
  getPortalRoleMeta,
  type PortalFilterState,
  type PortalSortBy,
  type PortalStatusFilter,
  type PortalUserRole,
} from '@/types'

interface PortalTopbarProps {
  placeholder: string
  searchQuery: string
  filters: PortalFilterState
  showFilterControl: boolean
  userInitials: string
  userAvatarUrl?: string | null
  userLabel: string
  userRole: PortalUserRole
  scopePillLabel: string
  isPreviewMode: boolean
  statsOpen: boolean
  onToggleStats: () => void
  onSearchChange: (q: string) => void
  onApplyFilters: (next: PortalFilterState) => void
  onQuickPatchFilters: (next: PortalFilterState) => void
  onResetAllFilters: () => void
  onSwitchPreviewRole: (role: PortalUserRole) => void
}

const STATUS_OPTIONS: { key: PortalStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
]

const SORT_OPTIONS: { key: PortalSortBy; label: string }[] = [
  { key: 'title', label: 'A–Z' },
  { key: 'newest', label: 'Newest' },
  { key: 'oldest', label: 'Oldest' },
]

function countActiveFilters(f: PortalFilterState): number {
  return (f.status !== 'all' ? 1 : 0) + (f.sortBy !== 'title' ? 1 : 0)
}

export function PortalTopbar({
  placeholder,
  searchQuery,
  filters,
  showFilterControl,
  userInitials,
  userAvatarUrl = null,
  userLabel,
  userRole,
  scopePillLabel,
  isPreviewMode,
  statsOpen,
  onToggleStats,
  onSearchChange,
  onApplyFilters,
  onQuickPatchFilters,
  onResetAllFilters,
  onSwitchPreviewRole,
}: PortalTopbarProps) {
  const [filterOpen, setFilterOpen] = useState(false)
  const [draftFilters, setDraftFilters] = useState<PortalFilterState>(filters)

  const roleMeta = getPortalRoleMeta(userRole)
  const activeFilterCount = showFilterControl ? countActiveFilters(filters) : 0
  const draftFilterCount = countActiveFilters(draftFilters)

  function openFilterPopover() {
    setDraftFilters(filters)
    setFilterOpen(true)
  }

  return (
    <SearchTopbarShell
      searchQuery={searchQuery}
      searchPlaceholder={placeholder}
      searchAriaLabel="Search BrightStart portal"
      onSearchChange={onSearchChange}
      filterOpen={showFilterControl ? filterOpen : false}
      activeFilterCount={activeFilterCount}
      filterDialogLabel="Portal filters"
      onToggleFilter={() => {
        if (!showFilterControl) return
        if (filterOpen) setFilterOpen(false)
        else openFilterPopover()
      }}
      onCloseFilter={() => setFilterOpen(false)}
      leadingActions={
        <button
          type="button"
          aria-pressed={statsOpen}
          aria-label={statsOpen ? 'Hide stats' : 'Show stats'}
          title={statsOpen ? 'Hide stats' : 'Show stats'}
          onClick={onToggleStats}
          className={`bs-tactile inline-flex h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-colors ${
            statsOpen
              ? 'border-[#28458b]/30 bg-[#eff4fb] text-[#28458b] hover:bg-[#e3ecfa]'
              : 'border-[#d9e1ec] bg-white text-[#17243a] shadow-[0_6px_22px_-10px_rgba(23,36,58,0.16),0_1px_3px_rgba(23,36,58,0.06)] hover:border-[#28458b] hover:text-[#28458b]'
          }`}
        >
          <BarChart3 className="h-[18px] w-[18px] shrink-0" />
          <span className="hidden sm:inline">{statsOpen ? 'Hide Stats' : 'Show Stats'}</span>
        </button>
      }
      filterPopoverContent={
        showFilterControl ? (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[18px] font-bold text-[#17243a]">Filters</h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close filters"
                className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Account status</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                  {STATUS_OPTIONS.map((opt) => {
                    const isActive = draftFilters.status === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDraftFilters((prev) => ({ ...prev, status: opt.key }))}
                        className={`bs-tactile rounded-lg py-2 text-[14px] font-semibold ${
                          isActive
                            ? 'bg-[#28458b] text-white shadow-xs'
                            : 'text-[#475569] hover:text-[#17243a]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Sort</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                  {SORT_OPTIONS.map((opt) => {
                    const isActive = draftFilters.sortBy === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDraftFilters((prev) => ({ ...prev, sortBy: opt.key }))}
                        className={`bs-tactile rounded-lg py-2 text-[14px] font-semibold ${
                          isActive
                            ? 'bg-[#28458b] text-white shadow-xs'
                            : 'text-[#475569] hover:text-[#17243a]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#f1f3f6] pt-4">
              <button
                type="button"
                onClick={() => setDraftFilters(DEFAULT_PORTAL_FILTERS)}
                disabled={draftFilterCount === 0}
                className="bs-tactile rounded-full px-3.5 py-2 text-[14px] font-bold text-[#cc2222] hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear all
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterOpen(false)
                  onApplyFilters(draftFilters)
                }}
                className="bs-tactile rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14.5px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a]"
              >
                Apply filters
              </button>
            </div>
          </>
        ) : undefined
      }
      trailingActions={
        <div className="flex shrink-0 items-center gap-2.5">
          {isPreviewMode ? (
            <div className="hidden w-[196px] sm:block">
              <SelectDropdown
                ariaLabel="Preview portal role"
                value={userRole}
                onChange={(next) => onSwitchPreviewRole(next as PortalUserRole)}
                options={PORTAL_ROLE_OPTIONS.map((r) => ({
                  value: r.value,
                  label: r.label,
                  dotColor: r.dotColor,
                }))}
                pill
                size="lg"
                className="shadow-[0_6px_18px_-10px_rgba(23,36,58,0.14)]"
              />
            </div>
          ) : (
            <div
              title={scopePillLabel}
              className="hidden h-[50px] items-center gap-2 rounded-full border border-[#dce3ee] bg-white px-4 text-[13.5px] font-semibold text-[#17243a] shadow-[0_6px_18px_-10px_rgba(23,36,58,0.12)] lg:inline-flex"
            >
              <MapPin className="h-4 w-4 shrink-0" style={{ color: roleMeta.dotColor }} />
              <span className="max-w-[180px] truncate">{scopePillLabel}</span>
            </div>
          )}

          <Link
            to="/profile"
            aria-label="Open Account settings"
            title={isPreviewMode ? `${userLabel} (Local Preview Mode)` : `${userLabel} · Account`}
            className="bs-tactile relative hidden h-[50px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#dce3ee] bg-[#f1f5fb] font-heading text-[14px] font-extrabold text-[#28458b] shadow-[0_6px_18px_-10px_rgba(23,36,58,0.14)] hover:border-[#28458b] sm:inline-flex"
          >
            {userAvatarUrl ? (
              <img src={userAvatarUrl} alt={userLabel} className="h-full w-full object-cover" />
            ) : (
              userInitials
            )}
            {isPreviewMode && (
              <span
                aria-label="Local Preview Mode"
                className="absolute right-0.5 bottom-0.5 h-3 w-3 rounded-full bg-[#f08a18] ring-2 ring-white"
              />
            )}
          </Link>
        </div>
      }
      activeChips={
        activeFilterCount > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {filters.status !== 'all' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, status: 'all' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <span>Status: {filters.status === 'active' ? 'Active' : 'Inactive'}</span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            {filters.sortBy !== 'title' && (
              <button
                type="button"
                onClick={() => onQuickPatchFilters({ ...filters, sortBy: 'title' })}
                className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#b9cff4] bg-[#eff5ff] px-3.5 py-1.5 text-[14px] font-semibold text-[#17243a] shadow-[0_6px_16px_-6px_rgba(23,36,58,0.18)] hover:border-[#28458b] hover:bg-[#e4eeff]"
              >
                <span>
                  Sort: {SORT_OPTIONS.find((s) => s.key === filters.sortBy)?.label ?? filters.sortBy}
                </span>
                <X className="h-4 w-4 text-[#28458b]" />
              </button>
            )}

            <button
              type="button"
              onClick={onResetAllFilters}
              className="bs-tactile inline-flex items-center rounded-full border border-[#fecaca] bg-[#fef2f2] px-3.5 py-1.5 text-[14px] font-bold text-[#cc2222] shadow-[0_6px_16px_-6px_rgba(204,34,34,0.18)] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
            >
              Clear all
            </button>
          </div>
        ) : undefined
      }
    />
  )
}

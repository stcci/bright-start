import { useEffect, useMemo, useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Building2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { SelectDropdown, ShimmerImage, type SelectOption } from '@brightstart/ui'
import { api } from '@/api'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import type { PortalOutletContext } from '@/components/PortalLayout'
import { useAuth } from '@/context/useAuth'
import {
  PORTAL_ROLE_OPTIONS,
  getPortalRoleMeta,
  type PortalDirectoryResponse,
  type PortalDirectoryUser,
  type PortalUser,
} from '@/types'

type DirectoryTab = 'users' | 'schools' | 'districts'

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BS'
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function buildPreviewDirectory(user: PortalUser): PortalDirectoryResponse {
  const isRegion = user.role === 'regional_director'
  const isDistrict =
    user.role === 'district_director' ||
    user.role === 'siso' ||
    user.role === 'stem_coordinator'

  return {
    scopeKind: isRegion ? 'region' : isDistrict ? 'district' : 'school',
    districts: [
      {
        id: 'preview-stma',
        slug: 'stma',
        name: user.districtName ?? 'Sekondi-Takoradi Metropolitan Assembly',
        shortName: user.districtShortName ?? 'STMA',
        accentColor: '#28458b',
        logoUrl: null,
        schoolCount: 2,
        userCount: 4,
      },
    ],
    schools: [
      {
        id: 'preview-stjohn',
        districtId: 'preview-stma',
        districtName: user.districtName ?? 'Sekondi-Takoradi Metropolitan Assembly',
        districtShortName: user.districtShortName ?? 'STMA',
        districtAccentColor: '#28458b',
        slug: 'st-john-baptist',
        name: user.schoolName ?? 'St. John The Baptist Catholic Primary (Essaman)',
        community: user.schoolCommunity ?? 'Essaman',
        coverImageUrl: '/images/schools/stjohn.jpg',
        userCount: 3,
      },
    ],
    users: [
      {
        id: user.id,
        fullName: user.name,
        email: user.email,
        phone: null,
        role: user.role,
        isActive: true,
        districtId: user.districtId,
        districtName: user.districtName,
        districtShortName: user.districtShortName,
        schoolId: user.schoolId,
        schoolName: user.schoolName,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'preview-teacher-1',
        fullName: 'Abena Boateng',
        email: 'abena.boateng@brightstart.local',
        phone: '+233241112233',
        role: 'teacher',
        isActive: true,
        districtId: 'preview-stma',
        districtName: 'Sekondi-Takoradi Metropolitan Assembly',
        districtShortName: 'STMA',
        schoolId: 'preview-stjohn',
        schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
        createdAt: new Date().toISOString(),
      },
    ],
  }
}

export function PortalDirectoryPage() {
  const { user, isPreviewMode } = useAuth()
  const { searchQuery, filters, statsOpen } = useOutletContext<PortalOutletContext>()

  const [activeTab, setActiveTab] = useState<DirectoryTab>('users')
  const [roleFilter, setRoleFilter] = useState('all')
  const [schoolFilter, setSchoolFilter] = useState('all')
  const [selectedUser, setSelectedUser] = useState<PortalDirectoryUser | null>(null)

  const isTeacher = user?.role === 'teacher'
  const isRegion = user?.role === 'regional_director'

  useEffect(() => {
    if (!selectedUser) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUser(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedUser])

  const {
    data: directoryData,
    isLoading,
    error,
  } = useQuery<PortalDirectoryResponse>({
    queryKey: ['portal', 'directory', user?.id, user?.role],
    queryFn: () => api.getDirectory(),
    enabled: Boolean(user && !isTeacher && !isPreviewMode),
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const directory =
    isPreviewMode && user ? buildPreviewDirectory(user) : (directoryData ?? null)

  const roleFilterOptions: SelectOption[] = useMemo(() => {
    const base: SelectOption[] = [{ value: 'all', label: 'All roles in scope' }]
    for (const r of PORTAL_ROLE_OPTIONS) {
      base.push({ value: r.value, label: r.label, dotColor: r.dotColor })
    }
    return base
  }, [])

  const schoolFilterOptions: SelectOption[] = useMemo(() => {
    const base: SelectOption[] = [{ value: 'all', label: 'All schools in scope' }]
    for (const s of directory?.schools ?? []) {
      base.push({ value: s.id, label: s.name, dotColor: s.districtAccentColor })
    }
    return base
  }, [directory])

  const filteredUsers = useMemo(() => {
    const list = directory?.users ?? []
    const q = searchQuery.trim().toLowerCase()

    const filtered = list.filter((item) => {
      if (filters.status === 'active' && !item.isActive) return false
      if (filters.status === 'inactive' && item.isActive) return false
      if (roleFilter !== 'all' && item.role !== roleFilter) return false
      if (schoolFilter !== 'all' && item.schoolId !== schoolFilter) return false
      if (q) {
        const meta = getPortalRoleMeta(item.role)
        const haystack = [
          item.fullName,
          item.email,
          item.phone ?? '',
          meta.label,
          item.districtName ?? '',
          item.districtShortName ?? '',
          item.schoolName ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (filters.sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt)
      }
      if (filters.sortBy === 'oldest') {
        return a.createdAt.localeCompare(b.createdAt)
      }
      return a.fullName.localeCompare(b.fullName)
    })
  }, [directory, searchQuery, filters, roleFilter, schoolFilter])

  const filteredSchools = useMemo(() => {
    const list = directory?.schools ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.community.toLowerCase().includes(q) ||
        s.districtName.toLowerCase().includes(q) ||
        s.districtShortName.toLowerCase().includes(q),
    )
  }, [directory, searchQuery])

  const filteredDistricts = useMemo(() => {
    const list = directory?.districts ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (d) => d.name.toLowerCase().includes(q) || d.shortName.toLowerCase().includes(q),
    )
  }, [directory, searchQuery])

  if (!user) return null
  if (isTeacher) {
    return <Navigate to="/dashboard" replace />
  }

  const activeCount = (directory?.users ?? []).filter((u) => u.isActive).length
  const totalUsers = directory?.users.length ?? 0

  return (
    <div className="bs-page-enter space-y-6">
      <PageHeaderBreadcrumb
        moduleLabel="Portal"
        pageLabel="Educators & Schools"
        infoTitle="Scoped Directory"
        infoSummary="Read-only participant and school directory filtered strictly to your authorized jurisdiction."
        capabilities={[
          'Accounts shown exclude system administrators and follow regional, district, or school boundaries',
          'Filter educators by role, school, account status, or search by name and community',
          'Click any educator row to inspect assignment and contact details',
        ]}
      />

      {error instanceof Error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] font-medium text-[#b91c1c]"
        >
          {error.message}
        </div>
      )}

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#64748b]">Educators in Scope</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eff4fb] text-[#28458b]">
                <Users className="h-4.5 w-4.5" />
              </span>
            </div>
            <p className="mt-3 font-heading text-[26px] font-extrabold text-[#17243a]">
              {totalUsers}
            </p>
            <p className="mt-1 text-[12.5px] text-[#64748b]">
              {activeCount} active · {totalUsers - activeCount} inactive
            </p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#64748b]">Schools in Scope</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#ecfdf3] text-[#0e6b40]">
                <Building2 className="h-4.5 w-4.5" />
              </span>
            </div>
            <p className="mt-3 font-heading text-[26px] font-extrabold text-[#17243a]">
              {directory?.schools.length ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-[#64748b]">Partner public basic schools</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#64748b]">Access Boundary</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0f9ff] text-[#0369a1]">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
            </div>
            <p className="mt-3 font-heading text-[22px] font-extrabold capitalize text-[#17243a]">
              {directory?.scopeKind ?? 'Scoped'} View
            </p>
            <p className="mt-1 text-[12.5px] text-[#64748b]">Enforced by BrightStart API</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Tabs + Filters Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#e2e8f0] bg-[#f8fafc] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`bs-tactile rounded-full px-4 py-2 font-heading text-[13.5px] font-bold ${
              activeTab === 'users'
                ? 'bg-[#28458b] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#17243a]'
            }`}
          >
            Educators ({filteredUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schools')}
            className={`bs-tactile rounded-full px-4 py-2 font-heading text-[13.5px] font-bold ${
              activeTab === 'schools'
                ? 'bg-[#28458b] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#17243a]'
            }`}
          >
            Schools ({filteredSchools.length})
          </button>
          {isRegion && (
            <button
              type="button"
              onClick={() => setActiveTab('districts')}
              className={`bs-tactile rounded-full px-4 py-2 font-heading text-[13.5px] font-bold ${
                activeTab === 'districts'
                  ? 'bg-[#28458b] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#17243a]'
              }`}
            >
              Districts ({filteredDistricts.length})
            </button>
          )}
        </div>

        {activeTab === 'users' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-[210px]">
              <SelectDropdown
                ariaLabel="Filter by role"
                value={roleFilter}
                onChange={setRoleFilter}
                options={roleFilterOptions}
                pill
                size="md"
              />
            </div>
            {(directory?.schools.length ?? 0) > 1 && (
              <div className="w-[230px]">
                <SelectDropdown
                  ariaLabel="Filter by school"
                  value={schoolFilter}
                  onChange={setSchoolFilter}
                  options={schoolFilterOptions}
                  pill
                  size="md"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tab Content */}
      {isLoading && !directory ? (
        <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="relative h-14 overflow-hidden rounded-xl bg-[#f1f5f9]">
              <span aria-hidden="true" className="bs-shimmer-layer" />
            </div>
          ))}
        </div>
      ) : activeTab === 'users' ? (
        <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
          {filteredUsers.length === 0 ? (
            <div className="px-6 py-12 text-center text-[14.5px] text-[#64748b]">
              No educators match the current filters in your scope.
            </div>
          ) : (
            <div className="divide-y divide-[#f1f5f9]">
              {filteredUsers.map((person) => {
                const roleMeta = getPortalRoleMeta(person.role)
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => setSelectedUser(person)}
                    className="bs-tactile flex w-full flex-col gap-3 px-5 py-4 text-left hover:bg-[#f8fafc] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eff4fb] font-heading text-[14px] font-extrabold text-[#28458b]">
                        {getInitials(person.fullName)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-heading text-[15px] font-bold text-[#17243a]">
                            {person.fullName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${roleMeta.badgeClass}`}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: roleMeta.dotColor }}
                            />
                            {roleMeta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[13px] text-[#64748b]">{person.email}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[13px] font-semibold text-[#334155]">
                          {person.schoolName ?? person.districtName ?? 'Western Region'}
                        </p>
                        {person.schoolName && person.districtShortName && (
                          <p className="text-[12px] text-[#64748b]">{person.districtShortName}</p>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${
                          person.isActive
                            ? 'border-[#ccebd9] bg-[#ecfdf3] text-[#0e6b40]'
                            : 'border-[#fecaca] bg-[#fef2f2] text-[#cc2222]'
                        }`}
                      >
                        {person.isActive ? (
                          <UserCheck className="h-3.5 w-3.5" />
                        ) : (
                          <UserX className="h-3.5 w-3.5" />
                        )}
                        {person.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ) : activeTab === 'schools' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredSchools.map((school) => (
            <article
              key={school.id}
              className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#e8edf8]">
                {school.coverImageUrl ? (
                  <ShimmerImage
                    src={school.coverImageUrl}
                    alt={school.name}
                    toneKey={school.id}
                    wrapperClassName="relative block h-full w-full"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#28458b]">
                    <Building2 className="h-9 w-9 opacity-50" />
                  </div>
                )}
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-bold text-white"
                    style={{ backgroundColor: school.districtAccentColor }}
                  >
                    {school.districtShortName}
                  </span>
                  <span className="text-[12.5px] font-semibold text-[#64748b]">
                    {school.userCount} {school.userCount === 1 ? 'educator' : 'educators'}
                  </span>
                </div>
                <h3 className="mt-2.5 font-heading text-[16px] leading-snug font-bold text-[#17243a]">
                  {school.name}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#64748b]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#28458b]" />
                  <span>{school.community}</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDistricts.map((district) => (
            <div
              key={district.id}
              className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: district.accentColor }}
                />
                <h3 className="font-heading text-[17px] font-bold text-[#17243a]">
                  {district.shortName}
                </h3>
              </div>
              <p className="mt-1 text-[13.5px] text-[#64748b]">{district.name}</p>
              <div className="mt-4 flex items-center gap-4 border-t border-[#f1f5f9] pt-3 text-[13px] font-semibold text-[#334155]">
                <span>{district.schoolCount} partner schools</span>
                <span>·</span>
                <span>{district.userCount} educators</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Read-Only Educator Detail Dialog */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${selectedUser.fullName}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelectedUser(null)}
            className="bs-overlay-enter fixed inset-0 bg-[#0b1220]/40 backdrop-blur-[2px]"
          />
          <div className="bs-surface-enter relative z-10 w-full max-w-md rounded-[24px] border border-[#e2e8f0] bg-white p-6 shadow-[0_32px_80px_-20px_rgba(15,23,42,0.45)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#eff4fb] font-heading text-[16px] font-extrabold text-[#28458b]">
                  {getInitials(selectedUser.fullName)}
                </span>
                <div>
                  <h2 className="font-heading text-[18px] font-bold text-[#17243a]">
                    {selectedUser.fullName}
                  </h2>
                  <p className="text-[13px] font-semibold text-[#64748b]">
                    {getPortalRoleMeta(selectedUser.role).label}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close educator details"
                className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl bg-[#f8fafc] p-4 text-[13.5px]">
              <div className="flex items-center gap-2.5 text-[#334155]">
                <Mail className="h-4 w-4 shrink-0 text-[#28458b]" />
                <span className="truncate">{selectedUser.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#334155]">
                <Phone className="h-4 w-4 shrink-0 text-[#28458b]" />
                <span>{selectedUser.phone ?? 'No phone number added'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#334155]">
                <MapPin className="h-4 w-4 shrink-0 text-[#0e6b40]" />
                <span>{selectedUser.districtName ?? 'Western Region'}</span>
              </div>
              {selectedUser.schoolName && (
                <div className="flex items-center gap-2.5 text-[#334155]">
                  <Building2 className="h-4 w-4 shrink-0 text-[#e58d0b]" />
                  <span>{selectedUser.schoolName}</span>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="bs-tactile rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

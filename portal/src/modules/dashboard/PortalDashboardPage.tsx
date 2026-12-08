import { useMemo } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  Clock,
  FolderKanban,
  GraduationCap,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import type { PortalOutletContext } from '@/components/PortalLayout'
import { useAuth } from '@/context/useAuth'
import { getModuleLabelForRole, getModulesForRole } from '@/modules/registry'
import { PORTAL_ROLE_OPTIONS, getPortalRoleMeta } from '@/types'

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function PortalDashboardPage() {
  const { user } = useAuth()
  const { searchQuery, statsOpen, overview, overviewLoading, overviewError } =
    useOutletContext<PortalOutletContext>()

  const roleMeta = user ? getPortalRoleMeta(user.role) : null
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredDistricts = useMemo(() => {
    if (!overview) return []
    if (!normalizedQuery) return overview.districts
    return overview.districts.filter(
      (d) =>
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.shortName.toLowerCase().includes(normalizedQuery),
    )
  }, [overview, normalizedQuery])

  const filteredSchools = useMemo(() => {
    if (!overview) return []
    if (!normalizedQuery) return overview.schools
    return overview.schools.filter(
      (s) =>
        s.name.toLowerCase().includes(normalizedQuery) ||
        s.community.toLowerCase().includes(normalizedQuery) ||
        s.districtShortName.toLowerCase().includes(normalizedQuery),
    )
  }, [overview, normalizedQuery])

  const filteredLogins = useMemo(() => {
    if (!overview) return []
    if (!normalizedQuery) return overview.recentLogins
    return overview.recentLogins.filter(
      (l) =>
        l.userName.toLowerCase().includes(normalizedQuery) ||
        (l.districtShortName ?? '').toLowerCase().includes(normalizedQuery) ||
        getPortalRoleMeta(l.role).label.toLowerCase().includes(normalizedQuery),
    )
  }, [overview, normalizedQuery])

  if (!user || !roleMeta) return null

  const isTeacher = user.role === 'teacher'
  const isRegion = user.role === 'regional_director'
  const isDistrict =
    user.role === 'district_director' ||
    user.role === 'siso' ||
    user.role === 'stem_coordinator'

  const scopeBadgeText =
    overview?.assignedSchool?.name ??
    overview?.assignedDistrict?.name ??
    user.schoolName ??
    user.districtName ??
    'Western Region (All 7 Districts)'

  const roleModules = getModulesForRole(user.role).filter((m) => m.key !== 'dashboard')

  return (
    <div className="bs-page-enter space-y-6">
      <PageHeaderBreadcrumb
        moduleLabel="Portal"
        pageLabel="Dashboard"
        infoTitle={`${roleMeta.label} Workspace`}
        infoSummary={roleMeta.description}
        capabilities={[
          isRegion
            ? 'Regional scope: view all 7 coastal districts and 14+ partner schools'
            : isDistrict
              ? `District scope: filtered strictly to ${overview?.assignedDistrict?.name ?? user.districtName ?? 'your assigned district'}`
              : `School scope: filtered strictly to ${overview?.assignedSchool?.name ?? user.schoolName ?? 'your assigned school'}`,
          isTeacher
            ? 'Personal sign-in summary, school assignment, and upcoming Courses & STEM Evidence tools'
            : 'Read-only directory of educators and schools inside your authorized boundary',
        ]}
        trailing={
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-bold ${roleMeta.badgeClass}`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: roleMeta.dotColor }}
              />
              {roleMeta.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-[#f8fafc] px-3 py-1 text-[12.5px] font-semibold text-[#334155]">
              <MapPin className="h-3.5 w-3.5 text-[#28458b]" />
              <span>{scopeBadgeText}</span>
            </span>
          </div>
        }
      />

      {overviewError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] font-medium text-[#b91c1c]"
        >
          {overviewError}
        </div>
      )}

      {/* Welcome & Role Context Banner */}
      <section className="rounded-[22px] border border-[#e6eaf0] bg-gradient-to-br from-[#17243a] via-[#203a78] to-[#28458b] p-6 text-white shadow-[0_20px_50px_-24px_rgba(23,36,58,0.45)] sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-heading text-[11.5px] font-extrabold tracking-[0.14em] text-[#f9a21a] uppercase">
              BrightStart · Western Region
            </p>
            <h1 className="mt-1.5 font-heading text-[24px] leading-tight font-extrabold tracking-[-0.02em] sm:text-[28px]">
              Welcome back, {user.name}
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-white/85">
              {roleMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isTeacher && (
              <Link
                to="/directory"
                className="bs-tactile inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-heading text-[14px] font-bold text-[#17243a] shadow-sm hover:bg-[#f8fafc]"
              >
                <Users className="h-4 w-4 text-[#0e6b40]" />
                <span>View Educators &amp; Schools</span>
              </Link>
            )}
            <Link
              to="/profile"
              className="bs-tactile inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 font-heading text-[14px] font-semibold text-white hover:bg-white/20"
            >
              <span>Account Settings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Collapsible Role-Scoped KPI Strip */}
      <CollapsibleStatsPanel open={statsOpen}>
        {overviewLoading && !overview ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="relative h-28 overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white p-5"
              >
                <div className="relative h-4 w-24 overflow-hidden rounded-full bg-[#e5e7eb]">
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
                <div className="relative mt-4 h-7 w-16 overflow-hidden rounded-full bg-[#e5e7eb]">
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#64748b]">
                  {isRegion ? 'Coastal Districts' : 'Assigned District'}
                </span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eff4fb] text-[#28458b]">
                  <MapPin className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-heading text-[26px] font-extrabold tracking-tight text-[#17243a]">
                {isRegion
                  ? (overview?.stats.districtsCount ?? 7)
                  : (overview?.assignedDistrict?.shortName ?? user.districtShortName ?? '—')}
              </p>
              <p className="mt-1 truncate text-[12.5px] text-[#64748b]">
                {isRegion
                  ? 'Western Region assemblies'
                  : (overview?.assignedDistrict?.name ?? user.districtName ?? 'District scope')}
              </p>
            </div>

            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#64748b]">
                  {isTeacher || user.role === 'headteacher' ? 'Assigned School' : 'Partner Schools'}
                </span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#ecfdf3] text-[#0e6b40]">
                  <Building2 className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-heading text-[26px] font-extrabold tracking-tight text-[#17243a]">
                {overview?.stats.schoolsCount ?? 0}
              </p>
              <p className="mt-1 truncate text-[12.5px] text-[#64748b]">
                {overview?.assignedSchool?.name ??
                  (isDistrict ? 'Schools in your district' : 'Across Western Region')}
              </p>
            </div>

            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#64748b]">
                  {isTeacher ? 'Training Role' : 'Educators in Scope'}
                </span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#fef6e7] text-[#e58d0b]">
                  {isTeacher ? (
                    <GraduationCap className="h-4.5 w-4.5" />
                  ) : (
                    <Users className="h-4.5 w-4.5" />
                  )}
                </span>
              </div>
              <p className="mt-3 font-heading text-[26px] font-extrabold tracking-tight text-[#17243a]">
                {isTeacher ? roleMeta.shortLabel : (overview?.stats.educatorsCount ?? 0)}
              </p>
              <p className="mt-1 text-[12.5px] text-[#64748b]">
                {isTeacher
                  ? 'STEM CPD & classroom delivery'
                  : `${overview?.stats.activeEducatorsCount ?? 0} active accounts`}
              </p>
            </div>

            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#64748b]">
                  {isTeacher ? 'Your Sign-ins (30d)' : 'Scope Sign-ins (30d)'}
                </span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0f9ff] text-[#0369a1]">
                  <Activity className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-heading text-[26px] font-extrabold tracking-tight text-[#17243a]">
                {overview?.stats.loginsLast30Days ?? 0}
              </p>
              <p className="mt-1 text-[12.5px] text-[#64748b]">
                {isTeacher ? 'Personal portal activity' : 'Recorded across authorized scope'}
              </p>
            </div>
          </div>
        )}
      </CollapsibleStatsPanel>

      {/* Main Content Grid: Geographic Scope + Activity/Role Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 columns: Districts (RD) or Schools (DD/SISO/STEM/HT/Teacher) */}
        <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)] lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[18px] font-bold text-[#17243a]">
                {isRegion
                  ? 'Western Region Districts'
                  : isDistrict
                    ? 'Partner Schools in Your District'
                    : 'Your Assigned Partner School'}
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#64748b]">
                {isRegion
                  ? 'All seven participating coastal municipal and district assemblies.'
                  : isDistrict
                    ? 'Schools supervised within your district boundary.'
                    : 'School assignment synced from the BrightStart directory.'}
              </p>
            </div>

            {!isTeacher && (
              <Link
                to="/directory"
                className="bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#dce3ee] px-3.5 py-1.5 text-[13px] font-semibold text-[#28458b] hover:border-[#28458b] hover:bg-[#eff4fb]"
              >
                <span>Open Directory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {isRegion ? (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredDistricts.length === 0 ? (
                <p className="col-span-full rounded-xl bg-[#f8fafc] px-4 py-6 text-center text-[14px] text-[#64748b]">
                  No districts match &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                filteredDistricts.map((district) => (
                  <div
                    key={district.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#edf1f7] bg-[#fafbfd] p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: district.accentColor }}
                        />
                        <p className="truncate font-heading text-[15px] font-bold text-[#17243a]">
                          {district.shortName}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[12.5px] text-[#64748b]">
                        {district.name}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-heading text-[14px] font-bold text-[#17243a]">
                        {district.schoolCount} {district.schoolCount === 1 ? 'school' : 'schools'}
                      </p>
                      {district.educatorCount !== null && (
                        <p className="text-[12px] text-[#64748b]">
                          {district.educatorCount}{' '}
                          {district.educatorCount === 1 ? 'educator' : 'educators'}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredSchools.length === 0 ? (
                <p className="rounded-xl bg-[#f8fafc] px-4 py-6 text-center text-[14px] text-[#64748b]">
                  {searchQuery
                    ? `No schools match "${searchQuery}".`
                    : 'No partner school assigned to your account yet.'}
                </p>
              ) : (
                filteredSchools.map((school) => (
                  <div
                    key={school.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#edf1f7] bg-[#fafbfd] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-[#e8edf8] sm:w-32">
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
                          <Building2 className="h-7 w-7 opacity-60" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold text-white"
                          style={{ backgroundColor: school.districtAccentColor }}
                        >
                          {school.districtShortName}
                        </span>
                        <span className="text-[12.5px] font-medium text-[#64748b]">
                          {school.community}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-heading text-[16px] font-bold text-[#17243a]">
                        {school.name}
                      </h3>
                      {school.educatorCount !== null && (
                        <p className="mt-1 text-[13px] font-medium text-[#475569]">
                          {school.educatorCount}{' '}
                          {school.educatorCount === 1 ? 'educator account' : 'educator accounts'} in
                          school
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* Right 5 columns: Role Distribution (non-teacher) + Recent Activity */}
        <div className="space-y-6 lg:col-span-5">
          {overview?.roleBreakdown && (
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-[17px] font-bold text-[#17243a]">
                  Role Breakdown in Scope
                </h2>
                <ShieldCheck className="h-4.5 w-4.5 text-[#28458b]" />
              </div>
              <div className="mt-4 space-y-2.5">
                {PORTAL_ROLE_OPTIONS.map((opt) => {
                  const count = overview.roleBreakdown?.[opt.value] ?? 0
                  if (!isRegion && opt.value === 'regional_director') return null
                  if (!isRegion && !isDistrict && opt.scope === 'district') return null
                  return (
                    <div
                      key={opt.value}
                      className="flex items-center justify-between rounded-xl bg-[#f8fafc] px-3.5 py-2.5"
                    >
                      <span className="flex items-center gap-2.5 text-[13.5px] font-semibold text-[#334155]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: opt.dotColor }}
                        />
                        {opt.label}
                      </span>
                      <span className="font-heading text-[14px] font-extrabold text-[#17243a]">
                        {count}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[17px] font-bold text-[#17243a]">
                {isTeacher ? 'Your Recent Sign-ins' : 'Recent Sign-in Activity'}
              </h2>
              <Clock className="h-4.5 w-4.5 text-[#0369a1]" />
            </div>

            <div className="mt-4 space-y-2.5">
              {filteredLogins.length === 0 ? (
                <p className="rounded-xl bg-[#f8fafc] px-4 py-5 text-center text-[13.5px] text-[#64748b]">
                  No recent sign-in activity recorded yet.
                </p>
              ) : (
                filteredLogins.map((entry) => {
                  const entryRole = getPortalRoleMeta(entry.role)
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#f1f5f9] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-bold text-[#17243a]">
                          {entry.userName}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-[#64748b]">
                          {entryRole.shortLabel}
                          {entry.districtShortName ? ` · ${entry.districtShortName}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] font-semibold text-[#64748b]">
                        {formatRelativeTime(entry.loggedInAt)}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Role-Specific Modules Roadmap Strip */}
      <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[18px] font-bold text-[#17243a]">
              Available &amp; Upcoming Tools for {roleMeta.label}s
            </h2>
            <p className="mt-0.5 text-[13.5px] text-[#64748b]">
              Modules enabled for your role inside the BrightStart LMS &amp; M&amp;E Portal.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {roleModules.map((mod) => {
            const label = getModuleLabelForRole(mod, user.role)
            const isSoon = mod.status === 'coming_soon'
            const Icon =
              mod.key === 'courses'
                ? BookOpen
                : mod.key === 'assessments'
                  ? ClipboardCheck
                  : mod.key === 'evidence'
                    ? FolderKanban
                    : mod.key === 'messages'
                      ? MessageSquare
                      : Users

            const cardBody = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${mod.activeBgClass}`}
                  >
                    <Icon className={`h-5 w-5 ${mod.iconColorClass}`} />
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] uppercase ${
                      isSoon
                        ? 'border-[#e6e9ef] bg-[#f8fafc] text-[#64748b]'
                        : 'border-[#ccebd9] bg-[#ecfdf3] text-[#0e6b40]'
                    }`}
                  >
                    {isSoon ? 'Soon' : 'Active'}
                  </span>
                </div>
                <h3 className="mt-3.5 font-heading text-[15.5px] font-bold text-[#17243a]">
                  {label}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#64748b]">{mod.summary}</p>
              </>
            )

            if (isSoon) {
              return (
                <div
                  key={mod.key}
                  className="rounded-2xl border border-[#edf1f7] bg-[#fafbfd] p-4 opacity-90"
                >
                  {cardBody}
                </div>
              )
            }

            return (
              <Link
                key={mod.key}
                to={mod.path}
                className="bs-tactile block rounded-2xl border border-[#dce3ee] bg-white p-4 hover:border-[#28458b] hover:shadow-[0_12px_28px_-14px_rgba(40,69,139,0.28)]"
              >
                {cardBody}
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogIn,
  MapPin,
  RefreshCw,
  ScrollText,
  ShieldCheck,
} from 'lucide-react'
import { SelectDropdown } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import {
  AUDIT_SCHEMA_META,
  downloadCsv,
  formatAuditAction,
  formatAuditTimestamp,
  formatMetadataEntries,
  formatTargetLabel,
  type AuditEntitySchema,
  type AuditLoginsResponse,
  type AuditLogsResponse,
  type AuditRange,
} from '@/modules/audit/auditTypes'
import { DIRECTORY_ROLE_OPTIONS, getRoleMeta } from '@/modules/directory/directoryTypes'

const PAGE_SIZE = 20

const RANGE_OPTIONS: { key: AuditRange; label: string }[] = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
  { key: 'all', label: 'All Time' },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SY'
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

export function AuditLogsPage() {
  const { searchQuery, filters, statsOpen, registerDirectoryAction } =
    useOutletContext<AdminOutletContext>()

  const [tab, setTab] = useState<'activity' | 'logins'>('activity')

  // Activity tab state
  const [schemaFilter, setSchemaFilter] = useState<'all' | AuditEntitySchema>('all')
  const [logsPage, setLogsPage] = useState(1)
  const [logsData, setLogsData] = useState<AuditLogsResponse | null>(null)
  const [logsLoading, setLogsLoading] = useState(true)
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)

  // Login history tab state
  const [range, setRange] = useState<AuditRange>('30d')
  const [roleFilter, setRoleFilter] = useState('all')
  const [loginsPage, setLoginsPage] = useState(1)
  const [loginsData, setLoginsData] = useState<AuditLoginsResponse | null>(null)
  const [loginsLoading, setLoginsLoading] = useState(true)

  const [refreshTick, setRefreshTick] = useState(0)
  const [fetchError, setFetchError] = useState('')

  const sortOrder: 'newest' | 'oldest' = filters.sortBy === 'oldest' ? 'oldest' : 'newest'

  // Map global topbar date/year filters into exact API bounds
  const dateBounds = useMemo(() => {
    if (filters.date) {
      if (filters.dateMode === 'on') {
        return { from: filters.date, to: filters.date, before: undefined, after: undefined }
      }
      if (filters.dateMode === 'before') {
        return { from: undefined, to: undefined, before: filters.date, after: undefined }
      }
      return { from: undefined, to: undefined, before: undefined, after: filters.date }
    }
    if (filters.year !== 'all') {
      return {
        from: `${filters.year}-01-01`,
        to: `${filters.year}-12-31`,
        before: undefined,
        after: undefined,
      }
    }
    return { from: undefined, to: undefined, before: undefined, after: undefined }
  }, [filters.date, filters.dateMode, filters.year])

  useEffect(() => {
    let cancelled = false
    api
      .getAuditLogs({
        schema: schemaFilter,
        search: searchQuery,
        from: dateBounds.from,
        to: dateBounds.to,
        before: dateBounds.before,
        after: dateBounds.after,
        sort: sortOrder,
        page: logsPage,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        if (cancelled) return
        setLogsData(res)
        setFetchError('')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setFetchError(err instanceof Error ? err.message : 'Unable to load audit logs.')
      })
      .finally(() => {
        if (!cancelled) setLogsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    schemaFilter,
    searchQuery,
    dateBounds.from,
    dateBounds.to,
    dateBounds.before,
    dateBounds.after,
    sortOrder,
    logsPage,
    refreshTick,
  ])

  useEffect(() => {
    let cancelled = false
    api
      .getAuditLogins({
        range,
        role: roleFilter,
        search: searchQuery,
        from: dateBounds.from,
        to: dateBounds.to,
        before: dateBounds.before,
        after: dateBounds.after,
        sort: sortOrder,
        page: loginsPage,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        if (cancelled) return
        setLoginsData(res)
        setFetchError('')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setFetchError(err instanceof Error ? err.message : 'Unable to load login history.')
      })
      .finally(() => {
        if (!cancelled) setLoginsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [
    range,
    roleFilter,
    searchQuery,
    dateBounds.from,
    dateBounds.to,
    dateBounds.before,
    dateBounds.after,
    sortOrder,
    loginsPage,
    refreshTick,
  ])

  const handleExportCsv = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 10)
    if (tab === 'activity') {
      const items = logsData?.items ?? []
      downloadCsv(
        `brightstart-activity-log-${stamp}.csv`,
        ['Date & Time', 'Done By', 'Email', 'What Changed', 'Section', 'Area', 'Summary'],
        items.map((item) => {
          const detailText = formatMetadataEntries(item.metadata)
            .map((e) => `${e.label}: ${e.value}`)
            .join('; ')
          return [
            item.createdAt,
            item.actorName,
            item.actorEmail ?? '',
            formatAuditAction(item.action).label,
            AUDIT_SCHEMA_META[item.entitySchema].label,
            formatTargetLabel(item.entityTable),
            detailText,
          ]
        }),
      )
      return
    }

    const items = loginsData?.items ?? []
    downloadCsv(
      `brightstart-sign-in-history-${stamp}.csv`,
      ['Signed In At', 'Person', 'Email', 'Role', 'District / Area'],
      items.map((item) => [
        item.loggedInAt,
        item.userName,
        item.userEmail,
        getRoleMeta(item.role).label,
        item.districtName ?? 'Western Region',
      ]),
    )
  }, [tab, logsData, loginsData])

  useEffect(() => {
    registerDirectoryAction(handleExportCsv)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, handleExportCsv])

  const schemaFilterOptions = useMemo(
    () => [
      { value: 'all', label: `All Sections (${logsData?.totalAll ?? 0})` },
      ...(['gallery', 'directory', 'identity', 'lms'] as const).map((key) => ({
        value: key,
        label: AUDIT_SCHEMA_META[key].label,
        hint: String(logsData?.schemaCounts?.[key] ?? 0),
        dotColor: AUDIT_SCHEMA_META[key].dotColor,
      })),
    ],
    [logsData],
  )

  const roleFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All Roles' },
      ...DIRECTORY_ROLE_OPTIONS.map((r) => ({
        value: r.value,
        label: r.label,
        dotColor: r.dotColor,
      })),
    ],
    [],
  )

  const logsTotalPages = Math.max(1, Math.ceil((logsData?.total ?? 0) / PAGE_SIZE))
  const loginsTotalPages = Math.max(1, Math.ceil((loginsData?.total ?? 0) / PAGE_SIZE))

  const trendMax = useMemo(() => {
    const pts = loginsData?.dailyTrend ?? []
    return Math.max(1, ...pts.map((p) => p.count))
  }, [loginsData])

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Activity"
        pageLabel="Audit Logs"
        infoTitle="Activity & Sign-In History"
        infoSummary="See a clear timeline of changes made across the Gallery, Directory, and user accounts, along with who signed in and when."
        capabilities={[
          'Check when photos, stories, schools, partners, or accounts were added, updated, or removed',
          'See who signed in, their role, and which district they belong to',
          'Download the current list as a spreadsheet for STCCI and partner reports',
        ]}
        trailing={
          <button
            type="button"
            onClick={() => {
              setLogsLoading(true)
              setLoginsLoading(true)
              setRefreshTick((t) => t + 1)
            }}
            className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#dce3ee] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${logsLoading || loginsLoading ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>
        }
      />

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Total Changes Recorded
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {logsData?.totalAll ?? 0}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">
              {logsData?.totalLast24h ?? 0} in the last 24 hours
            </p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Sign-Ins ({RANGE_OPTIONS.find((r) => r.key === range)?.label})
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0369a1]">
              {loginsData?.total ?? 0}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">
              {loginsData?.loginsLast24h ?? 0} in the last 24 hours
            </p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              People Signed In
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {loginsData?.uniqueUsers ?? 0}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Different users during this period</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {fetchError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] font-medium text-[#b91c1c]"
        >
          {fetchError}
        </div>
      )}

      {/* Tab Switcher + Contextual Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#e6eaf0] bg-[#f8fafc] p-1">
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`bs-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-semibold ${
              tab === 'activity'
                ? 'bg-white text-[#17243a] shadow-xs ring-1 ring-[#e2e8f0]'
                : 'text-[#64748b] hover:text-[#17243a]'
            }`}
          >
            <ScrollText className="h-4 w-4 text-[#0369a1]" />
            <span>Recent Changes</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                tab === 'activity'
                  ? 'bg-[#f0f9ff] text-[#0369a1]'
                  : 'bg-[#e9eef5] text-[#64748b]'
              }`}
            >
              {logsData?.total ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab('logins')}
            className={`bs-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-semibold ${
              tab === 'logins'
                ? 'bg-white text-[#17243a] shadow-xs ring-1 ring-[#e2e8f0]'
                : 'text-[#64748b] hover:text-[#17243a]'
            }`}
          >
            <LogIn className="h-4 w-4 text-[#28458b]" />
            <span>Sign-In History</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                tab === 'logins'
                  ? 'bg-[#eff4fb] text-[#28458b]'
                  : 'bg-[#e9eef5] text-[#64748b]'
              }`}
            >
              {loginsData?.total ?? 0}
            </span>
          </button>
        </div>

        {tab === 'activity' ? (
          <div className="w-[220px]">
            <SelectDropdown
              ariaLabel="Filter audit logs by module"
              value={schemaFilter}
              onChange={(val) => {
                setSchemaFilter(val as 'all' | AuditEntitySchema)
                setLogsPage(1)
              }}
              options={schemaFilterOptions}
              size="md"
              pill
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1 rounded-full border border-[#e6eaf0] bg-[#f8fafc] p-1">
              {RANGE_OPTIONS.map((opt) => {
                const active = range === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setRange(opt.key)
                      setLoginsPage(1)
                    }}
                    className={`bs-tactile rounded-full px-3 py-1 text-[12.5px] font-semibold ${
                      active
                        ? 'bg-[#28458b] text-white shadow-xs'
                        : 'text-[#64748b] hover:text-[#17243a]'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            <div className="w-[200px]">
              <SelectDropdown
                ariaLabel="Filter logins by role"
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val)
                  setLoginsPage(1)
                }}
                options={roleFilterOptions}
                size="md"
                pill
              />
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: Activity Audit Logs */}
      {tab === 'activity' && (
        <>
          {logsLoading && !logsData ? (
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="relative h-12 w-full overflow-hidden rounded-xl bg-[#edece8]"
                >
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
              ))}
            </div>
          ) : (logsData?.items.length ?? 0) === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f9ff] text-[#0369a1]">
                <Activity className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
                No changes recorded yet
              </h3>
              <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
                Updates made across Gallery, Directory, and user accounts will appear here
                automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#f1f3f6] bg-[#fafbfd] text-[11.5px] font-extrabold tracking-[0.08em] text-[#64748b] uppercase">
                      <th className="px-5 py-3.5">When</th>
                      <th className="px-4 py-3.5">Done By</th>
                      <th className="px-4 py-3.5">What Changed</th>
                      <th className="px-4 py-3.5">Section</th>
                      <th className="px-5 py-3.5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f3f6] text-[13.5px]">
                    {logsData!.items.map((item) => {
                      const ts = formatAuditTimestamp(item.createdAt)
                      const actionStyle = formatAuditAction(item.action)
                      const schemaMeta = AUDIT_SCHEMA_META[item.entitySchema]
                      const roleMeta = item.actorRole ? getRoleMeta(item.actorRole) : null
                      const detailEntries = formatMetadataEntries(item.metadata)
                      const hasDetails = detailEntries.length > 0
                      const isExpanded = expandedRowId === item.id

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors duration-150 hover:bg-[#fafbfd]"
                        >
                          <td className="px-5 py-3.5 align-top whitespace-nowrap">
                            <p className="font-semibold text-[#17243a]">{ts.primary}</p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#64748b]">
                              <Clock className="h-3 w-3 text-[#94a3b8]" />
                              {ts.secondary}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-start gap-2.5">
                              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff4fb] font-heading text-[11.5px] font-extrabold text-[#28458b]">
                                {getInitials(item.actorName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#17243a]">
                                  {item.actorName}
                                </p>
                                <p className="truncate text-[12px] text-[#64748b]">
                                  {item.actorEmail ?? roleMeta?.label ?? 'System'}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[12.5px] font-bold ${actionStyle.toneClass}`}
                            >
                              {actionStyle.label}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${schemaMeta.badgeClass}`}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: schemaMeta.dotColor }}
                              />
                              {schemaMeta.label}
                            </span>
                            <p className="mt-1 text-[12.5px] font-medium text-[#64748b]">
                              {formatTargetLabel(item.entityTable)}
                            </p>
                          </td>

                          <td className="px-5 py-3.5 align-top text-right">
                            {hasDetails ? (
                              <div className="inline-flex flex-col items-end">
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpandedRowId((prev) => (prev === item.id ? null : item.id))
                                  }
                                  className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1 text-[12px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b]"
                                >
                                  <span>{isExpanded ? 'Hide' : 'View details'}</span>
                                  <ChevronDown
                                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>

                                {isExpanded && (
                                  <dl className="mt-2 min-w-[210px] max-w-[300px] space-y-1.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 text-left text-[12.5px]">
                                    {detailEntries.map((entry) => (
                                      <div
                                        key={entry.label}
                                        className="flex items-baseline justify-between gap-3"
                                      >
                                        <dt className="font-medium text-[#64748b]">
                                          {entry.label}
                                        </dt>
                                        <dd className="text-right font-semibold text-[#17243a]">
                                          {entry.value}
                                        </dd>
                                      </div>
                                    ))}
                                  </dl>
                                )}
                              </div>
                            ) : (
                              <span className="text-[12px] text-[#94a3b8]">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between border-t border-[#f1f3f6] px-5 py-3.5 text-[13px] text-[#64748b]">
                <span>
                  Page <strong className="text-[#17243a]">{logsPage}</strong> of{' '}
                  <strong className="text-[#17243a]">{logsTotalPages}</strong> ·{' '}
                  {logsData!.total} total entries
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={logsPage <= 1}
                    onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                    className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={logsPage >= logsTotalPages}
                    onClick={() => setLogsPage((p) => Math.min(logsTotalPages, p + 1))}
                    className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: Login History + Daily Trend */}
      {tab === 'logins' && (
        <div className="space-y-4">
          {/* Compact Daily Login Trend Card */}
          {(loginsData?.dailyTrend.length ?? 0) > 0 && (
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11.5px] font-extrabold tracking-[0.09em] text-[#0369a1] uppercase">
                    Daily Sign-In Activity
                  </p>
                  <h3 className="mt-0.5 font-heading text-[16px] font-bold text-[#17243a]">
                    Logins across selected period
                  </h3>
                </div>
                <span className="text-[12.5px] font-semibold text-[#64748b]">
                  {loginsData!.dailyTrend.length}{' '}
                  {loginsData!.dailyTrend.length === 1 ? 'active day' : 'active days'}
                </span>
              </div>

              <div className="mt-4 flex h-28 items-end gap-2 overflow-x-auto pt-2 pb-1">
                {loginsData!.dailyTrend.map((pt) => {
                  const pct = Math.max(12, Math.round((pt.count / trendMax) * 100))
                  return (
                    <div
                      key={pt.day}
                      title={`${pt.day}: ${pt.count} ${pt.count === 1 ? 'login' : 'logins'}`}
                      className="flex min-w-[36px] flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[11px] font-bold text-[#28458b]">{pt.count}</span>
                      <div className="flex h-16 w-full max-w-[34px] items-end rounded-lg bg-[#f1f5fb] p-0.5">
                        <div
                          className="w-full rounded-md bg-[#28458b] transition-[height] duration-200"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10.5px] font-medium text-[#64748b]">
                        {pt.day.slice(5)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {loginsLoading && !loginsData ? (
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="relative h-12 w-full overflow-hidden rounded-xl bg-[#edece8]"
                >
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
              ))}
            </div>
          ) : (loginsData?.items.length ?? 0) === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
                <LogIn className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
                No sign-ins during this period
              </h3>
              <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
                Choose a longer time range or clear your filters to see earlier sign-ins.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#f1f3f6] bg-[#fafbfd] text-[11.5px] font-extrabold tracking-[0.08em] text-[#64748b] uppercase">
                      <th className="px-5 py-3.5">Signed In</th>
                      <th className="px-4 py-3.5">Person</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-5 py-3.5">District / Area</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f3f6] text-[13.5px]">
                    {loginsData!.items.map((ev) => {
                      const ts = formatAuditTimestamp(ev.loggedInAt)
                      const roleMeta = getRoleMeta(ev.role)
                      return (
                        <tr
                          key={ev.id}
                          className="transition-colors duration-150 hover:bg-[#fafbfd]"
                        >
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <p className="font-semibold text-[#17243a]">{ts.primary}</p>
                            <p className="mt-0.5 text-[12px] text-[#64748b]">{ts.secondary}</p>
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff4fb] font-heading text-[11.5px] font-extrabold text-[#28458b]">
                                {getInitials(ev.userName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#17243a]">
                                  {ev.userName}
                                </p>
                                <p className="truncate text-[12px] text-[#64748b]">
                                  {ev.userEmail}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold ${roleMeta.badgeClass}`}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: roleMeta.dotColor }}
                              />
                              {roleMeta.label}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            {ev.districtName ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f8fafc] px-2.5 py-1 text-[12.5px] font-semibold text-[#334155] ring-1 ring-[#e2e8f0]">
                                <MapPin className="h-3.5 w-3.5 text-[#28458b]" />
                                {ev.districtName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#64748b]">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0e6b40]" />
                                Western Region
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-[#f1f3f6] px-5 py-3.5 text-[13px] text-[#64748b]">
                <span>
                  Page <strong className="text-[#17243a]">{loginsPage}</strong> of{' '}
                  <strong className="text-[#17243a]">{loginsTotalPages}</strong> ·{' '}
                  {loginsData!.total} login events
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loginsPage <= 1}
                    onClick={() => setLoginsPage((p) => Math.max(1, p - 1))}
                    className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={loginsPage >= loginsTotalPages}
                    onClick={() => setLoginsPage((p) => Math.min(loginsTotalPages, p + 1))}
                    className="bs-tactile inline-flex items-center gap-1 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

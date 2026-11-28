import type { DirectoryUserRole } from '@/modules/directory/directoryTypes'

export type AuditEntitySchema = 'identity' | 'directory' | 'gallery' | 'lms'
export type AuditRange = '7d' | '30d' | '90d' | 'all'

export interface AuditLogEntry {
  id: string
  actorId: string | null
  actorRole: DirectoryUserRole | null
  actorName: string
  actorEmail: string | null
  action: string
  entitySchema: AuditEntitySchema
  entityTable: string
  entityId: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface AuditLogsResponse {
  items: AuditLogEntry[]
  total: number
  totalAll: number
  totalLast24h: number
  schemaCounts: Record<AuditEntitySchema, number>
  page: number
  pageSize: number
}

export interface LoginEventEntry {
  id: string
  userId: string
  userName: string
  userEmail: string
  role: DirectoryUserRole
  districtId: string | null
  districtName: string | null
  ipAddress: string | null
  loggedInAt: string
}

export interface LoginTrendPoint {
  day: string
  count: number
}

export interface AuditLoginsResponse {
  items: LoginEventEntry[]
  total: number
  uniqueUsers: number
  loginsLast24h: number
  dailyTrend: LoginTrendPoint[]
  page: number
  pageSize: number
}

export const AUDIT_SCHEMA_META: Record<
  AuditEntitySchema,
  { label: string; dotColor: string; badgeClass: string }
> = {
  gallery: {
    label: 'Gallery',
    dotColor: '#0e6b40',
    badgeClass: 'bg-[#ecfdf3] text-[#0e6b40] border-[#ccebd9]',
  },
  directory: {
    label: 'Directory',
    dotColor: '#28458b',
    badgeClass: 'bg-[#eff4fb] text-[#28458b] border-[#d3e1f7]',
  },
  identity: {
    label: 'Identity',
    dotColor: '#0369a1',
    badgeClass: 'bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]',
  },
  lms: {
    label: 'LMS',
    dotColor: '#e58d0b',
    badgeClass: 'bg-[#fef6e7] text-[#b45309] border-[#fde2b8]',
  },
}

export function formatAuditAction(action: string): {
  label: string
  toneClass: string
} {
  const parts = action.split('.')
  const verb = parts.length > 1 ? parts.slice(1).join(' ') : action
  const prefix = parts.length > 1 ? parts[0] : ''

  const clean = `${prefix ? `${prefix} ` : ''}${verb}`
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim()

  const lower = action.toLowerCase()
  if (lower.includes('delete') || lower.includes('remove')) {
    return {
      label: clean,
      toneClass: 'bg-[#fef2f2] text-[#cc2222] border-[#fecaca]',
    }
  }
  if (lower.includes('create') || lower.includes('upload') || lower.includes('add')) {
    return {
      label: clean,
      toneClass: 'bg-[#ecfdf3] text-[#0e6b40] border-[#ccebd9]',
    }
  }
  return {
    label: clean,
    toneClass: 'bg-[#eff4fb] text-[#28458b] border-[#d3e1f7]',
  }
}

export function formatAuditTimestamp(iso: string): { primary: string; secondary: string } {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) {
    return { primary: iso, secondary: '' }
  }
  const now = Date.now()
  const diffSec = Math.floor((now - d.getTime()) / 1000)
  let relative = ''
  if (diffSec < 60) relative = 'Just now'
  else if (diffSec < 3600) relative = `${Math.floor(diffSec / 60)}m ago`
  else if (diffSec < 86400) relative = `${Math.floor(diffSec / 3600)}h ago`
  else if (diffSec < 7 * 86400) relative = `${Math.floor(diffSec / 86400)}d ago`
  else {
    relative = d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const exact = d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return { primary: relative, secondary: exact }
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const escape = (val: string) => {
    const safe = val.replace(/"/g, '""')
    return /[",\n\r]/.test(safe) ? `"${safe}"` : safe
  }
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

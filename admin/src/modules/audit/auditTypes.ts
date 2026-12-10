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
    label: 'Accounts',
    dotColor: '#0369a1',
    badgeClass: 'bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]',
  },
  lms: {
    label: 'Learning',
    dotColor: '#e58d0b',
    badgeClass: 'bg-[#fef6e7] text-[#b45309] border-[#fde2b8]',
  },
}

const FRIENDLY_TABLE_LABELS: Record<string, string> = {
  media_assets: 'Photos & Videos',
  impact_stories: 'Impact Stories',
  story_photos: 'Story Photos',
  categories: 'Categories',
  districts: 'Districts',
  schools: 'Partner Schools',
  partners: 'Partners',
  users: 'User Accounts',
  profile_media: 'Profile Photos',
}

export function formatTargetLabel(entityTable: string): string {
  const mapped = FRIENDLY_TABLE_LABELS[entityTable]
  if (mapped) return mapped
  return entityTable
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

const FRIENDLY_ACTION_LABELS: Record<string, string> = {
  'media.uploaded': 'Uploaded photo or video',
  'media.updated': 'Updated photo or video',
  'media.archived': 'Archived photo or video',
  'media.restored': 'Restored photo or video',
  'media.deleted': 'Permanently deleted photo or video',
  'media.visibility_changed': 'Changed photo visibility',
  'story.created': 'Created impact story',
  'story.updated': 'Updated impact story',
  'story.deleted': 'Removed impact story',
  'category.created': 'Added category',
  'category.updated': 'Updated category',
  'category.deleted': 'Removed category',
  'directory.district_created': 'Added district',
  'directory.district_updated': 'Updated district',
  'directory.district_deleted': 'Removed district',
  'directory.school_created': 'Added partner school',
  'directory.school_updated': 'Updated partner school',
  'directory.school_deleted': 'Removed partner school',
  'directory.partner_created': 'Added partner',
  'directory.partner_updated': 'Updated partner',
  'directory.partner_deleted': 'Removed partner',
  'identity.user_created': 'Added user account',
  'identity.user_updated': 'Updated user account',
  'identity.user_archived': 'Archived user account',
  'identity.user_restored': 'Restored user account',
  'identity.user_deleted': 'Permanently deleted user account',
  'identity.profile_updated': 'Updated own profile',
  'identity.password_changed': 'Changed password',
  'identity.password_reset_requested': 'Requested password reset',
  'identity.password_reset_completed': 'Completed password reset',
  'user.avatar_updated': 'Updated profile photo',
  'user.avatar_removed': 'Removed profile photo',
}

export function formatAuditAction(action: string): {
  label: string
  toneClass: string
} {
  const mapped = FRIENDLY_ACTION_LABELS[action]
  const clean =
    mapped ??
    action
      .split('.')
      .slice(-1)[0]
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
  if (lower.includes('archive')) {
    return {
      label: clean,
      toneClass: 'bg-[#fef6e7] text-[#b45309] border-[#fde2b8]',
    }
  }
  if (lower.includes('restore') || lower.includes('create') || lower.includes('upload') || lower.includes('add')) {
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

const FRIENDLY_DETAIL_KEYS: Record<string, string> = {
  name: 'Name',
  fullName: 'Full name',
  title: 'Title',
  email: 'Email',
  role: 'Role',
  roleType: 'Partner type',
  visibility: 'Visibility',
  isActive: 'Status',
  count: 'Items affected',
  slug: 'Short name',
  scope: 'Section',
}

export function formatMetadataEntries(
  metadata: Record<string, unknown> | null,
): { label: string; value: string }[] {
  if (!metadata) return []
  const entries: { label: string; value: string }[] = []

  for (const [key, rawVal] of Object.entries(metadata)) {
    if (rawVal === null || rawVal === undefined || rawVal === '') continue
    if (key.toLowerCase().endsWith('id') && typeof rawVal === 'string' && rawVal.length > 24) {
      continue
    }

    const label =
      FRIENDLY_DETAIL_KEYS[key] ??
      key
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]+/g, ' ')
        .replace(/^\w/, (ch) => ch.toUpperCase())
        .trim()

    let value: string
    if (key === 'isActive' && typeof rawVal === 'boolean') {
      value = rawVal ? 'Active' : 'Inactive'
    } else if (key === 'roleType' && typeof rawVal === 'string') {
      value = rawVal === 'implementing_partner' ? 'Implementing Partner' : 'Sponsor'
    } else if (key === 'visibility' && typeof rawVal === 'string') {
      value = rawVal === 'public' ? 'Public' : 'Private'
    } else if (typeof rawVal === 'boolean') {
      value = rawVal ? 'Yes' : 'No'
    } else if (typeof rawVal === 'string') {
      value = rawVal.replace(/_/g, ' ')
    } else if (typeof rawVal === 'number') {
      value = String(rawVal)
    } else if (Array.isArray(rawVal)) {
      value = `${rawVal.length} ${rawVal.length === 1 ? 'item' : 'items'}`
    } else {
      continue
    }

    entries.push({ label, value })
  }

  return entries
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

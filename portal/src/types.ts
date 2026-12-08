export type PortalUserRole =
  | 'regional_director'
  | 'district_director'
  | 'siso'
  | 'stem_coordinator'
  | 'headteacher'
  | 'teacher'

export type PortalScopeKind = 'region' | 'district' | 'school'

export interface PortalUser {
  id: string
  name: string
  email: string
  role: PortalUserRole
  districtId: string | null
  districtName: string | null
  districtShortName: string | null
  schoolId: string | null
  schoolName: string | null
  schoolCommunity: string | null
  avatarUrl?: string | null
}

export interface PortalRoleMeta {
  value: PortalUserRole
  label: string
  shortLabel: string
  scope: PortalScopeKind
  group: 'Regional & District Oversight' | 'District Supervision' | 'School Educators'
  description: string
  dotColor: string
  badgeClass: string
}

export const PORTAL_ROLE_OPTIONS: PortalRoleMeta[] = [
  {
    value: 'regional_director',
    label: 'Regional Director',
    shortLabel: 'Regional Director',
    scope: 'region',
    group: 'Regional & District Oversight',
    description:
      'Oversee all seven coastal Western Region districts, partner schools, educator engagement, and STEM delivery.',
    dotColor: '#17243a',
    badgeClass: 'bg-[#f1f5f9] text-[#17243a] border-[#cbd5e1]',
  },
  {
    value: 'district_director',
    label: 'District Director',
    shortLabel: 'District Director',
    scope: 'district',
    group: 'Regional & District Oversight',
    description:
      'Monitor partner schools, educator participation, quiz performance, and STEM evidence within your district.',
    dotColor: '#0369a1',
    badgeClass: 'bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]',
  },
  {
    value: 'siso',
    label: 'SISO',
    shortLabel: 'SISO',
    scope: 'district',
    group: 'District Supervision',
    description:
      'Support school improvement across your district, complete STEM courses, and track educator progress.',
    dotColor: '#7e22ce',
    badgeClass: 'bg-[#f5f0ff] text-[#7e22ce] border-[#e4d4ff]',
  },
  {
    value: 'stem_coordinator',
    label: 'STEM Coordinator',
    shortLabel: 'STEM Coordinator',
    scope: 'district',
    group: 'District Supervision',
    description:
      'Coordinate district STEM lesson implementation, review classroom evidence, and complete training modules.',
    dotColor: '#e58d0b',
    badgeClass: 'bg-[#fef6e7] text-[#b45309] border-[#fde2b8]',
  },
  {
    value: 'headteacher',
    label: 'Headteacher',
    shortLabel: 'Headteacher',
    scope: 'school',
    group: 'School Educators',
    description:
      'Lead STEM delivery at your partner school, support teachers, upload evidence, and complete training.',
    dotColor: '#0e6b40',
    badgeClass: 'bg-[#ecfdf3] text-[#0e6b40] border-[#ccebd9]',
  },
  {
    value: 'teacher',
    label: 'Teacher',
    shortLabel: 'Teacher',
    scope: 'school',
    group: 'School Educators',
    description:
      'Access STEM courses and lesson resources, submit assessments, and share classroom evidence.',
    dotColor: '#28458b',
    badgeClass: 'bg-[#eff4fb] text-[#28458b] border-[#d3e1f7]',
  },
]

export function getPortalRoleMeta(role: PortalUserRole): PortalRoleMeta {
  return (
    PORTAL_ROLE_OPTIONS.find((item) => item.value === role) ??
    PORTAL_ROLE_OPTIONS[PORTAL_ROLE_OPTIONS.length - 1]
  )
}

export function getScopeKindForRole(role: PortalUserRole): PortalScopeKind {
  return getPortalRoleMeta(role).scope
}

export interface PortalOverviewDistrict {
  id: string
  slug: string
  name: string
  shortName: string
  accentColor: string
  logoUrl: string | null
  schoolCount: number
  educatorCount: number | null
}

export interface PortalOverviewSchool {
  id: string
  districtId: string
  districtShortName: string
  districtAccentColor: string
  name: string
  community: string
  coverImageUrl: string | null
  educatorCount: number | null
}

export interface PortalOverviewRecentLogin {
  id: string
  userId: string
  userName: string
  role: PortalUserRole
  districtShortName: string | null
  loggedInAt: string
}

export interface PortalOverviewResponse {
  scopeKind: PortalScopeKind
  regionName: string
  assignedDistrict: {
    id: string
    name: string
    shortName: string
    accentColor: string
  } | null
  assignedSchool: {
    id: string
    name: string
    community: string
    coverImageUrl: string | null
  } | null
  stats: {
    districtsCount: number
    schoolsCount: number
    educatorsCount: number | null
    activeEducatorsCount: number | null
    loginsLast30Days: number
  }
  roleBreakdown: Record<PortalUserRole, number> | null
  districts: PortalOverviewDistrict[]
  schools: PortalOverviewSchool[]
  recentLogins: PortalOverviewRecentLogin[]
}

export interface PortalDirectoryDistrict {
  id: string
  slug: string
  name: string
  shortName: string
  accentColor: string
  logoUrl: string | null
  schoolCount: number
  userCount: number
}

export interface PortalDirectorySchool {
  id: string
  districtId: string
  districtName: string
  districtShortName: string
  districtAccentColor: string
  slug: string
  name: string
  community: string
  coverImageUrl: string | null
  userCount: number
}

export interface PortalDirectoryUser {
  id: string
  fullName: string
  email: string
  phone: string | null
  role: PortalUserRole
  isActive: boolean
  districtId: string | null
  districtName: string | null
  districtShortName: string | null
  schoolId: string | null
  schoolName: string | null
  createdAt: string
}

export interface PortalDirectoryResponse {
  scopeKind: PortalScopeKind
  districts: PortalDirectoryDistrict[]
  schools: PortalDirectorySchool[]
  users: PortalDirectoryUser[]
}

export interface PortalProfileRecord {
  id: string
  name: string
  email: string
  phone: string | null
  role: PortalUserRole
  isActive: boolean
  districtId: string | null
  districtName: string | null
  districtShortName: string | null
  schoolId: string | null
  schoolName: string | null
  schoolCommunity: string | null
  avatarUrl: string | null
  authProvider: 'workos' | 'dev_bypass'
  createdAt: string
  updatedAt: string
  stats: {
    totalLogins: number
    actionsRecorded: number
  }
  recentLogins: {
    id: string
    ipAddress: string | null
    loggedInAt: string
  }[]
}

export type PortalSortBy = 'newest' | 'oldest' | 'title'
export type PortalStatusFilter = 'all' | 'active' | 'inactive'

export interface PortalFilterState {
  status: PortalStatusFilter
  sortBy: PortalSortBy
}

export const DEFAULT_PORTAL_FILTERS: PortalFilterState = {
  status: 'all',
  sortBy: 'title',
}

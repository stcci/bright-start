export type DirectoryUserRole =
  | 'super_admin'
  | 'content_admin'
  | 'program_admin'
  | 'regional_director'
  | 'district_director'
  | 'siso'
  | 'stem_coordinator'
  | 'headteacher'
  | 'teacher'

export type DirectoryPartnerRoleType = 'sponsor' | 'implementing_partner'

export interface DirectoryDistrict {
  id: string
  slug: string
  name: string
  shortName: string
  accentColor: string
  logoKey: string | null
  logoUrl: string | null
  sortOrder: number
  schoolCount: number
  userCount: number
  createdAt: string
}

export interface DirectorySchool {
  id: string
  districtId: string
  districtName: string
  districtShortName: string
  districtAccentColor: string
  slug: string
  name: string
  community: string
  coverImageKey: string | null
  coverImageUrl: string | null
  sortOrder: number
  userCount: number
  createdAt: string
}

export interface DirectoryPartner {
  id: string
  slug: string
  name: string
  shortName: string
  roleType: DirectoryPartnerRoleType
  tagline: string | null
  logoKey: string | null
  logoUrl: string | null
  photoKey: string | null
  photoUrl: string | null
  websiteUrl: string | null
  accentColor: string
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface DirectoryUser {
  id: string
  email: string
  fullName: string
  phone: string | null
  role: DirectoryUserRole
  isActive: boolean
  districtId: string | null
  districtName: string | null
  schoolId: string | null
  schoolName: string | null
  createdAt: string
  updatedAt: string
}

export interface DirectorySnapshot {
  districts: DirectoryDistrict[]
  schools: DirectorySchool[]
  partners: DirectoryPartner[]
  users: DirectoryUser[]
}

export type RoleScopeKind = 'regional' | 'district' | 'school'

export interface RoleMeta {
  value: DirectoryUserRole
  label: string
  scope: RoleScopeKind
  group: 'Admin Console' | 'Regional & District' | 'School Educators'
  dotColor: string
  badgeClass: string
}

export const DIRECTORY_ROLE_OPTIONS: RoleMeta[] = [
  {
    value: 'super_admin',
    label: 'Super Admin',
    scope: 'regional',
    group: 'Admin Console',
    dotColor: '#28458b',
    badgeClass: 'bg-[#eff4fb] text-[#28458b] border-[#d3e1f7]',
  },
  {
    value: 'content_admin',
    label: 'Content Admin',
    scope: 'regional',
    group: 'Admin Console',
    dotColor: '#0e6b40',
    badgeClass: 'bg-[#ecfdf3] text-[#0e6b40] border-[#ccebd9]',
  },
  {
    value: 'program_admin',
    label: 'Program Admin',
    scope: 'district',
    group: 'Admin Console',
    dotColor: '#1d4ed8',
    badgeClass: 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]',
  },
  {
    value: 'regional_director',
    label: 'Regional Director',
    scope: 'regional',
    group: 'Regional & District',
    dotColor: '#17243a',
    badgeClass: 'bg-[#f1f5f9] text-[#17243a] border-[#cbd5e1]',
  },
  {
    value: 'district_director',
    label: 'District Director',
    scope: 'district',
    group: 'Regional & District',
    dotColor: '#0369a1',
    badgeClass: 'bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]',
  },
  {
    value: 'siso',
    label: 'SISO',
    scope: 'district',
    group: 'Regional & District',
    dotColor: '#7e22ce',
    badgeClass: 'bg-[#f5f0ff] text-[#7e22ce] border-[#e4d4ff]',
  },
  {
    value: 'stem_coordinator',
    label: 'STEM Coordinator',
    scope: 'district',
    group: 'Regional & District',
    dotColor: '#e58d0b',
    badgeClass: 'bg-[#fef6e7] text-[#b45309] border-[#fde2b8]',
  },
  {
    value: 'headteacher',
    label: 'Headteacher',
    scope: 'school',
    group: 'School Educators',
    dotColor: '#0e6b40',
    badgeClass: 'bg-[#ecfdf3] text-[#0e6b40] border-[#ccebd9]',
  },
  {
    value: 'teacher',
    label: 'Teacher',
    scope: 'school',
    group: 'School Educators',
    dotColor: '#475569',
    badgeClass: 'bg-[#f8fafc] text-[#334155] border-[#dce3ee]',
  },
]

export function getRoleMeta(role: DirectoryUserRole): RoleMeta {
  return (
    DIRECTORY_ROLE_OPTIONS.find((r) => r.value === role) ??
    DIRECTORY_ROLE_OPTIONS[DIRECTORY_ROLE_OPTIONS.length - 1]
  )
}

export const DIRECTORY_ACCENT_PALETTE: { hex: string; label: string }[] = [
  { hex: '#28458b', label: 'Royal Blue' },
  { hex: '#0e6b40', label: 'STCCI Green' },
  { hex: '#e58d0b', label: 'Amber' },
  { hex: '#17243a', label: 'Deep Navy' },
  { hex: '#0369a1', label: 'Coastal Blue' },
  { hex: '#cc2222', label: 'Alert Red' },
]

export const PARTNER_ROLE_LABELS: Record<DirectoryPartnerRoleType, string> = {
  sponsor: 'Sponsor',
  implementing_partner: 'Implementing Partner',
}

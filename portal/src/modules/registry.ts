import {
  BookOpen,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { PortalUserRole } from '@/types'

export type PortalModuleStatus = 'active' | 'coming_soon'

export interface PortalModuleDefinition {
  key: string
  label: string
  oversightLabel?: string
  path: string
  end?: boolean
  status: PortalModuleStatus
  icon: LucideIcon
  iconColorClass: string
  activeBgClass: string
  accentHex: string
  kicker: string
  summary: string
  roles: PortalUserRole[]
}

const ALL_PORTAL_ROLES: PortalUserRole[] = [
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
  'teacher',
]

const DIRECTORY_ALLOWED_ROLES: PortalUserRole[] = [
  'regional_director',
  'district_director',
  'siso',
  'stem_coordinator',
  'headteacher',
]

export const PORTAL_MODULES: PortalModuleDefinition[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    end: true,
    status: 'active',
    icon: LayoutDashboard,
    iconColorClass: 'text-[#28458b]',
    activeBgClass: 'bg-[#eff4fb]',
    accentHex: '#28458b',
    kicker: 'Role Workspace',
    summary: 'Overview of your assigned schools, educators, and recent BrightStart activity.',
    roles: ALL_PORTAL_ROLES,
  },
  {
    key: 'directory',
    label: 'Educators & Schools',
    path: '/directory',
    status: 'active',
    icon: Users,
    iconColorClass: 'text-[#0e6b40]',
    activeBgClass: 'bg-[#ecfdf3]',
    accentHex: '#0e6b40',
    kicker: 'Scoped Directory',
    summary: 'View partner schools and educator accounts within your authorized scope.',
    roles: DIRECTORY_ALLOWED_ROLES,
  },
  {
    key: 'courses',
    label: 'Courses',
    oversightLabel: 'Curriculum',
    path: '/courses',
    status: 'coming_soon',
    icon: BookOpen,
    iconColorClass: 'text-[#e58d0b]',
    activeBgClass: 'bg-[#fef6e7]',
    accentHex: '#e58d0b',
    kicker: 'STEM Training LMS',
    summary: 'Structured STEM training courses, sequential video lessons, and downloadable TLMs.',
    roles: ALL_PORTAL_ROLES,
  },
  {
    key: 'assessments',
    label: 'Quiz Results',
    path: '/assessments',
    status: 'coming_soon',
    icon: ClipboardCheck,
    iconColorClass: 'text-[#7e22ce]',
    activeBgClass: 'bg-[#f5f0ff]',
    accentHex: '#7e22ce',
    kicker: 'Assessments',
    summary: 'Monitor MCQ scores and submitted theory responses within your scope.',
    roles: DIRECTORY_ALLOWED_ROLES,
  },
  {
    key: 'evidence',
    label: 'STEM Evidence',
    path: '/evidence',
    status: 'coming_soon',
    icon: FolderKanban,
    iconColorClass: 'text-[#0369a1]',
    activeBgClass: 'bg-[#f0f9ff]',
    accentHex: '#0369a1',
    kicker: 'Classroom Practice',
    summary: 'Upload and browse classroom STEM demonstration videos and lesson guides.',
    roles: ALL_PORTAL_ROLES,
  },
  {
    key: 'messages',
    label: 'Messages',
    path: '/messages',
    status: 'coming_soon',
    icon: MessageSquare,
    iconColorClass: 'text-[#28458b]',
    activeBgClass: 'bg-[#eff4fb]',
    accentHex: '#28458b',
    kicker: 'Portal Communication',
    summary: 'Portal-wide educator discussions and official STCCI announcements.',
    roles: ALL_PORTAL_ROLES,
  },
]

export function getModulesForRole(role: PortalUserRole): PortalModuleDefinition[] {
  return PORTAL_MODULES.filter((mod) => mod.roles.includes(role))
}

export function getModuleLabelForRole(mod: PortalModuleDefinition, role: PortalUserRole): string {
  if (mod.oversightLabel && (role === 'regional_director' || role === 'district_director')) {
    return mod.oversightLabel
  }
  return mod.label
}

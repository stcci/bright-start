import {
  Activity,
  BookOpen,
  Building2,
  ClipboardCheck,
  FolderKanban,
  GalleryHorizontalEnd,
  Images,
  LayoutDashboard,
  MessageSquare,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type ModuleStatus = 'active' | 'coming_soon'

export interface AdminModuleChild {
  key: string
  label: string
  path: string
  icon: LucideIcon
  end?: boolean
}

export interface AdminModuleDefinition {
  key: string
  label: string
  path: string
  end?: boolean
  status: ModuleStatus
  group: 'core' | 'lms'
  icon: LucideIcon
  iconColorClass: string
  activeBgClass: string
  accentHex: string
  kicker: string
  summary: string
  specRefs: string[]
  plannedCapabilities: string[]
  children?: AdminModuleChild[]
}

/**
 * Single source of truth for the BrightStart Admin Modular Monolith.
 * Drives sidebar navigation, routing, topbar metadata, and Coming Soon module specs.
 */
export const ADMIN_MODULES: AdminModuleDefinition[] = [
  {
    key: 'gallery',
    label: 'Gallery',
    path: '/gallery',
    status: 'active',
    group: 'core',
    icon: Images,
    iconColorClass: 'text-[#0e6b40]',
    activeBgClass: 'bg-[#ecfdf3]',
    accentHex: '#0e6b40',
    kicker: 'Public Outreach & Impact Media',
    summary:
      'Manage public gallery photos/videos, Before & After transformation stories, and story categories.',
    specRefs: ['FR-03', 'FR-04', 'FR-05'],
    plannedCapabilities: [
      'Upload & categorize photos and videos by partner school and category',
      'Author Before & After stories with multiple independent Before and After photos',
      'Create and manage admin-defined story categories for the public Stories page',
    ],
    children: [
      {
        key: 'gallery-media',
        label: 'Media Library',
        path: '/gallery',
        icon: Images,
        end: true,
      },
      {
        key: 'gallery-stories',
        label: 'Impact Stories',
        path: '/gallery/stories',
        icon: GalleryHorizontalEnd,
      },
      {
        key: 'gallery-categories',
        label: 'Categories',
        path: '/gallery/categories',
        icon: Tags,
      },
    ],
  },
  {
    key: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    status: 'coming_soon',
    group: 'lms',
    icon: LayoutDashboard,
    iconColorClass: 'text-[#28458b]',
    activeBgClass: 'bg-[#eff4fb]',
    accentHex: '#28458b',
    kicker: 'Overview & Analytics',
    summary: 'Executive M&E KPIs, role distribution charts, and platform activity trends.',
    specRefs: ['FR-30'],
    plannedCapabilities: [
      'Role distribution metrics & visual charts',
      'Daily logins & lesson completion trends (7/30/90-day range)',
      'Quick jump into active Gallery & LMS modules',
    ],
  },
  {
    key: 'users',
    label: 'Users & Roles',
    path: '/users',
    status: 'coming_soon',
    group: 'lms',
    icon: Users,
    iconColorClass: 'text-[#28458b]',
    activeBgClass: 'bg-[#eff4fb]',
    accentHex: '#28458b',
    kicker: 'Participant Management',
    summary:
      'Provision, edit, export, and manage accounts across Admin, Regional Director, District Director, SISO, STEM-Coordinator, Headteacher, and Teacher roles.',
    specRefs: ['UR-04', 'FR-11', 'FR-12', 'FR-14', 'FR-15', 'FR-16'],
    plannedCapabilities: [
      'Create & edit accounts with unified STEM-Coordinator role validation',
      'Searchable participant directory filterable by role, district, and school',
      'Per-user course completion progress view and Excel/CSV export',
      'Safe transactional user removal with strict RBAC enforcement',
    ],
  },
  {
    key: 'curriculum',
    label: 'Curriculum',
    path: '/curriculum',
    status: 'coming_soon',
    group: 'lms',
    icon: BookOpen,
    iconColorClass: 'text-[#e58d0b]',
    activeBgClass: 'bg-[#fef6e7]',
    accentHex: '#e58d0b',
    kicker: 'LMS Content Authoring',
    summary:
      'Author and maintain the 3-level STEM training hierarchy (Courses → Modules → Lessons) with streamable videos, downloadable TLMs, and lesson quizzes.',
    specRefs: ['UR-05', 'FR-17', 'FR-18', 'FR-19', 'FR-20'],
    plannedCapabilities: [
      'Clean Courses → Modules → Lessons hierarchy (eliminating legacy DB/UI naming inversion)',
      'Object-storage video & attachment uploads with HTTP Range streaming',
      'Author 5 multiple-choice questions (A–D) + 1 theory question per lesson',
      'Reorder lessons and preview sequential unlock prerequisites',
    ],
  },
  {
    key: 'assessments',
    label: 'Quiz Results',
    path: '/assessments',
    status: 'coming_soon',
    group: 'lms',
    icon: ClipboardCheck,
    iconColorClass: 'text-[#7e22ce]',
    activeBgClass: 'bg-[#f5f0ff]',
    accentHex: '#7e22ce',
    kicker: 'Assessments & Grading',
    summary:
      'Review learner MCQ scores (≥ 4/5 completion threshold) and inspect or grade submitted theory responses across all courses and districts.',
    specRefs: ['UR-07', 'FR-25', 'FR-26'],
    plannedCapabilities: [
      'Filter quiz attempts by educator name, district, course, module, or lesson',
      'Auto-graded MCQ score summaries with pass/retry status indicators',
      'Theory answer inspection and feedback/grading workflow',
    ],
  },
  {
    key: 'evidence',
    label: 'STEM Evidence',
    path: '/evidence',
    status: 'coming_soon',
    group: 'lms',
    icon: FolderKanban,
    iconColorClass: 'text-[#0e6b40]',
    activeBgClass: 'bg-[#ecfdf3]',
    accentHex: '#0e6b40',
    kicker: 'Classroom Evidence Repository',
    summary:
      'Browse, filter, download, and moderate classroom STEM demonstration videos and documents uploaded by teachers, headteachers, and SISOs.',
    specRefs: ['UR-06', 'UR-10', 'FR-27', 'FR-28', 'FR-29'],
    plannedCapabilities: [
      'Filter by STEM discipline (Science, Technology, Engineering, Mathematics)',
      'Preserve grade level, activity type, school, and caption metadata on every upload',
      'Verified MIME/extension security checks and safe server-side deletion',
    ],
  },
  {
    key: 'activity',
    label: 'Login Logs',
    path: '/activity',
    status: 'coming_soon',
    group: 'lms',
    icon: Activity,
    iconColorClass: 'text-[#0369a1]',
    activeBgClass: 'bg-[#f0f9ff]',
    accentHex: '#0369a1',
    kicker: 'M&E Telemetry & Audit',
    summary:
      'Track chronological login frequency, active educators by district, and paginated session history across the Western Region.',
    specRefs: ['UR-07', 'FR-07', 'FR-30', 'FR-31'],
    plannedCapabilities: [
      'Chronological daily login & completion trend charts (7 / 30 / 90 days)',
      'Date-range filterable, paginated login audit table',
      'District and role engagement breakdown for STCCI & sponsor reporting',
    ],
  },
  {
    key: 'messages',
    label: 'Messages',
    path: '/messages',
    status: 'coming_soon',
    group: 'lms',
    icon: MessageSquare,
    iconColorClass: 'text-[#28458b]',
    activeBgClass: 'bg-[#eff4fb]',
    accentHex: '#28458b',
    kicker: 'Portal Communication',
    summary:
      'Participate in portal-wide educator group discussions and post official STCCI announcements with persistent unread tracking.',
    specRefs: ['UR-03', 'FR-32'],
    plannedCapabilities: [
      'Incremental real-time/polled messaging feed with role badges',
      'District-scoped and global announcement channels',
      'Persistent unread dividers synced per user account',
    ],
  },
  {
    key: 'schools',
    label: 'Districts & Schools',
    path: '/schools',
    status: 'coming_soon',
    group: 'lms',
    icon: Building2,
    iconColorClass: 'text-[#0369a1]',
    activeBgClass: 'bg-[#f0f9ff]',
    accentHex: '#0369a1',
    kicker: 'Geographic Coverage',
    summary:
      'Manage the 7 coastal Western Region district assemblies, 14+ beneficiary public basic schools, and school map metadata.',
    specRefs: ['FR-02'],
    plannedCapabilities: [
      'Directory of Ahanta-West, Shama, STMA, EKMA, Nzema-East, Ellembelle, and Jomoro',
      'School profile metadata, community tags, and public map photo linkage',
      'Per-school educator counts and STEM resource tracking',
    ],
  },
]

export const PROFILE_MODULE_SPEC = {
  key: 'profile',
  label: 'Account & Profile',
  path: '/profile',
  kicker: 'Administrator Settings',
  accentHex: '#28458b',
  summary:
    'Manage administrator profile details, profile photo, and strong password updates.',
  specRefs: ['UR-03', 'FR-33'],
  plannedCapabilities: [
    'View and update administrator contact details',
    'Upload and crop profile avatar image',
    'Change password with live complexity enforcement',
  ],
}
